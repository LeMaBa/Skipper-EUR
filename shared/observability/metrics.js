const client = require('prom-client');

// Create a custom registry per service to avoid global state conflicts
function createRegistry() {
  const registry = new client.Registry();
  client.collectDefaultMetrics({ register: registry });
  return registry;
}

/**
 * Create HTTP request metrics (histogram + counter).
 */
function createHttpMetrics(registry) {
  const httpRequestDuration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [registry]
  });

  const httpRequestsTotal = new client.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code'],
    registers: [registry]
  });

  return { httpRequestDuration, httpRequestsTotal };
}

/**
 * Create a custom Counter metric.
 */
function createCounter(registry, name, help, labelNames = []) {
  return new client.Counter({
    name,
    help,
    labelNames,
    registers: [registry]
  });
}

/**
 * Create a custom Histogram metric.
 */
function createHistogram(registry, name, help, labelNames = [], buckets) {
  const opts = {
    name,
    help,
    labelNames,
    registers: [registry]
  };
  if (buckets) opts.buckets = buckets;
  return new client.Histogram(opts);
}

/**
 * Express route handler that serves Prometheus metrics.
 */
function metricsRoute(registry) {
  return async (req, res) => {
    res.set('Content-Type', registry.contentType);
    res.end(await registry.metrics());
  };
}

module.exports = {
  createRegistry,
  createHttpMetrics,
  createCounter,
  createHistogram,
  metricsRoute
};
