const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');
const { createAuthMiddleware } = require('@skipper/auth');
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

const app = express();
const PORT = process.env.PORT || 3001;

// Konfiguration
const PADDLEOCR_URL = process.env.PADDLEOCR_URL || 'http://paddleocr:8866';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://ollama:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2';

// Logger
const logger = createLogger('ocr-service');

// Metrics
const registry = createRegistry();
const httpMetrics = createHttpMetrics(registry);

// Business Metrics
const ocrRequestsTotal = createCounter(registry, 'ocr_requests_total', 'Total OCR requests', [
  'status',
]);
const ocrProcessingDuration = createHistogram(
  registry,
  'ocr_processing_duration_seconds',
  'OCR processing duration in seconds'
);
const ollamaExtractionDuration = createHistogram(
  registry,
  'ollama_extraction_duration_seconds',
  'Ollama extraction duration in seconds'
);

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

// SEC-12: Reduced JSON body limit (higher for base64 images)
app.use(express.json({ limit: '15mb' }));

// SEC-20: Request timeout (longer for OCR processing)
app.use((req, res, next) => {
  req.setTimeout(120000);
  res.setTimeout(120000);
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

// Prompt laden
const extractPromptTemplate = fs.readFileSync(
  path.join(__dirname, 'prompts', 'extract-receipt.txt'),
  'utf-8'
);

// Health Check
app.get(
  '/health',
  createHealthCheck([
    {
      name: 'paddleocr',
      check: async () => {
        try {
          const res = await fetch(`${PADDLEOCR_URL}/health`, { signal: AbortSignal.timeout(5000) });
          return res.ok;
        } catch {
          return false;
        }
      },
    },
    {
      name: 'ollama',
      check: async () => {
        try {
          const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(5000) });
          return res.ok;
        } catch {
          return false;
        }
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

// OCR mit PaddleOCR durchführen (unterstützt verschiedene API-Formate)
async function performOCR(base64Image) {
  const endpoints = [
    { url: '/ocr/predict-by-base64', body: { base64_str: base64Image } },
    { url: '/ocr/base64', body: { base64_str: base64Image } },
    { url: '/predict/ocr_system', body: { images: [base64Image] } },
  ];

  let lastError = null;

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(`${PADDLEOCR_URL}${endpoint.url}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(endpoint.body),
        signal: AbortSignal.timeout(60000),
      });

      if (!response.ok) {
        continue;
      }

      const result = await response.json();
      const extractedText = extractTextFromResult(result);

      if (extractedText) {
        return extractedText;
      }
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(lastError?.message || 'Alle OCR-Endpunkte fehlgeschlagen');
}

// Text aus verschiedenen OCR-Antwortformaten extrahieren
function extractTextFromResult(result) {
  if (result.resultcode === 200 && Array.isArray(result.data)) {
    const texts = [];
    const ocrResults = result.data[0];
    if (Array.isArray(ocrResults)) {
      for (const item of ocrResults) {
        if (Array.isArray(item) && item.length >= 2) {
          const textPart = item[1];
          if (Array.isArray(textPart) && typeof textPart[0] === 'string') {
            texts.push(textPart[0]);
          }
        }
      }
    }
    if (texts.length > 0) {
      return texts.join('\n');
    }
  }

  if (result.results && Array.isArray(result.results[0])) {
    const texts = result.results[0].map(
      (item) => item.text || item[1]?.[0] || (typeof item === 'string' ? item : '')
    );
    return texts.filter((t) => t).join('\n');
  }

  if (result.data && Array.isArray(result.data)) {
    const texts = result.data.map((item) => item.text || item.words || '');
    return texts.filter((t) => t).join('\n');
  }

  if (result.result && Array.isArray(result.result)) {
    const texts = result.result.map((item) => item.text || item[1] || '');
    return texts.filter((t) => t).join('\n');
  }

  if (result.text) return result.text;
  if (result.ocr_result) return result.ocr_result;

  if (Array.isArray(result)) {
    const texts = result.map((item) =>
      typeof item === 'string' ? item : item.text || item[1]?.[0] || ''
    );
    return texts.filter((t) => t).join('\n');
  }

  return '';
}

// Daten mit Ollama LLM extrahieren
async function extractWithLLM(ocrText) {
  // SEC: Limit OCR text length to prevent prompt abuse
  const sanitizedText = ocrText.slice(0, 10000);
  const prompt = extractPromptTemplate.replace('{ocr_text}', sanitizedText);

  const response = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt: prompt,
      stream: false,
      options: {
        temperature: 0.1,
        num_predict: 500,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama error: ${response.status}`);
  }

  const result = await response.json();
  const responseText = result.response || '';

  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }

  throw new Error('Konnte keine strukturierten Daten extrahieren');
}

// SEC-08: Rate limiting on OCR processing
const ocrRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, error: 'Zu viele Anfragen. Bitte warten Sie.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Hauptendpunkt: Bild analysieren und Daten extrahieren
app.post('/api/ocr/extract', ocrRateLimit, async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({
        success: false,
        error: 'Kein Bild bereitgestellt',
      });
    }

    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');

    // 1. OCR durchführen
    const ocrEnd = ocrProcessingDuration.startTimer();
    const ocrText = await performOCR(base64Data);
    ocrEnd();

    if (!ocrText.trim()) {
      ocrRequestsTotal.inc({ status: 'error' });
      return res.status(400).json({
        success: false,
        error: 'Kein Text im Bild erkannt',
      });
    }

    // 2. Daten mit LLM extrahieren
    const llmEnd = ollamaExtractionDuration.startTimer();
    const extractedData = await extractWithLLM(ocrText);
    llmEnd();

    ocrRequestsTotal.inc({ status: 'success' });

    res.json({
      success: true,
      data: extractedData,
      rawText: ocrText,
    });
  } catch (error) {
    ocrRequestsTotal.inc({ status: 'error' });
    req.log.error({ err: error }, 'OCR extract error');
    res.status(500).json({
      success: false,
      error:
        process.env.NODE_ENV === 'production'
          ? 'OCR-Verarbeitung fehlgeschlagen'
          : error.message || 'OCR-Verarbeitung fehlgeschlagen',
    });
  }
});

