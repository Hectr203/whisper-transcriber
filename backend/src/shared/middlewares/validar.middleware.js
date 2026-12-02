function validarEntrada({ body, params, query } = {}) {
  return (req, res, next) => {
    try {
      req.validado = {};
      if (body) req.validado.body = body.parse(req.body ?? {});
      if (params) req.validado.params = params.parse(req.params ?? {});
      if (query) req.validado.query = query.parse(req.query ?? {});
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = { validarEntrada };
