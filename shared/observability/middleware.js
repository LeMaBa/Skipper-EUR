const { v4: uuidv4 } = require('uuid');

/**
 * Adds a unique request ID to each request.
 * Sets req.id and X-Request-ID response header.
 */
function requestIdMiddleware(req, res, next) {
  req.id = req.headers['x-request-id'] || uuidv4();
  res.setHeader('X-Request-ID', req.id);
  next();
}

/**
 * Creates a child logger on req.log with the requestId,
 * and logs request start + response finish.
 */
function requestLoggerMiddleware(logger) {
  return (req, res, next) => {
    req.log = logger.child({ requestId: req.id });
    req.log.info({ req }, 'incoming request');

    const startTime = process.hrtime.bigint();

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startTime) / 1e6;
      req.log.info(
        { res, durationMs: Math.round(durationMs * 100) / 100 },
        'request completed'
      );
    });

    next();
  };
}

/**
 * Records HTTP metrics (duration histogram + request counter).
 */
function metricsMiddleware(httpMetrics) {
  return (req, res, next) => {
    const end = httpMetrics.httpRequestDuration.startTimer();

    res.on('finish', () => {
      const route = req.route ? req.route.path : req.path;
      const labels = {
        method: req.method,
        route,
        status_code: res.statusCode
      };
      end(labels);
      httpMetrics.httpRequestsTotal.inc(labels);
    });

    next();
  };
}

/**
 * Express error handler with structured logging.
 */
function errorHandlerMiddleware(logger) {
  return (err, req, res, next) => {
    const log = req.log || logger;
    log.error(
      {
        err,
        requestId: req.id,
        method: req.method,
        url: req.url
      },
      'unhandled error'
    );

    res.status(err.status || 500).json({
      success: false,
      error: err.message || 'Internal server error'
    });
  };
}

module.exports = {
  requestIdMiddleware,
  requestLoggerMiddleware,
  metricsMiddleware,
  errorHandlerMiddleware
};
