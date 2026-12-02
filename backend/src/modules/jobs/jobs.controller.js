function crearJobsController({ jobsService }) {
  return {
    async listar(req, res, next) {
      try {
        const limite = Number.parseInt(req.query.limite || '30', 10) || 30;
        const tipo = req.query.tipo ? String(req.query.tipo).toUpperCase() : null;
        const data = await jobsService.listarTrabajos({ limite, tipo });
        res.json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },

    async obtener(req, res, next) {
      try {
        const trabajo = await jobsService.obtenerTrabajo(req.params.id);
        res.json({ ok: true, data: trabajo });
      } catch (err) {
        next(err);
      }
    },

    async cancelar(req, res, next) {
      try {
        const data = await jobsService.cancelarTrabajo(req.params.id);
        res.json({ ok: true, mensaje: 'Trabajo cancelado', data });
      } catch (err) {
        next(err);
      }
    },

    async eventosSse(req, res, next) {
      try {
        const trabajo = await jobsService.obtenerTrabajo(req.params.id);

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders();

        const enviar = (evento, payload) => {
          if (!res.writableEnded) {
            res.write(`event: ${evento}\ndata: ${JSON.stringify(payload)}\n\n`);
          }
        };

        // Enviar estado inicial inmediato
        enviar('status', {
          id: trabajo.id,
          estado: trabajo.estado,
          progreso: trabajo.progreso,
          etapa: trabajo.etapa,
          mensaje: trabajo.mensaje,
        });

        if (trabajo.estado === 'COMPLETADO') {
          enviar('complete', { id: trabajo.id, estado: trabajo.estado, resultado: trabajo.resultadoJson });
          return res.end();
        }
        if (trabajo.estado === 'FALLIDO' || trabajo.estado === 'CANCELADO') {
          enviar('error', { id: trabajo.id, estado: trabajo.estado, mensaje: trabajo.errorMensaje || trabajo.mensaje });
          return res.end();
        }

        const heartbeat = setInterval(() => {
          if (!res.writableEnded) res.write(': ping\n\n');
        }, 15000);

        const desuscribir = jobsService.suscribirEventos(trabajo.id, ({ evento, payload }) => {
          enviar(evento, payload);
          if (evento === 'complete' || evento === 'error' || evento === 'cancelled') {
            clearInterval(heartbeat);
            desuscribir();
            if (!res.writableEnded) res.end();
          }
        });

        req.on('close', () => {
          clearInterval(heartbeat);
          desuscribir();
        });
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = { crearJobsController };
