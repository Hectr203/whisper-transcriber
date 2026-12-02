class AppError extends Error {
  constructor(mensaje, status = 500, codigo = 'ERROR_INTERNO', detalles = null) {
    super(mensaje);
    this.name = this.constructor.name;
    this.status = status;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

class ValidationError extends AppError {
  constructor(mensaje, detalles = null) {
    super(mensaje, 400, 'DATOS_INVALIDOS', detalles);
  }
}

class NotFoundError extends AppError {
  constructor(mensaje = 'No se encontró el recurso solicitado') {
    super(mensaje, 404, 'RECURSO_NO_ENCONTRADO');
  }
}

class QuotaExhaustedError extends AppError {
  constructor(mensaje, detalles = null) {
    super(mensaje, 429, 'CUOTA_AGOTADA', detalles);
  }
}

module.exports = {
  AppError,
  ValidationError,
  NotFoundError,
  QuotaExhaustedError,
};
