const request = require('supertest');
const express = require('express');

// Mock Supabase vor dem Import
jest.mock('../src/services/supabaseClient', () => ({
  supabase: {
    from: jest.fn(() => ({
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn().mockResolvedValue({ data: { id: 'log-123' }, error: null })
        }))
      })),
      update: jest.fn(() => ({
        eq: jest.fn().mockResolvedValue({ error: null })
      })),
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          order: jest.fn().mockResolvedValue({ data: [], error: null })
        }))
      }))
    }))
  }
}));

// Mock nodemailer
jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test-message-123' }),
    verify: jest.fn().mockResolvedValue(true),
    close: jest.fn()
  })
}));

const emailRoutes = require('../src/routes/email');

// Express App für Tests
const app = express();
app.use(express.json());
app.use('/api/email', emailRoutes);

// Test-Daten
const mockInvoice = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  invoice_number: 'RE-2026-001',
  invoice_date: '2026-01-15',
  due_date: '2026-01-29',
  customer: {
    name: 'Max Mustermann',
    company: 'Musterfirma GmbH',
    email: 'kunde@example.com'
  },
  items: [
    { description: 'Webdesign', quantity: 1, unit_price: 1000, total: 1000 }
  ],
  subtotal: 1000,
  tax_rate: 19,
  tax_amount: 190,
  total_amount: 1190,
  terms: 'Zahlbar innerhalb von 14 Tagen'
};

const mockSettings = {
  name: 'Meine Firma GmbH',
  email: 'info@meinefirma.de',
  smtp_host: 'smtp.example.com',
  smtp_port: 587,
  smtp_user: 'user@example.com',
  smtp_password: 'password123',
  from_email: 'sender@example.com',
  from_name: 'Test Sender'
};

describe('Email Service API', () => {
  describe('POST /api/email/send', () => {
    it('should send email successfully', async () => {
      const response = await request(app)
        .post('/api/email/send')
        .send({
          invoice: mockInvoice,
          settings: mockSettings,
          userId: 'user-123',
          to: 'test@example.com',
          subject: 'Test Invoice',
          body: '<p>Test body</p>'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.messageId).toBeDefined();
    });

    it('should return 400 if invoice is missing', async () => {
      const response = await request(app)
        .post('/api/email/send')
        .send({
          settings: mockSettings,
          to: 'test@example.com',
          subject: 'Test'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invoice');
    });

    it('should return 400 if recipient is missing', async () => {
      const response = await request(app)
        .post('/api/email/send')
        .send({
          invoice: mockInvoice,
          settings: mockSettings,
          subject: 'Test'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('recipient');
    });

    it('should return 400 if SMTP not configured', async () => {
      const response = await request(app)
        .post('/api/email/send')
        .send({
          invoice: mockInvoice,
          settings: { name: 'Test' }, // Missing SMTP config
          to: 'test@example.com',
          subject: 'Test'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('SMTP');
    });

    it('should validate CC email addresses', async () => {
      const response = await request(app)
        .post('/api/email/send')
        .send({
          invoice: mockInvoice,
          settings: mockSettings,
          to: 'test@example.com',
          cc: ['invalid-email'],
          subject: 'Test',
          body: 'Test'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('CC');
    });
  });

  describe('POST /api/email/preview', () => {
    it('should generate preview successfully', async () => {
      const response = await request(app)
        .post('/api/email/preview')
        .send({
          invoice: mockInvoice,
          settings: mockSettings,
          subject: 'Rechnung {{invoice_number}}',
          body: '<p>Betrag: {{formatCurrency total_amount}}</p>'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.preview.subject).toBe('Rechnung RE-2026-001');
      expect(response.body.preview.body).toContain('1.190,00');
    });

    it('should return 400 if invoice is missing', async () => {
      const response = await request(app)
        .post('/api/email/preview')
        .send({
          subject: 'Test'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invoice data is required');
    });

    it('should use default template when no body provided', async () => {
      const response = await request(app)
        .post('/api/email/preview')
        .send({
          invoice: mockInvoice,
          settings: mockSettings,
          subject: 'Test'
        });

      expect(response.status).toBe(200);
      expect(response.body.preview.body).toContain('<!DOCTYPE html>');
    });
  });

  describe('POST /api/email/verify-smtp', () => {
    it('should verify SMTP connection successfully', async () => {
      const response = await request(app)
        .post('/api/email/verify-smtp')
        .send({
          smtp_host: 'smtp.example.com',
          smtp_port: 587,
          smtp_user: 'user@example.com',
          smtp_password: 'password',
          from_email: 'sender@example.com'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should return 400 if host is missing', async () => {
      const response = await request(app)
        .post('/api/email/verify-smtp')
        .send({
          smtp_port: 587,
          smtp_user: 'user@example.com',
          smtp_password: 'password',
          from_email: 'sender@example.com'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('host');
    });

    it('should return 400 if from_email is invalid', async () => {
      const response = await request(app)
        .post('/api/email/verify-smtp')
        .send({
          smtp_host: 'smtp.example.com',
          smtp_port: 587,
          smtp_user: 'user@example.com',
          smtp_password: 'password',
          from_email: 'invalid-email'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('from_email');
    });
  });

  describe('POST /api/email/encrypt-password', () => {
    it('should encrypt password successfully', async () => {
      const response = await request(app)
        .post('/api/email/encrypt-password')
        .send({
          password: 'mySecretPassword'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.encrypted).toBeDefined();
      expect(response.body.encrypted).toContain(':'); // Format: iv:authTag:ciphertext
    });

    it('should return 400 if password is missing', async () => {
      const response = await request(app)
        .post('/api/email/encrypt-password')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Password is required');
    });
  });

  describe('GET /api/email/logs/:invoiceId', () => {
    it('should return logs for invoice', async () => {
      const response = await request(app)
        .get('/api/email/logs/123e4567-e89b-12d3-a456-426614174000');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.logs)).toBe(true);
    });
  });
});

describe('Error Handling', () => {
  it('should handle malformed JSON gracefully', async () => {
    const response = await request(app)
      .post('/api/email/send')
      .set('Content-Type', 'application/json')
      .send('{ invalid json }');

    expect(response.status).toBe(400);
  });

  it('should handle empty request body', async () => {
    const response = await request(app)
      .post('/api/email/send')
      .send({});

    expect(response.status).toBe(400);
  });
});

describe('Email Content Validation', () => {
  it('should render template variables in email body', async () => {
    const response = await request(app)
      .post('/api/email/preview')
      .send({
        invoice: mockInvoice,
        settings: mockSettings,
        subject: 'Test',
        body: '<p>Kunde: {{customer_name}}</p><p>Firma: {{customer_company}}</p>'
      });

    expect(response.body.preview.body).toContain('Max Mustermann');
    expect(response.body.preview.body).toContain('Musterfirma GmbH');
  });

  it('should include plain text version in preview', async () => {
    const response = await request(app)
      .post('/api/email/preview')
      .send({
        invoice: mockInvoice,
        settings: mockSettings,
        subject: 'Test',
        body: '<p>Hello <strong>World</strong></p>'
      });

    expect(response.body.preview.plainText).toBe('Hello World');
  });
});
