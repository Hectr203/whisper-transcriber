function crearJobsRepository({ prisma }) {
  return {
    async crear(datos) {
      return prisma.trabajoCola.create({
        data: {
          tipo: datos.tipo,
          estado: 'PENDIENTE',
          prioridad: datos.prioridad ?? 100,
          progreso: 0,
          etapa: 'queued',
          mensaje: datos.mensaje || 'En cola esperando turno...',
          entradaJson: datos.entradaJson ?? null,
          maxIntentos: datos.maxIntentos ?? 1,
        },
      });
    },

    async actualizar(id, datos) {
      return prisma.trabajoCola.update({
        where: { id },
        data: datos,
      });
    },

    async obtenerPorId(id) {
      return prisma.trabajoCola.findUnique({ where: { id } });
    },

    async listarRecientes({ limite = 30, tipo = null } = {}) {
      return prisma.trabajoCola.findMany({
        where: tipo ? { tipo } : undefined,
        orderBy: { creadoEn: 'desc' },
        take: Math.min(Math.max(limite, 1), 100),
      });
    },

    async recuperarHuerfanosAlArranque() {
      const resultado = await prisma.trabajoCola.updateMany({
        where: { estado: 'EN_PROCESO' },
        data: {
          estado: 'FALLIDO',
          etapa: 'interrupted',
          mensaje: 'Interrumpido por reinicio del servidor.',
          errorMensaje: 'El proceso fue interrumpido por un reinicio del servidor.',
          finalizadoEn: new Date(),
        },
      });
      return resultado.count;
    },
  };
}

module.exports = { crearJobsRepository };
