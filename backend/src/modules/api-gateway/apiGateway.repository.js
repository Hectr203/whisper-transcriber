function crearApiGatewayRepository({ prisma }) {
  return {
    async listarCuentas(proveedor = null) {
      return prisma.cuentaApi.findMany({
        where: proveedor ? { proveedor } : undefined,
        orderBy: [{ prioridad: 'asc' }, { creadoEn: 'asc' }],
      });
    },

    async obtenerPorId(id) {
      return prisma.cuentaApi.findUnique({ where: { id } });
    },

    async liberarEnfriamientosExpirados(ahora = new Date()) {
      await prisma.cuentaApi.updateMany({
        where: {
          estado: 'ENFRIAMIENTO',
          enfriamientoHasta: { lte: ahora },
        },
        data: {
          estado: 'ACTIVA',
          enfriamientoHasta: null,
        },
      });
    },

    async obtenerCandidatasActivas(proveedor = 'GROQ') {
      await this.liberarEnfriamientosExpirados();
      return prisma.cuentaApi.findMany({
        where: {
          proveedor,
          activa: true,
          estado: 'ACTIVA',
        },
        orderBy: [{ prioridad: 'asc' }, { creadoEn: 'asc' }],
      });
    },

    async obtenerProximoReinicio(proveedor = 'GROQ') {
      const siguiente = await prisma.cuentaApi.findFirst({
        where: {
          proveedor,
          activa: true,
          estado: 'ENFRIAMIENTO',
          enfriamientoHasta: { not: null },
        },
        orderBy: { enfriamientoHasta: 'asc' },
        select: { enfriamientoHasta: true, etiqueta: true },
      });
      return siguiente;
    },

    async crearCuenta(datos) {
      return prisma.cuentaApi.create({ data: datos });
    },

    async actualizarCuenta(id, datos) {
      return prisma.cuentaApi.update({
        where: { id },
        data: datos,
      });
    },

    async eliminarCuenta(id) {
      return prisma.cuentaApi.delete({ where: { id } });
    },

    async registrarUso(datos) {
      return prisma.registroUsoApi.create({ data: datos });
    },

    async listarUltimosRegistros(limite = 25) {
      return prisma.registroUsoApi.findMany({
        take: Math.min(Math.max(limite, 1), 100),
        orderBy: { creadoEn: 'desc' },
        include: {
          cuentaApi: {
            select: { id: true, etiqueta: true, proveedor: true, claveEnmascarada: true },
          },
        },
      });
    },
  };
}

module.exports = { crearApiGatewayRepository };
