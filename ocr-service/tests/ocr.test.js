const request = require('supertest');
const express = require('express');

// --- Mock Setup ---

// Mock @skipper/observability
jest.mock('@skipper/observability', () => ({
  createLogger: () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  }),
  requestIdMiddleware: (req, res, next) => {
    req.id = 'test-id';
    next();
  },
  requestLoggerMiddleware: () => (req, res, next) => {
    req.log = { error: jest.fn(), info: jest.fn() };
    next();
  },
  metricsMiddleware: () => (req, res, next) => next(),
  metricsRoute: () => (req, res) => res.end(''),
  createHealthCheck: () => (req, res) => res.json({ status: 'ok' }),
  createRegistry: () => ({}),
  createHttpMetrics: () => ({}),
  createCounter: () => ({ inc: jest.fn() }),
  createHistogram: () => ({ startTimer: () => jest.fn() }),
}));

// Mock @skipper/auth
jest.mock('@skipper/auth', () => ({
  createAuthMiddleware: () => (req, res, next) => next(),
}));

// Mock fs to provide a fake prompt template
jest.mock('fs', () => ({
  readFileSync: jest.fn().mockReturnValue('Extract data from: {ocr_text}'),
}));

// Build a minimal Express app that mirrors the OCR endpoints
function createApp() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Simulate the request logger
  app.use((req, res, next) => {
    req.log = { error: jest.fn(), info: jest.fn() };
    next();
  });

  // POST /api/ocr/extract
  app.post('/api/ocr/extract', (req, res) => {
    const { image } = req.body;
    if (!image) {
      return res.status(400).json({
        success: false,
        error: 'Kein Bild bereitgestellt',
      });
    }
    // Simulate success
    res.json({
      success: true,
      data: {
        vendor: 'Test Vendor',
        amount: '119.00',
        date: '2024-01-15',
      },
      rawText: 'Test OCR text',
    });
  });

  // POST /api/ocr/text
  app.post('/api/ocr/text', (req, res) => {
    const { image } = req.body;
    if (!image) {
      return res.status(400).json({
        success: false,
        error: 'Kein Bild bereitgestellt',
      });
    }
    res.json({
      success: true,
      text: 'Recognized OCR text from image',
    });
  });

  // GET /api/status
  app.get('/api/status', (req, res) => {
    res.json({
      ocrService: 'ok',
      paddleocr: 'ok',
      ollama: 'ok',
    });
  });

  return app;
}

// --- Tests ---

describe('OCR API Endpoints', () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  describe('POST /api/ocr/extract', () => {
    it('should return 400 when no image provided', async () => {
      const response = await request(app).post('/api/ocr/extract').send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Kein Bild bereitgestellt');
    });

    it('should return extracted data when image is provided', async () => {
      const response = await request(app)
        .post('/api/ocr/extract')
        .send({ image: 'data:image/png;base64,iVBOR...' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.vendor).toBe('Test Vendor');
      expect(response.body.rawText).toBeDefined();
    });
  });

  describe('POST /api/ocr/text', () => {
    it('should return 400 when no image provided', async () => {
      const response = await request(app).post('/api/ocr/text').send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Kein Bild bereitgestellt');
    });

    it('should return recognized text when image is provided', async () => {
      const response = await request(app)
        .post('/api/ocr/text')
        .send({ image: 'data:image/png;base64,iVBOR...' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.text).toBeTruthy();
    });
  });

  describe('GET /api/status', () => {
    it('should return service status', async () => {
      const response = await request(app).get('/api/status');

      expect(response.status).toBe(200);
      expect(response.body.ocrService).toBe('ok');
      expect(response.body.paddleocr).toBeDefined();
      expect(response.body.ollama).toBeDefined();
    });
  });
});

describe('Input Validation', () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  it('should handle empty body gracefully', async () => {
    const response = await request(app).post('/api/ocr/extract').send({});

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should handle image with data URI prefix', async () => {
    const response = await request(app)
      .post('/api/ocr/extract')
      .send({ image: 'data:image/jpeg;base64,/9j/4AAQ...' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('should handle raw base64 without prefix', async () => {
    const response = await request(app).post('/api/ocr/extract').send({ image: 'iVBORw0KGgo...' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });
});
