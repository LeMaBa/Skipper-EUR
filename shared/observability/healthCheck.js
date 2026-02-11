const pkg = require('./package.json');

/**
 * Create a health check route handler.
 * @param {Array<{name: string, check: () => Promise<boolean>}>} checks - dependency checks
 */
function createHealthCheck(checks = []) {
  return async (req, res) => {
    const results = [];
    let overallHealthy = true;

    for (const { name, check } of checks) {
      try {
        const healthy = await check();
        results.push({ name, status: healthy ? 'healthy' : 'unhealthy' });
        if (!healthy) overallHealthy = false;
      } catch (err) {
        results.push({ name, status: 'unhealthy', error: err.message });
        overallHealthy = false;
      }
    }

    const hasDegraded = results.some(r => r.status === 'unhealthy') && results.some(r => r.status === 'healthy');
    const status = overallHealthy ? 'healthy' : (hasDegraded ? 'degraded' : 'unhealthy');

    const response = {
      status,
      timestamp: new Date().toISOString(),
      uptime: Math.round(process.uptime()),
      version: pkg.version,
      checks: results
    };

    res.status(overallHealthy ? 200 : 503).json(response);
  };
}

module.exports = { createHealthCheck };
