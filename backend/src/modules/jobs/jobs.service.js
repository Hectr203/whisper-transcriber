const EventEmitter = require('events');
const { NotFoundError } = require('../../shared/errors/app.error');

// Semáforo liviano en memoria para limitar concurrencia real por tipo de recurso (CPU/FFmpeg vs Red/Whisper)
// ponytail: suficiente para una instancia única en Azure ($12/mes); migrar a worker externo solo si se escala a múltiples réplicas.
class PoolConcurrencia {
  constructor(limites) {
    this.limites = { ...limites };
    this.activos = {};
    this.colas = {};
    for (const key of Object.keys(limites)) {
      this.activos[key] = 0;
      this.colas[key] = [];
    }
  }

  adquirir(categoria) {
    const cat = this.limites[categoria] ? categoria : 'ffmpeg';
    return new Promise((resolve) => {
      if (this.activos[cat] < this.limites[cat]) {
        this.activos[cat]++;
        resolve();
      } else {
        this.colas[cat].push(resolve);
      }
    });
  }

  liberar(categoria) {
    const cat = this.limites[categoria] ? categoria : 'ffmpeg';
    this.activos[cat] = Math.max(0, this.activos[cat] - 1);
    const siguiente = this.colas[cat].shift();
    if (siguiente) {
      this.activos[cat]++;
      siguiente();
    }
  }

  async ejecutar(categoria, fn) {
    await this.adquirir(categoria);
    try {
      return await fn();
    } finally {
      this.liberar(categoria);
    }
  }

  obtenerEstado() {
    const estado = {};
    for (const cat of Object.keys(this.limites)) {
      estado[cat] = {
        limite: this.limites[cat],
        activos: this.activos[cat],
        enEspera: this.colas[cat].length,
      };
    }
    return estado;
  }
}

