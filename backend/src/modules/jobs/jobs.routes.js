const express = require('express');

function crearJobsRouter({ controller }) {
  const router = express.Router();

  router.get('/', controller.listar);
  router.get('/:id', controller.obtener);
  router.get('/:id/events', controller.eventosSse);
  router.delete('/:id', controller.cancelar);

  return router;
}

module.exports = { crearJobsRouter };
