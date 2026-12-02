const { getPrismaClient } = require('../../config/prisma');
const { crearApiGatewayRepository } = require('./apiGateway.repository');
const { crearApiGatewayService } = require('./apiGateway.service');
const { crearApiGatewayController } = require('./apiGateway.controller');
const { crearApiGatewayRouter } = require('./apiGateway.routes');

const repositorio = crearApiGatewayRepository({ prisma: getPrismaClient() });
const apiGatewayService = crearApiGatewayService({ repositorio });
const controller = crearApiGatewayController({ apiGatewayService });
const apiGatewayRouter = crearApiGatewayRouter({ controller });

module.exports = {
  apiGatewayRouter,
  apiGatewayService,
};
