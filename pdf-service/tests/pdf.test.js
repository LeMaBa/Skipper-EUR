const request = require('supertest');
const express = require('express');

// Mock Supabase vor dem Import
jest.mock('../src/services/supabaseClient', () => ({
  supabase: {
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn().mockResolvedValue({ data: { path: 'test/path.pdf' }, error: null }),
      })),
    },
    from: jest.fn(() => ({
      update: jest.fn(() => ({
        eq: jest.fn().mockResolvedValue({ error: null }),
      })),
    })),
  },
}));

// Mock Puppeteer (um echten Browser zu vermeiden in Tests)
jest.mock('puppeteer', () => ({
  launch: jest.fn().mockResolvedValue({
    newPage: jest.fn().mockResolvedValue({
      setDefaultNavigationTimeout: jest.fn(),
      setDefaultTimeout: jest.fn(),
      setContent: jest.fn().mockResolvedValue(undefined),
      pdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-1.4 test pdf content')),
      close: jest.fn().mockResolvedValue(undefined),
    }),
    close: jest.fn().mockResolvedValue(undefined),
  }),
}));

const pdfRoutes = require('../src/routes/pdf');

// Mock-User ID für Tests
const TEST_USER_ID = 'user-123-456-789-abc';

// Express App für Tests mit Middleware-Mocks
function createTestApp() {
  const app = express();
  app.use(express.json());

  // Mock req.log (normalerweise von @skipper/observability)
  app.use((req, _res, next) => {
    req.log = {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
    };
    next();
  });

  // Mock req.user (normalerweise von @skipper/auth)
  app.use((req, _res, next) => {
    req.user = { id: TEST_USER_ID };
    next();
  });

  // Mock app.locals.metrics (normalerweise in index.js gesetzt)
  app.locals.metrics = {
    pdfGeneratedTotal: { inc: jest.fn() },
    pdfGenerationDuration: { startTimer: jest.fn(() => jest.fn()) },
  };

  app.use('/api/pdf', pdfRoutes);
  return app;
}

// Test-Daten
const mockInvoice = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  invoice_number: 'RE-2024-001',
  invoice_date: '2024-01-15',
  due_date: '2024-01-29',
  customer: {
    name: 'Max Mustermann',
    company: 'Musterfirma GmbH',
    address: 'Musterstraße 123',
    postal_code: '12345',
    city: 'Musterstadt',
  },
  items: [
    { description: 'Webdesign', quantity: 1, unit_price: 1000, total: 1000 },
    { description: 'Hosting (12 Monate)', quantity: 12, unit_price: 10, total: 120 },
  ],
  subtotal: 1120,
  tax_rate: 19,
  tax_amount: 212.8,
  total_amount: 1332.8,
  terms: 'Zahlbar innerhalb von 14 Tagen',
};

const mockSettings = {
  name: 'Meine Firma GmbH',
  address: 'Hauptstraße 1',
  postal_code: '20095',
  city: 'Hamburg',
  email: 'info@meinefirma.de',
  phone: '+49 40 123456',
  bank_name: 'Sparkasse Hamburg',
  iban: 'DE89 3704 0044 0532 0130 00',
  bic: 'COBADEFFXXX',
};

