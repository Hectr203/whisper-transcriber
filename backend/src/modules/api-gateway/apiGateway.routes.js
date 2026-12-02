const express = require('express');
const { validarEntrada } = require('../../shared/middlewares/validar.middleware');
const {
  crearCuentaSchema,
  actualizarCuentaSchema,
  idParamSchema,
} = require('./apiGateway.schema');

function crearApiGatewayRouter({ controller }) {
  const router = express.Router();

  router.get('/accounts', controller.listar);
  router.post('/accounts', validarEntrada({ body: crearCuentaSchema }), controller.crear);
  router.post('/accounts/probe-all', controller.probarTodas);
  router.patch(
    '/accounts/:id',
    validarEntrada({ params: idParamSchema, body: actualizarCuentaSchema }),
    controller.actualizar
  );
  router.delete('/accounts/:id', validarEntrada({ params: idParamSchema }), controller.eliminar);
  router.post('/accounts/:id/probe', validarEntrada({ params: idParamSchema }), controller.probar);

  return router;
}

module.exports = { crearApiGatewayRouter };
