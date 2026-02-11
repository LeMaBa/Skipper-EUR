const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const {
  createLogger,
  requestIdMiddleware,
  requestLoggerMiddleware,
  metricsMiddleware,
  metricsRoute,
  errorHandlerMiddleware,
  createHealthCheck,
  createRegistry,
  createHttpMetrics,
  createCounter,
  createHistogram,
} = require('@skipper/observability');

const { createAuthMiddleware } = require('@skipper/auth');
const emailRoutes = require('./src/routes/email');
const inboxRoutes = require('./src/routes/inbox');
const imapPoller = require('./src/services/imapPoller');

const app = express();
const PORT = process.env.PORT || 3003;

// Logger
const logger = createLogger('email-service');

// Metrics
const registry = createRegistry();
const httpMetrics = createHttpMetrics(registry);

// Business Metrics
const emailsSentTotal = createCounter(registry, 'emails_sent_total', 'Total emails sent', ['type']);
const imapMessagesProcessed = createCounter(
  registry,
  'imap_messages_processed_total',
  'Total IMAP messages processed',
  ['status']
);
const smtpSendDuration = createHistogram(
  registry,
  'smtp_send_duration_seconds',
  'SMTP send duration in seconds'
);

// Export for routes
app.locals.metrics = { emailsSentTotal, imapMessagesProcessed, smtpSendDuration };
app.locals.logger = logger;

// SEC-06: Security headers
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

// SEC-05: CORS whitelist
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : ['http://localhost:5173', 'http://localhost:3000'];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
  })
);

// SEC-12: Reduced JSON body limit
app.use(express.json({ limit: '10mb' }));

// SEC-20: Request timeout
app.use((req, res, next) => {
  req.setTimeout(30000);
  res.setTimeout(30000);
  next();
});

app.use(requestIdMiddleware);
app.use(requestLoggerMiddleware(logger));
app.use(metricsMiddleware(httpMetrics));

// SEC-04: JWT Authentication
const jwtSecret = process.env.SUPABASE_JWT_SECRET;
if (jwtSecret) {
  app.use('/api', createAuthMiddleware({ jwtSecret }));
  logger.info('Auth middleware mounted on /api routes');
} else {
  logger.warn('SUPABASE_JWT_SECRET not set - API routes are unprotected!');
}

// Health Check
app.get(
  '/health',
  createHealthCheck([
    {
      name: 'supabase',
      check: async () => {
        const { supabase } = require('./src/services/supabaseClient');
        return !!supabase;
      },
    },
  ])
);

// SEC-10: Metrics endpoint restricted to internal networks
app.get(
  '/metrics',
  (req, res, next) => {
    const ip = req.ip || req.connection?.remoteAddress || '';
    const isInternal =
      ip === '127.0.0.1' ||
      ip === '::1' ||
      ip === '::ffff:127.0.0.1' ||
      ip.startsWith('172.') ||
      ip.startsWith('10.') ||
      ip.startsWith('192.168.') ||
      ip.startsWith('::ffff:172.') ||
      ip.startsWith('::ffff:10.') ||
      ip.startsWith('::ffff:192.168.');
    if (!isInternal && process.env.NODE_ENV === 'production') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  },
  metricsRoute(registry)
);

// SEC-08: Rate limiting on email sending
const emailRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, error: 'Zu viele Anfragen. Bitte warten Sie.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/email', emailRateLimit, emailRoutes);
app.use('/api/inbox', inboxRoutes);

// SEC-18: Error Handler with sanitized messages
app.use((err, req, res, _next) => {
  const log = req.log || logger;
  log.error({ err, requestId: req.id }, 'Unhandled error');
  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    success: false,
    error:
      process.env.NODE_ENV === 'production'
        ? 'Interner Serverfehler'
        : err.message || 'Interner Serverfehler',
  });
});

// Only start server if not in test mode
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, async () => {
    logger.info({ port: PORT }, 'Email Service started');

    // IMAP-Poller für aktive Konfigurationen starten
    await imapPoller.initializeActivePollers();
  });
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, stopping IMAP pollers...');
  imapPoller.stopAll();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, stopping IMAP pollers...');
  imapPoller.stopAll();
  process.exit(0);
});

module.exports = app;