describe('PDF Service API', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  describe('POST /api/pdf/generate', () => {
    it('should generate a PDF successfully', async () => {
      const response = await request(app).post('/api/pdf/generate').send({
        invoice: mockInvoice,
        settings: mockSettings,
      });

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toBe('application/pdf');
      expect(response.headers['content-disposition']).toContain('RE-2024-001');
    });

    it('should return 400 if invoice is missing', async () => {
      const response = await request(app).post('/api/pdf/generate').send({
        settings: mockSettings,
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invoice data is required');
    });

    it('should handle invoice without customer gracefully', async () => {
      const invoiceWithoutCustomer = { ...mockInvoice, customer: null };

      const response = await request(app).post('/api/pdf/generate').send({
        invoice: invoiceWithoutCustomer,
        settings: mockSettings,
      });

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toBe('application/pdf');
    });

    it('should handle invoice without items gracefully', async () => {
      const invoiceWithoutItems = { ...mockInvoice, items: [] };

      const response = await request(app).post('/api/pdf/generate').send({
        invoice: invoiceWithoutItems,
        settings: mockSettings,
      });

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toBe('application/pdf');
    });
  });

  describe('POST /api/pdf/preview', () => {
    it('should generate HTML preview successfully', async () => {
      const response = await request(app).post('/api/pdf/preview').send({
        invoice: mockInvoice,
        settings: mockSettings,
      });

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/html');
      expect(response.text).toContain('<!DOCTYPE html>');
      expect(response.text).toContain('RE-2024-001');
      expect(response.text).toContain('Max Mustermann');
    });

    it('should return 400 if invoice is missing', async () => {
      const response = await request(app).post('/api/pdf/preview').send({
        settings: mockSettings,
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should include style settings in preview', async () => {
      const response = await request(app)
        .post('/api/pdf/preview')
        .send({
          invoice: mockInvoice,
          settings: mockSettings,
          styleSettings: {
            primaryColor: '#FF0000',
            fontFamily: 'Georgia, serif',
          },
        });

      expect(response.status).toBe(200);
      expect(response.text).toContain('#FF0000');
      expect(response.text).toContain('Georgia');
    });
  });

  describe('POST /api/pdf/archive', () => {
    it('should archive PDF successfully', async () => {
      const response = await request(app).post('/api/pdf/archive').send({
        invoice: mockInvoice,
        settings: mockSettings,
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.pdfPath).toContain(TEST_USER_ID);
      expect(response.body.pdfPath).toContain('RE-2024-001');
    });

    it('should return 400 if invoice is missing', async () => {
      const response = await request(app).post('/api/pdf/archive').send({
        settings: mockSettings,
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invoice data is required');
    });

    it('should handle special characters in invoice number', async () => {
      const invoiceWithSlash = {
        ...mockInvoice,
        invoice_number: 'RE/2024/001',
      };

      const response = await request(app).post('/api/pdf/archive').send({
        invoice: invoiceWithSlash,
        settings: mockSettings,
      });

      expect(response.status).toBe(200);
      expect(response.body.pdfPath).toContain('RE-2024-001'); // Slashes ersetzt
    });
  });
});

describe('PDF Content Validation', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  it('should include all invoice details in generated HTML', async () => {
    const response = await request(app).post('/api/pdf/preview').send({
      invoice: mockInvoice,
      settings: mockSettings,
    });

    const html = response.text;

    // Rechnungsdetails
    expect(html).toContain('RE-2024-001');
    expect(html).toContain('15.01.2024'); // formatiertes Datum

    // Kunde
    expect(html).toContain('Max Mustermann');
    expect(html).toContain('Musterfirma GmbH');
    expect(html).toContain('Musterstadt');

    // Positionen
    expect(html).toContain('Webdesign');
    expect(html).toContain('Hosting');

    // Beträge
    expect(html).toContain('1.332,80'); // Gesamtbetrag formatiert

    // Firma
    expect(html).toContain('Meine Firma GmbH');
    expect(html).toContain('Hamburg');
  });

  it('should show small business notice when tax_rate is 0', async () => {
    const smallBusinessInvoice = {
      ...mockInvoice,
      tax_rate: 0,
      tax_amount: 0,
      total_amount: 1120,
    };

    const response = await request(app).post('/api/pdf/preview').send({
      invoice: smallBusinessInvoice,
      settings: mockSettings,
    });

    expect(response.text).toContain('§19 UStG');
  });

  it('should show tax when tax_rate > 0', async () => {
    const response = await request(app).post('/api/pdf/preview').send({
      invoice: mockInvoice,
      settings: mockSettings,
    });

    expect(response.text).toContain('MwSt');
    expect(response.text).toContain('19%');
  });
});

describe('Error Handling', () => {
  let app;

  beforeAll(() => {
    app = createTestApp();
  });

  it('should handle malformed JSON gracefully', async () => {
    const response = await request(app)
      .post('/api/pdf/generate')
      .set('Content-Type', 'application/json')
      .send('{ invalid json }');

    expect(response.status).toBe(400);
  });

  it('should handle empty request body', async () => {
    const response = await request(app).post('/api/pdf/generate').send({});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Invoice data is required');
  });
});
