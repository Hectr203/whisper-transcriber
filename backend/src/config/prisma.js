const { PrismaClient } = require('@prisma/client');

let prismaInstance = null;

function getPrismaClient() {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return prismaInstance;
}

async function verificarConexionBd() {
  try {
    const prisma = getPrismaClient();
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (err) {
    console.warn('[Prisma] Base de datos no disponible:', err.message);
    return false;
  }
}

async function cerrarPrisma() {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
  }
}

module.exports = {
  getPrismaClient,
  verificarConexionBd,
  cerrarPrisma,
};
