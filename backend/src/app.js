const express = require('express');
const morgan = require('morgan');
const { env } = require('./config/env');
const { verificarConexionBd } = require('./config/prisma');
const { errorHandlerMiddleware } = require('./shared/middlewares/error-handler.middleware');
const { router: transcriptionRoutes } = require('./routes/transcription');
const ttsRoutes = require('./routes/tts');
const youtubeRoutes = require('./routes/youtube');
const converterRoutes = require('./routes/converter');
const improveRoutes = require('./routes/improve');
const { apiGatewayRouter } = require('./modules/api-gateway');
const { jobsRouter, jobsService } = require('./modules/jobs');
const { historyRouter } = require('./modules/history');
const azureBlobService = require('./services/azureBlobService');

function crearApp() {
  const app = express();
  app.use(morgan('dev'));

  // CORS manual con soporte completo para cabeceras de API keys (Groq, ElevenLabs, NVIDIA)
  app.use((req, res, next) => {
    const origin = (req.headers.origin || '').trim().replace(/\/+$/, '');

    if (origin && (env.allowedOrigins.has(origin) || origin.startsWith('http://localhost'))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Groq-Api-Key, X-Elevenlabs-Api-Key, X-Nvidia-Api-Key'
      );
      res.setHeader('Access-Control-Max-Age', '86400');
    }

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }

    return next();
  });

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Rutas de módulos de negocio
  app.use('/api/gateway', apiGatewayRouter);
  app.use('/api/jobs', jobsRouter);
  app.use('/api/history', historyRouter);
  app.use('/api/transcription', transcriptionRoutes);
  app.use('/api/tts', ttsRoutes);
  app.use('/api/youtube', youtubeRoutes);
  app.use('/api/converter', converterRoutes);
  app.use('/api/improve', improveRoutes);

  // Limpieza manual de almacenamiento temporal
  app.post('/api/storage/cleanup', async (req, res, next) => {
    try {
      const eliminadosCargas = await azureBlobService.eliminarArchivosExpirados('cargas/');
      const eliminadosTemporales = await azureBlobService.eliminarArchivosExpirados('temporales/');
      res.json({ ok: true, success: true, eliminados: eliminadosCargas + eliminadosTemporales });
    } catch (err) {
      next(err);
    }
  });

  // Health check rápido (<10ms) con estado de PostgreSQL, concurrencia y memoria para monitoreo Azure
  app.get('/api/health', async (req, res) => {
    let azureConnected = false;
    const storage = azureBlobService.getStatus();
    try {
      if (azureBlobService.containerClient) {
        azureConnected = await azureBlobService.containerClient.exists();
      }
    } catch (_) {}

    const dbConnected = await verificarConexionBd();
    const mem = process.memoryUsage();

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: '2.0.0',
      database: dbConnected ? 'connected' : 'disconnected',
      concurrency: jobsService.obtenerEstadoConcurrencia(),
      memoryMb: {
        rss: Math.round(mem.rss / (1024 * 1024)),
        heapUsed: Math.round(mem.heapUsed / (1024 * 1024)),
      },
      storage,
      azureBlobStorage: azureConnected ? 'connected' : 'disconnected',
    });
  });

  app.use(errorHandlerMiddleware);

  return app;
}

module.exports = { crearApp };
