const os = require('os');
const { env } = require('./config/env');
const { cerrarPrisma, verificarConexionBd } = require('./config/prisma');
const { crearApp } = require('./app');
const { jobsService } = require('./modules/jobs');
const azureBlobService = require('./services/azureBlobService');

const app = crearApp();

// Inicialización asíncrona no bloqueante de almacenamiento temporal y cola de trabajos
azureBlobService.inicializar().catch((err) => {
  console.error('[Startup] No se pudo inicializar el almacenamiento temporal:', err.message);
});

jobsService.inicializar().catch((err) => {
  console.warn('[Startup] Error inicializando cola de trabajos:', err.message);
});

if (!process.env.GROQ_API_KEY) {
  console.warn('⚠️  GROQ_API_KEY no está en .env: el API Gateway usará las cuentas registradas en PostgreSQL o la clave del cliente.');
}
if (!env.hasExplicitEncryptionSecret) {
  console.warn('⚠️  API_KEY_ENCRYPTION_SECRET no está definida en .env (usando derivación local). Configúrala en producción.');
}

const server = app.listen(env.port, async () => {
  const dbOk = await verificarConexionBd();
  console.log(`\n🎙️  Voxelis Backend (Arquitectura Modular + API Gateway + Concurrencia)`);
  console.log(`✅  Servidor activo en http://localhost:${env.port}`);
  console.log(`🐘  PostgreSQL: ${dbOk ? 'Conectado' : 'Sin conexión (verifica DATABASE_URL)'}`);
  console.log(`⚙️   Concurrencia -> FFmpeg: ${env.concurrency.ffmpeg} (threads=${env.concurrency.ffmpegThreads}) | Whisper: ${env.concurrency.whisper} | YouTube: ${env.concurrency.youtube}`);
  console.log(`📁  Directorio temporal: ${os.tmpdir()}`);
  console.log(`💾  Almacenamiento temporal: ${azureBlobService.getStatus().mode}\n`);
});

// Cierre ordenado para reinicios limpios en Azure App Service / contenedores
async function cierreOrdenado(signal) {
  console.log(`\n[Shutdown] Señal ${signal} recibida. Cerrando servidor y conexiones...`);
  server.close(async () => {
    await cerrarPrisma();
    console.log('[Shutdown] Cierre completado correctamente.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => cierreOrdenado('SIGTERM'));
process.on('SIGINT', () => cierreOrdenado('SIGINT'));
