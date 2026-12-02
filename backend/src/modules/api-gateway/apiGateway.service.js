const axios = require('axios');
const { cifrarSecreto, descifrarSecreto, enmascararClave } = require('../../shared/crypto/secretBox');
const { NotFoundError, QuotaExhaustedError } = require('../../shared/errors/app.error');

/**
 * Parsea cadenas de duración de headers Groq (ej. "1h2m3.5s", "45s", "500ms") a milisegundos.
 */
function parsearDuracionGroqMs(valor) {
  if (!valor) return null;
  const texto = String(valor).trim();
  if (/^\d+(\.\d+)?$/.test(texto)) {
    return Math.round(Number.parseFloat(texto) * 1000);
  }

  let totalMs = 0;
  let encontro = false;
  const regex = /(\d+(?:\.\d+)?)(ms|h|m|s)/gi;
  let match;
  while ((match = regex.exec(texto)) !== null) {
    encontro = true;
    const cantidad = Number.parseFloat(match[1]);
    const unidad = match[2].toLowerCase();
    if (unidad === 'h') totalMs += cantidad * 3600 * 1000;
    else if (unidad === 'm') totalMs += cantidad * 60 * 1000;
    else if (unidad === 's') totalMs += cantidad * 1000;
    else if (unidad === 'ms') totalMs += cantidad;
  }

  return encontro ? Math.round(totalMs) : null;
}

function getHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return v;
  }
  return null;
}

function toIntOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number.parseInt(String(val), 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * Extrae cuotas reales desde los headers HTTP de Groq (Whisper + LLM)
 */
function extraerCuotasDesdeHeaders(headers) {
  const ahora = Date.now();
  const parseResetDate = (hdrName) => {
    const ms = parsearDuracionGroqMs(getHeader(headers, hdrName));
    return ms !== null ? new Date(ahora + ms) : null;
  };

  const limiteTokens = toIntOrNull(getHeader(headers, 'x-ratelimit-limit-tokens'));
  const restanteTokens = toIntOrNull(getHeader(headers, 'x-ratelimit-remaining-tokens'));
  const reinicioTokensEn = parseResetDate('x-ratelimit-reset-tokens');

  const limiteAudioSegundos = toIntOrNull(getHeader(headers, 'x-ratelimit-limit-audio-seconds'));
  const restanteAudioSegundos = toIntOrNull(getHeader(headers, 'x-ratelimit-remaining-audio-seconds'));
  const reinicioAudioEn = parseResetDate('x-ratelimit-reset-audio-seconds');

  const limitePeticiones = toIntOrNull(getHeader(headers, 'x-ratelimit-limit-requests'));
  const restantePeticiones = toIntOrNull(getHeader(headers, 'x-ratelimit-remaining-requests'));
  const reinicioPeticionesEn = parseResetDate('x-ratelimit-reset-requests');

  const retryAfterMs = parsearDuracionGroqMs(getHeader(headers, 'retry-after'));

  return {
    ...(limiteTokens !== null ? { limiteTokens } : {}),
    ...(restanteTokens !== null ? { restanteTokens } : {}),
    ...(reinicioTokensEn ? { reinicioTokensEn } : {}),
    ...(limiteAudioSegundos !== null ? { limiteAudioSegundos } : {}),
    ...(restanteAudioSegundos !== null ? { restanteAudioSegundos } : {}),
    ...(reinicioAudioEn ? { reinicioAudioEn } : {}),
    ...(limitePeticiones !== null ? { limitePeticiones } : {}),
    ...(restantePeticiones !== null ? { restantePeticiones } : {}),
    ...(reinicioPeticionesEn ? { reinicioPeticionesEn } : {}),
    retryAfterMs,
  };
}

function extraerStatusHttp(err) {
  return err?.status || err?.response?.status || null;
}

function extraerHeadersError(err) {
  return err?.headers || err?.response?.headers || null;
}

function crearApiGatewayService({ repositorio, httpClient = axios }) {
  async function probarClaveGroqEnVivo(apiKey) {
    const respuesta = await httpClient.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: 'ping' }],
        max_tokens: 1,
        temperature: 0,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
        validateStatus: () => true,
      }
    );

    const cuotas = extraerCuotasDesdeHeaders(respuesta.headers);
    const tokensUsados = respuesta.data?.usage?.total_tokens || 0;
    return {
      status: respuesta.status,
      cuotas,
      tokensUsados,
      errorMensaje: respuesta.data?.error?.message || null,
    };
  }

  return {
    async listarPanel(proveedor = null) {
      await repositorio.liberarEnfriamientosExpirados();
      const [cuentas, registrosRecientes] = await Promise.all([
        repositorio.listarCuentas(proveedor),
        repositorio.listarUltimosRegistros(25),
      ]);
      return { cuentas, registrosRecientes };
    },

    async crearCuenta(entrada) {
      const claveLimpia = entrada.apiKey.trim();
      const cuenta = await repositorio.crearCuenta({
        etiqueta: entrada.etiqueta,
        correo: entrada.correo || null,
        proveedor: entrada.proveedor || 'GROQ',
        claveCifrada: cifrarSecreto(claveLimpia),
        claveEnmascarada: enmascararClave(claveLimpia),
        prioridad: entrada.prioridad ?? 100,
        activa: entrada.activa ?? true,
        presupuestoTokensMensual: entrada.presupuestoTokensMensual ?? null,
        presupuestoAudioSegundosMensual: entrada.presupuestoAudioSegundosMensual ?? null,
      });

      if (entrada.verificarAlCrear !== false && cuenta.proveedor === 'GROQ') {
        try {
          return await this.probarCuenta(cuenta.id);
        } catch (_) {
          return (await repositorio.obtenerPorId(cuenta.id)) || cuenta;
        }
      }
      return cuenta;
    },

    async actualizarCuenta(id, cambios) {
      const existente = await repositorio.obtenerPorId(id);
      if (!existente) throw new NotFoundError('Cuenta API no encontrada');

      const datos = {};
      if (cambios.etiqueta !== undefined) datos.etiqueta = cambios.etiqueta;
      if (cambios.correo !== undefined) datos.correo = cambios.correo || null;
      if (cambios.prioridad !== undefined) datos.prioridad = cambios.prioridad;
      if (cambios.activa !== undefined) datos.activa = cambios.activa;
      if (cambios.estado !== undefined) {
        datos.estado = cambios.estado;
        if (cambios.estado === 'ACTIVA') {
          datos.enfriamientoHasta = null;
          datos.ultimoError = null;
        }
      }
      if (cambios.presupuestoTokensMensual !== undefined) {
        datos.presupuestoTokensMensual = cambios.presupuestoTokensMensual;
      }
      if (cambios.presupuestoAudioSegundosMensual !== undefined) {
        datos.presupuestoAudioSegundosMensual = cambios.presupuestoAudioSegundosMensual;
      }
      if (cambios.apiKey) {
        const limpia = cambios.apiKey.trim();
        datos.claveCifrada = cifrarSecreto(limpia);
        datos.claveEnmascarada = enmascararClave(limpia);
        datos.estado = 'ACTIVA';
        datos.enfriamientoHasta = null;
        datos.ultimoError = null;
      }

      return repositorio.actualizarCuenta(id, datos);
    },

    async eliminarCuenta(id) {
      const existente = await repositorio.obtenerPorId(id);
      if (!existente) throw new NotFoundError('Cuenta API no encontrada');
      await repositorio.eliminarCuenta(id);
      return { id, eliminada: true };
    },

    async probarCuenta(id) {
      const cuenta = await repositorio.obtenerPorId(id);
      if (!cuenta) throw new NotFoundError('Cuenta API no encontrada');

      if (cuenta.proveedor !== 'GROQ') {
        return repositorio.actualizarCuenta(id, {
          ultimaVerificacionEn: new Date(),
          ultimoError: null,
        });
      }

      const apiKey = descifrarSecreto(cuenta.claveCifrada);
      const ahora = new Date();

      try {
        const { status, cuotas, tokensUsados, errorMensaje } = await probarClaveGroqEnVivo(apiKey);
        const { retryAfterMs, ...cuotasDb } = cuotas;

        let nuevoEstado = 'ACTIVA';
        let enfriamientoHasta = null;
        let ultimoError = null;

        if (status === 401 || status === 403) {
          nuevoEstado = 'INVALIDA';
          ultimoError = errorMensaje || 'API Key inválida o revocada';
        } else if (status === 429) {
          nuevoEstado = 'ENFRIAMIENTO';
          const esperaMs = retryAfterMs || 60000;
          enfriamientoHasta = new Date(Date.now() + esperaMs);
          ultimoError = errorMensaje || 'Límite de cuota alcanzado temporalmente';
        } else if (status >= 400) {
          ultimoError = errorMensaje || `Error HTTP ${status}`;
        }

        const actualizada = await repositorio.actualizarCuenta(id, {
          ...cuotasDb,
          estado: nuevoEstado,
          enfriamientoHasta,
          ultimoError,
          ultimaVerificacionEn: ahora,
          tokensUsadosTotal: (cuenta.tokensUsadosTotal || 0) + tokensUsados,
          peticionesUsadasTotal: (cuenta.peticionesUsadasTotal || 0) + 1,
        });

        await repositorio.registrarUso({
          cuentaApiId: id,
          servicio: 'probe',
          modelo: 'llama-3.1-8b-instant',
          tokensUsados,
          codigoHttp: status,
          exito: status >= 200 && status < 300,
          mensajeError: ultimoError,
        });

        return actualizada;
      } catch (err) {
        const msg = err.message || 'Error de red al verificar la API Key';
        await repositorio.actualizarCuenta(id, {
          ultimoError: msg,
          ultimaVerificacionEn: ahora,
        });
        throw err;
      }
    },

    async probarTodasLasCuentas(proveedor = 'GROQ') {
      const cuentas = await repositorio.listarCuentas(proveedor);
      const activas = cuentas.filter((c) => c.activa);
      const resultados = await Promise.allSettled(activas.map((c) => this.probarCuenta(c.id)));
      return {
        verificadas: resultados.filter((r) => r.status === 'fulfilled').length,
        conError: resultados.filter((r) => r.status === 'rejected').length,
      };
    },

    /**
     * API Gateway con Failover Automático:
     * Recorre las cuentas activas por prioridad, registra cuotas reales de headers
     * y cambia automáticamente a la siguiente cuenta ante 429 / 401 / 403.
     */
    async ejecutarConFailover({
      proveedor = 'GROQ',
      servicio = 'whisper',
      modelo = 'whisper-large-v3',
      claveManualOpcional = null,
      claveEnvFallback = null,
      audioSegundosEstimados = 0,
      ejecutarConClave,
    }) {
      let candidatas = [];
      try {
        candidatas = await repositorio.obtenerCandidatasActivas(proveedor);
      } catch (err) {
        console.warn('[API Gateway] BD no disponible, usando fallback de entorno:', err.message);
      }

      const intentos = candidatas.map((c) => ({
        cuenta: c,
        apiKey: descifrarSecreto(c.claveCifrada),
        esDb: true,
      }));

      // Si el usuario envió una clave manual explícita o existe en .env y no hay cuentas DB suficientes, agregarla al final
      const claveRespaldo = claveManualOpcional || claveEnvFallback;
      if (claveRespaldo && !intentos.some((i) => i.apiKey === claveRespaldo)) {
        intentos.push({
          cuenta: { id: null, etiqueta: claveManualOpcional ? 'Clave manual' : 'Variable .env' },
          apiKey: claveRespaldo,
          esDb: false,
        });
      }

      if (intentos.length === 0) {
        const proximo = await repositorio.obtenerProximoReinicio(proveedor).catch(() => null);
        const detalleReinicio = proximo?.enfriamientoHasta
          ? ` Próxima cuenta disponible ("${proximo.etiqueta}") a las ${new Date(proximo.enfriamientoHasta).toLocaleTimeString()}.`
          : '';
        throw new QuotaExhaustedError(
          `No hay cuentas API activas disponibles para ${proveedor}.${detalleReinicio} Agrega o reactiva una API Key en el panel de Cuentas API.`
        );
      }

      const erroresIntentos = [];

      for (const candidato of intentos) {
        try {
          const resp = await ejecutarConClave(candidato.apiKey, candidato.cuenta);
          const headers = resp?.headers || null;
          const tokensUsados = resp?.tokensUsados || 0;
          const audioSegundos = resp?.audioSegundosUsados ?? audioSegundosEstimados ?? 0;

          if (candidato.esDb) {
            const cuotas = extraerCuotasDesdeHeaders(headers);
            const { retryAfterMs, ...cuotasDb } = cuotas;
            await repositorio.actualizarCuenta(candidato.cuenta.id, {
              ...cuotasDb,
              estado: 'ACTIVA',
              enfriamientoHasta: null,
              ultimoError: null,
              ultimaVerificacionEn: new Date(),
              tokensUsadosTotal: (candidato.cuenta.tokensUsadosTotal || 0) + tokensUsados,
              audioSegundosUsadosTotal:
                (candidato.cuenta.audioSegundosUsadosTotal || 0) + Math.round(audioSegundos),
              peticionesUsadasTotal: (candidato.cuenta.peticionesUsadasTotal || 0) + 1,
            });
            await repositorio.registrarUso({
              cuentaApiId: candidato.cuenta.id,
              servicio,
              modelo,
              tokensUsados,
              audioSegundosUsados: Math.round(audioSegundos),
              codigoHttp: 200,
              exito: true,
            });
          }

          return {
            resultado: resp?.resultado !== undefined ? resp.resultado : resp,
            cuentaUsada: {
              id: candidato.cuenta.id,
              etiqueta: candidato.cuenta.etiqueta,
            },
          };
        } catch (err) {
          const status = extraerStatusHttp(err);
          const headersErr = extraerHeadersError(err);
          const msg = err.message || 'Error desconocido';
          erroresIntentos.push({ cuenta: candidato.cuenta.etiqueta, status, mensaje: msg });

          const esRateLimit = status === 429 || /rate.?limit|quota|too many requests/i.test(msg);
          const esAuth = status === 401 || status === 403 || /invalid api key|unauthorized|authentication/i.test(msg);

          if (candidato.esDb) {
            const cuotas = extraerCuotasDesdeHeaders(headersErr);
            const { retryAfterMs, ...cuotasDb } = cuotas;

            if (esRateLimit) {
              const esperaMs = retryAfterMs || 60000;
              const esAgotadaLarga = esperaMs >= 6 * 3600 * 1000;
              await repositorio.actualizarCuenta(candidato.cuenta.id, {
                ...cuotasDb,
                estado: esAgotadaLarga ? 'AGOTADA' : 'ENFRIAMIENTO',
                enfriamientoHasta: new Date(Date.now() + esperaMs),
                ultimoError: msg,
                ultimaVerificacionEn: new Date(),
              });
            } else if (esAuth) {
              await repositorio.actualizarCuenta(candidato.cuenta.id, {
                estado: 'INVALIDA',
                ultimoError: msg,
                ultimaVerificacionEn: new Date(),
              });
            } else {
              await repositorio.actualizarCuenta(candidato.cuenta.id, {
                ultimoError: msg,
                ultimaVerificacionEn: new Date(),
              });
            }

            await repositorio.registrarUso({
              cuentaApiId: candidato.cuenta.id,
              servicio,
              modelo,
              codigoHttp: status,
              exito: false,
              mensajeError: msg,
            });
          }

          // Failover automático a la siguiente cuenta ante 429, 401/403 o error 5xx de proveedor
          if (esRateLimit || esAuth || (status && status >= 500)) {
            console.warn(
              `[API Gateway] Falló "${candidato.cuenta.etiqueta}" (HTTP ${status || 'N/A'}), cambiando a la siguiente cuenta...`
            );
            continue;
          }

          // Errores 400 (archivo corrupto, payload inválido) no se resuelven cambiando de API key
          throw err;
        }
      }

      throw new QuotaExhaustedError(
        `Todas las cuentas API de ${proveedor} fallaron o alcanzaron su límite (${erroresIntentos.length} intento(s)). Revisa el panel de Cuentas API para ver cuotas y tiempos de reinicio.`,
        erroresIntentos
      );
    },
  };
}

module.exports = {
  crearApiGatewayService,
  parsearDuracionGroqMs,
  extraerCuotasDesdeHeaders,
};