// Nur OCR ohne LLM (für Debug-Zwecke)
app.post('/api/ocr/text', ocrRateLimit, async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({
        success: false,
        error: 'Kein Bild bereitgestellt',
      });
    }

    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
    const ocrText = await performOCR(base64Data);

    res.json({
      success: true,
      text: ocrText,
    });
  } catch (error) {
    req.log.error({ err: error }, 'OCR text error');
    res.status(500).json({
      success: false,
      error:
        process.env.NODE_ENV === 'production'
          ? 'OCR-Verarbeitung fehlgeschlagen'
          : error.message || 'OCR-Verarbeitung fehlgeschlagen',
    });
  }
});

// Service-Status prüfen
app.get('/api/status', async (req, res) => {
  const status = {
    ocrService: 'ok',
    paddleocr: 'unknown',
    ollama: 'unknown',
  };

  try {
    const healthEndpoints = ['/health', '/docs', '/'];
    for (const endpoint of healthEndpoints) {
      try {
        const ocrResponse = await fetch(`${PADDLEOCR_URL}${endpoint}`, {
          signal: AbortSignal.timeout(5000),
        });
        if (ocrResponse.ok) {
          status.paddleocr = 'ok';
          break;
        }
      } catch {
        continue;
      }
    }
    if (status.paddleocr === 'unknown') {
      status.paddleocr = 'error';
    }
  } catch {
    status.paddleocr = 'unreachable';
  }

  try {
    const ollamaResponse = await fetch(`${OLLAMA_URL}/api/tags`, {
      signal: AbortSignal.timeout(5000),
    });
    status.ollama = ollamaResponse.ok ? 'ok' : 'error';
  } catch {
    status.ollama = 'unreachable';
  }

  res.json(status);
});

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

app.listen(PORT, () => {
  logger.info(
    {
      port: PORT,
      paddleocrUrl: PADDLEOCR_URL,
      ollamaUrl: OLLAMA_URL,
      ollamaModel: OLLAMA_MODEL,
    },
    'OCR Service started'
  );
});
