const { proyectarCuentaApi, proyectarResumenGlobal } = require('./apiGateway.dto');

function crearApiGatewayController({ apiGatewayService }) {
  return {
    async listar(req, res, next) {
      try {
        const proveedor = req.query.proveedor ? String(req.query.proveedor).toUpperCase() : null;
        const { cuentas, registrosRecientes } = await apiGatewayService.listarPanel(proveedor);
        const cuentasProyectadas = cuentas.map(proyectarCuentaApi);
        const resumen = proyectarResumenGlobal(cuentasProyectadas);

        res.json({
          ok: true,
          data: {
            resumen,
            cuentas: cuentasProyectadas,
            registrosRecientes,
          },
        });
      } catch (err) {
        next(err);
      }
    },

    async crear(req, res, next) {
      try {
        const cuenta = await apiGatewayService.crearCuenta(req.validado.body);
        res.status(201).json({
          ok: true,
          mensaje: 'Cuenta API registrada correctamente',
          data: proyectarCuentaApi(cuenta),
        });
      } catch (err) {
        next(err);
      }
    },

    async actualizar(req, res, next) {
      try {
        const cuenta = await apiGatewayService.actualizarCuenta(
          req.validado.params.id,
          req.validado.body
        );
        res.json({
          ok: true,
          mensaje: 'Cuenta API actualizada correctamente',
          data: proyectarCuentaApi(cuenta),
        });
      } catch (err) {
        next(err);
      }
    },

    async eliminar(req, res, next) {
      try {
        const data = await apiGatewayService.eliminarCuenta(req.validado.params.id);
        res.json({
          ok: true,
          mensaje: 'Cuenta API eliminada correctamente',
          data,
        });
      } catch (err) {
        next(err);
      }
    },

    async probar(req, res, next) {
      try {
        const cuenta = await apiGatewayService.probarCuenta(req.validado.params.id);
        res.json({
          ok: true,
          mensaje: 'Cuota y estado verificados',
          data: proyectarCuentaApi(cuenta),
        });
      } catch (err) {
        next(err);
      }
    },

    async probarTodas(req, res, next) {
      try {
        const proveedor = req.query.proveedor ? String(req.query.proveedor).toUpperCase() : 'GROQ';
        const resultado = await apiGatewayService.probarTodasLasCuentas(proveedor);
        res.json({
          ok: true,
          mensaje: `Sincronización completada (${resultado.verificadas} verificadas)`,
          data: resultado,
        });
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = { crearApiGatewayController };