function crearJobsService({ repositorio, limitesConcurrencia }) {
  const pool = new PoolConcurrencia(limitesConcurrencia);
  const bus = new EventEmitter();
  bus.setMaxListeners(200);

  const cancelaciones = new Map();

  function emitir(jobId, evento, payload) {
    bus.emit(`job:${jobId}`, { evento, payload });
  }

  async function safeUpdate(id, datos) {
    try {
      return await repositorio.actualizar(id, datos);
    } catch (err) {
      console.warn(`[Jobs] No se pudo actualizar estado de ${id} en BD:`, err.message);
      return null;
    }
  }

  return {
    pool,

    async inicializar() {
      try {
        const recuperados = await repositorio.recuperarHuerfanosAlArranque();
        if (recuperados > 0) {
          console.log(`[Jobs] ${recuperados} trabajo(s) interrumpido(s) marcados tras reinicio.`);
        }
      } catch (err) {
        console.warn('[Jobs] No se pudo verificar trabajos huérfanos:', err.message);
      }
    },

    ejecutarConLimite(categoria, fn) {
      return pool.ejecutar(categoria, fn);
    },

    obtenerEstadoConcurrencia() {
      return pool.obtenerEstado();
    },

    /**
     * Encola un trabajo en segundo plano, persiste en PostgreSQL y lo ejecuta dentro del pool de concurrencia
     */
    async encolarTrabajo({ tipo, categoria = 'ffmpeg', entradaJson = null, mensajeInicial, ejecutor }) {
      const trabajo = await repositorio.crear({
        tipo,
        entradaJson,
        mensaje: mensajeInicial || 'En cola esperando turno...',
      });

      const control = { cancelado: false };
      cancelaciones.set(trabajo.id, control);

      // Lanzar en segundo plano sin bloquear la petición HTTP
      setImmediate(async () => {
        try {
          await pool.ejecutar(categoria, async () => {
            if (control.cancelado) {
              await safeUpdate(trabajo.id, {
                estado: 'CANCELADO',
                etapa: 'cancelled',
                mensaje: 'Cancelado por el usuario',
                finalizadoEn: new Date(),
              });
              emitir(trabajo.id, 'cancelled', { id: trabajo.id, estado: 'CANCELADO' });
              return;
            }

            await safeUpdate(trabajo.id, {
              estado: 'EN_PROCESO',
              etapa: 'processing',
              mensaje: 'Procesando en segundo plano...',
              iniciadoEn: new Date(),
              intentos: 1,
            });
            emitir(trabajo.id, 'status', {
              id: trabajo.id,
              estado: 'EN_PROCESO',
              progreso: 5,
              etapa: 'processing',
              mensaje: 'Procesando en segundo plano...',
            });

            const reportarProgreso = async ({ progreso, etapa, mensaje }) => {
              if (control.cancelado) return;
              const pct = Math.max(0, Math.min(100, Math.round(progreso ?? 0)));
              await safeUpdate(trabajo.id, {
                progreso: pct,
                ...(etapa ? { etapa } : {}),
                ...(mensaje ? { mensaje } : {}),
              });
              emitir(trabajo.id, 'status', {
                id: trabajo.id,
                estado: 'EN_PROCESO',
                progreso: pct,
                etapa: etapa || 'processing',
                mensaje: mensaje || 'Procesando...',
              });
            };

            const resultado = await ejecutor({
              jobId: trabajo.id,
              estaCancelado: () => control.cancelado,
              reportarProgreso,
            });

            if (control.cancelado) {
              await safeUpdate(trabajo.id, {
                estado: 'CANCELADO',
                etapa: 'cancelled',
                mensaje: 'Cancelado por el usuario',
                finalizadoEn: new Date(),
              });
              emitir(trabajo.id, 'cancelled', { id: trabajo.id, estado: 'CANCELADO' });
              return;
            }

            await safeUpdate(trabajo.id, {
              estado: 'COMPLETADO',
              progreso: 100,
              etapa: 'complete',
              mensaje: 'Completado',
              resultadoJson: resultado ?? {},
              finalizadoEn: new Date(),
            });
            emitir(trabajo.id, 'complete', {
              id: trabajo.id,
              estado: 'COMPLETADO',
              progreso: 100,
              resultado: resultado ?? {},
            });
          });
        } catch (err) {
          const msg = err.message || 'Error inesperado en el trabajo en segundo plano';
          await safeUpdate(trabajo.id, {
            estado: control.cancelado ? 'CANCELADO' : 'FALLIDO',
            etapa: control.cancelado ? 'cancelled' : 'error',
            mensaje: msg,
            errorMensaje: msg,
            finalizadoEn: new Date(),
          });
          emitir(trabajo.id, 'error', {
            id: trabajo.id,
            estado: control.cancelado ? 'CANCELADO' : 'FALLIDO',
            mensaje: msg,
          });
        } finally {
          cancelaciones.delete(trabajo.id);
        }
      });

      return trabajo;
    },

    async obtenerTrabajo(id) {
      const trabajo = await repositorio.obtenerPorId(id);
      if (!trabajo) throw new NotFoundError('Trabajo no encontrado');
      return trabajo;
    },

    async listarTrabajos({ limite = 30, tipo = null } = {}) {
      const trabajos = await repositorio.listarRecientes({ limite, tipo });
      return {
        concurrencia: pool.obtenerEstado(),
        trabajos,
      };
    },

    async cancelarTrabajo(id) {
      const trabajo = await repositorio.obtenerPorId(id);
      if (!trabajo) throw new NotFoundError('Trabajo no encontrado');
      const control = cancelaciones.get(id);
      if (control) control.cancelado = true;
      if (trabajo.estado === 'PENDIENTE') {
        await safeUpdate(id, {
          estado: 'CANCELADO',
          etapa: 'cancelled',
          mensaje: 'Cancelado por el usuario',
          finalizadoEn: new Date(),
        });
      }
      return { id, cancelado: true };
    },

    suscribirEventos(jobId, listener) {
      const canal = `job:${jobId}`;
      bus.on(canal, listener);
      return () => bus.off(canal, listener);
    },
  };
}

module.exports = { crearJobsService, PoolConcurrencia };
