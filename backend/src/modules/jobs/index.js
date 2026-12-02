const { getPrismaClient } = require('../../config/prisma');
const { env } = require('../../config/env');
const { crearJobsRepository } = require('./jobs.repository');
const { crearJobsService } = require('./jobs.service');
const { crearJobsController } = require('./jobs.controller');
const { crearJobsRouter } = require('./jobs.routes');

const repositorio = crearJobsRepository({ prisma: getPrismaClient() });
const jobsService = crearJobsService({
  repositorio,
  limitesConcurrencia: {
    ffmpeg: env.concurrency.ffmpeg,
    whisper: env.concurrency.whisper,
    youtube: env.concurrency.youtube,
  },
});
const controller = crearJobsController({ jobsService });
const jobsRouter = crearJobsRouter({ controller });

module.exports = {
  jobsRouter,
  jobsService,
};
