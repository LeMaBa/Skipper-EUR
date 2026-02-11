const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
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
const pdfRoutes = require('./src/routes/pdf');
const einvoiceRoutes = require('./src/routes/einvoice');
const logsRoutes = require('./src/routes/logs');

const app = express();
const PORT = process.env.PORT || 3002;

// Logger
const logger = createLogger('pdf-service');

// Metrics
const registry = createRegistry();
const httpMetrics = createHttpMetrics(registry);

// Business Metrics
const pdfGeneratedTotal = createCounter(registry, 'pdf_generated_total', 'Total PDFs generated', [
  'format',
]);
const pdfGenerationDuration = createHistogram(
  registry,
  'pdf_generation_duration_seconds',
  'PDF generation duration in seconds',
  ['format']
);
const einvoiceParsedTotal = createCounter(
  registry,
  'einvoice_parsed_total',
  'Total e-invoices parsed',
  ['format']
);

// Export business metrics for routes to use
app.locals.metrics = { pdfGeneratedTotal, pdfGenerationDuration, einvoiceParsedTotal };
app.locals.logger = logger;

// SEC-06: Security headers
app.use(
  helmet({
    contentSecurityPolicy: false, // Handled by nginx in production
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
  app.use('/api', createAuthMiddleware({ jwtSecret, excludePaths: ['/api/logs'] }));
  logger.info('Auth middleware mounted on /api routes');
} else {
  logger.warn('SUPABASE_JWT_SECRET not set - API routes are unprotected!');
}

// Static Dashboard
app.use(express.static(path.join(__dirname, 'src/public')));

// Health Check
app.get(
  '/health',
  createHealthCheck([
    {
      name: 'puppeteer',
      check: async () => {
        return true;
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

// SEC-08: Rate limiting on PDF generation
const pdfRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  message: { success: false, error: 'Zu viele Anfragen. Bitte warten Sie.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/pdf', pdfRateLimit, pdfRoutes);
app.use('/api/einvoice', pdfRateLimit, einvoiceRoutes);

// Frontend Log Endpoint
app.use('/api/logs', logsRoutes);

// SEC-18: Error Handler with sanitized messages
app.use((err, req, res, _next) => {
  const logger = req.log || req.app.locals.logger;
  if (logger) {
    logger.error({ err, requestId: req.id }, 'Unhandled error');
  }
  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    success: false,
    error:
      process.env.NODE_ENV === 'production'
        ? 'Interner Serverfehler'
        : err.message || 'Interner Serverfehler',
  });
});

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'PDF Service started');
});
