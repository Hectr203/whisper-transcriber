function crearHistoryController({ historyService }) {
  return {
    async obtenerTodo(req, res, next) {
      try {
        const limite = Number.parseInt(req.query.limite || '50', 10) || 50;
        const data = await historyService.obtenerTodo({ limite });
        res.json({ ok: true, data });
      } catch (err) {
        next(err);
      }
    },

    async eliminarTranscripcion(req, res, next) {
      try {
        const data = await historyService.eliminarTranscripcion(req.params.id);
        res.json({ ok: true, mensaje: 'Transcripción eliminada', data });
      } catch (err) {
        next(err);
      }
    },

    async limpiarTranscripciones(req, res, next) {
      try {
        const data = await historyService.limpiarTranscripciones();
        res.json({ ok: true, mensaje: 'Historial de transcripciones limpiado', data });
      } catch (err) {
        next(err);
      }
    },

    async limpiarSesionesFragmentos(req, res, next) {
      try {
        const data = await historyService.limpiarSesionesFragmentos();
        res.json({ ok: true, mensaje: 'Historial de fragmentos limpiado', data });
      } catch (err) {
        next(err);
      }
    },

    async limpiarConversiones(req, res, next) {
      try {
        const data = await historyService.limpiarConversiones();
        res.json({ ok: true, mensaje: 'Historial de conversiones limpiado', data });
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = { crearHistoryController };
