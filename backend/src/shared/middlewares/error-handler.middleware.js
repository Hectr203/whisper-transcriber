const { ZodError } = require('zod');
const { AppError } = require('../errors/app.error');
const { env } = require('../../config/env');

function errorHandlerMiddleware(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ZodError) {
    const campos = err.issues.map((issue) => ({
      campo: issue.path.join('.') || 'entrada',
      mensaje: issue.message,
    }));
    return res.status(400).json({
      ok: false,
      error: 'DATOS_INVALIDOS',
      mensaje: campos[0]?.mensaje || 'Los datos enviados no son válidos.',
      message: campos[0]?.mensaje || 'Los datos enviados no son válidos.',
      detalles: campos,
    });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({
      ok: false,
      error: err.codigo,
      mensaje: err.message,
      message: err.message,
      ...(err.detalles ? { detalles: err.detalles } : {}),
    });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    const msg = `El archivo supera el límite de ${env.maxFileSizeMb} MB`;
    return res.status(413).json({
      ok: false,
      error: 'ARCHIVO_DEMASIADO_GRANDE',
      mensaje: msg,
      message: msg,
    });
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    const msg = err.field && err.field !== 'audio' ? err.field : 'Usa el campo "audio" para subir un archivo válido';
    return res.status(400).json({
      ok: false,
      error: 'ARCHIVO_INVALIDO',
      mensaje: msg,
      message: msg,
    });
  }

  console.error('[ERROR]', err.message);
  const status = err.status || 500;
  return res.status(status).json({
    ok: false,
    error: 'ERROR_INTERNO',
    mensaje: status < 500 ? err.message : 'Ocurrió un error inesperado. Intenta de nuevo.',
    message: status < 500 ? err.message : 'Ocurrió un error inesperado. Intenta de nuevo.',
  });
}

module.exports = { errorHandlerMiddleware };
