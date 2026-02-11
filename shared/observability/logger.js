const pino = require('pino');

/**
 * Create a Pino logger for a service.
 * - JSON output in production
 * - Pretty-print in development
 * - Log level via LOG_LEVEL env var (default: 'info')
 */
function createLogger(serviceName) {
  const isProduction = process.env.NODE_ENV === 'production';
  const level = process.env.LOG_LEVEL || 'info';

  const options = {
    name: serviceName,
    level,
    serializers: {
      err: pino.stdSerializers.err,
      req: (req) => ({
        method: req.method,
        url: req.url,
        id: req.id
      }),
      res: (res) => ({
        statusCode: res.statusCode
      })
    }
  };

  if (!isProduction) {
    options.transport = {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss.l',
        ignore: 'pid,hostname'
      }
    };
  }

  return pino(options);
}

module.exports = { createLogger };
