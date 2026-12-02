const express = require('express');

function crearHistoryRouter({ controller }) {
  const router = express.Router();

  router.get('/', controller.obtenerTodo);
  router.delete('/transcriptions', controller.limpiarTranscripciones);
  router.delete('/transcriptions/:id', controller.eliminarTranscripcion);
  router.delete('/splits', controller.limpiarSesionesFragmentos);
  router.delete('/conversions', controller.limpiarConversiones);

  return router;
}

module.exports = { crearHistoryRouter };
