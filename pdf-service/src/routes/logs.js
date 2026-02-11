const express = require('express');
const router = express.Router();

// Simple in-memory rate limiter
const rateLimits = new Map();
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
const RATE_LIMIT_MAX = 100; // max entries per minute per IP

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateLimits.get(ip);

  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimits.set(ip, { windowStart: now, count: 1 });
    return true;
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }

  entry.count++;
  return true;
}

// Clean up old rate limit entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateLimits) {
    if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
      rateLimits.delete(ip);
    }
  }
}, 300000);

// Allowed log fields
const ALLOWED_LEVELS = ['error', 'warn', 'info', 'metric'];

// SEC-14: Enhanced validation with size limits
function validateEntry(entry) {
  if (!entry || typeof entry !== 'object') return false;
  if (!entry.level || !ALLOWED_LEVELS.includes(entry.level)) return false;
  if (!entry.message || typeof entry.message !== 'string') return false;
  if (entry.message.length > 5000) return false;
  // Validate optional fields
  if (entry.stack && (typeof entry.stack !== 'string' || entry.stack.length > 2000)) return false;
  if (entry.userAgent && (typeof entry.userAgent !== 'string' || entry.userAgent.length > 500))
    return false;
  if (entry.url && (typeof entry.url !== 'string' || entry.url.length > 2000)) return false;
  if (entry.context) {
    if (typeof entry.context !== 'object') return false;
    const contextStr = JSON.stringify(entry.context);
    if (contextStr.length > 1000) return false;
  }
  if (entry.metric) {
    if (typeof entry.metric !== 'object') return false;
    const metricStr = JSON.stringify(entry.metric);
    if (metricStr.length > 500) return false;
  }
  return true;
}

/**
 * POST /api/logs
 * Receives frontend errors/metrics and logs them via Pino.
 */
router.post('/', (req, res) => {
  const ip = req.ip || req.connection?.remoteAddress || 'unknown';

  if (!checkRateLimit(ip)) {
    return res.status(429).json({ success: false, error: 'Rate limit exceeded' });
  }

  const { entries } = req.body;

  if (!Array.isArray(entries) || entries.length === 0) {
    return res.status(400).json({ success: false, error: 'entries array required' });
  }

  const logger = req.app.locals.logger || req.log;
  const frontendLog = logger.child({ source: 'frontend' });

  let logged = 0;
  for (const entry of entries.slice(0, 50)) {
    if (!validateEntry(entry)) continue;

    const logData = {
      frontendUrl: entry.url,
      userAgent: entry.userAgent,
      ...(entry.stack && { stack: entry.stack }),
      ...(entry.context && { context: entry.context }),
      ...(entry.metric && { metric: entry.metric }),
    };

    if (entry.level === 'error') {
      frontendLog.error(logData, entry.message);
    } else if (entry.level === 'warn') {
      frontendLog.warn(logData, entry.message);
    } else {
      frontendLog.info(logData, entry.message);
    }

    logged++;
  }

  res.json({ success: true, logged });
});

module.exports = router;
