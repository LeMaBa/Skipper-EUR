const { createLogger } = require('./logger');
const {
  createRegistry,
  createHttpMetrics,
  createCounter,
  createHistogram,
  metricsRoute
} = require('./metrics');
const {
  requestIdMiddleware,
  requestLoggerMiddleware,
  metricsMiddleware,
  errorHandlerMiddleware
} = require('./middleware');
const { createHealthCheck } = require('./healthCheck');

module.exports = {
  // Logger
  createLogger,

  // Metrics
  createRegistry,
  createHttpMetrics,
  createCounter,
  createHistogram,
  metricsRoute,

  // Middleware
  requestIdMiddleware,
  requestLoggerMiddleware,
  metricsMiddleware,
  errorHandlerMiddleware,

  // Health Check
  createHealthCheck
};
