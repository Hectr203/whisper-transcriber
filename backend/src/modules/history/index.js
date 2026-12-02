const { getPrismaClient } = require('../../config/prisma');
const { crearHistoryRepository } = require('./history.repository');
const { crearHistoryService } = require('./history.service');
const { crearHistoryController } = require('./history.controller');
const { crearHistoryRouter } = require('./history.routes');

const repositorio = crearHistoryRepository({ prisma: getPrismaClient() });
const historyService = crearHistoryService({ repositorio });
const controller = crearHistoryController({ historyService });
const historyRouter = crearHistoryRouter({ controller });

module.exports = {
  historyRouter,
  historyService,
};
