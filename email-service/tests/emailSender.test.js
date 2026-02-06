const { EmailSender } = require('../src/services/emailSender');
const { TemplateEngine } = require('../src/services/templateEngine');

// Mock logger
const mockLogger = {
  createPendingLog: jest.fn().mockResolvedValue('log-123'),
  markAsSent: jest.fn().mockResolvedValue(),
  markAsFailed: jest.fn().mockResolvedValue()
};

// Mock transport
const createMockTransport = (sendMailResult) => {
  const mockTransport = {
    sendMail: jest.fn().mockResolvedValue(sendMailResult || { messageId: 'test-message-id' }),
    close: jest.fn()
  };
  return () => mockTransport;
};

// Test invoice and settings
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

const mockSmtpConfig = {
  smtp_host: 'smtp.example.com',
  smtp_port: 587,
  smtp_user: 'user@example.com',
  smtp_password: 'password123',
  from_email: 'sender@example.com',
  from_name: 'Test Sender'
};

const mockSettings = {
  name: 'Meine Firma GmbH',
  email: 'info@meinefirma.de',
  phone: '+49 40 123456',
  bank_name: 'Sparkasse',
  iban: 'DE89 3704 0044 0532 0130 00'
};

describe('EmailSender', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('send', () => {
    it('should send email with correct recipients', async () => {
      const mockTransportFn = createMockTransport();
      const sender = new EmailSender({
        createTransport: mockTransportFn,
        logger: mockLogger
      });

      const result = await sender.send({
        smtpConfig: mockSmtpConfig,
        userId: 'user-123',
        invoiceId: mockInvoice.id,
        to: 'test@example.com',
        subject: 'Test Subject',
        body: '<p>Test Body</p>',
        invoice: mockInvoice,
        settings: mockSettings
      });

      expect(result.success).toBe(true);
      expect(result.messageId).toBe('test-message-id');
      expect(mockTransportFn().sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'test@example.com',
          subject: 'Test Subject',
          html: '<p>Test Body</p>'
        })
      );
    });

    it('should render template variables in subject', async () => {
      const mockTransportFn = createMockTransport();
      const sender = new EmailSender({
        createTransport: mockTransportFn,
        logger: mockLogger
      });

      await sender.send({
        smtpConfig: mockSmtpConfig,
        userId: 'user-123',
        to: 'test@example.com',
        subject: 'Rechnung {{invoice_number}}',
        body: '<p>Test</p>',
        invoice: mockInvoice,
        settings: mockSettings
      });

      expect(mockTransportFn().sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Rechnung RE-2026-001'
        })
      );
    });

    it('should include CC recipients', async () => {
      const mockTransportFn = createMockTransport();
      const sender = new EmailSender({
        createTransport: mockTransportFn,
        logger: mockLogger
      });

      await sender.send({
        smtpConfig: mockSmtpConfig,
        userId: 'user-123',
        to: 'test@example.com',
        cc: ['cc1@example.com', 'cc2@example.com'],
        subject: 'Test',
        body: '<p>Test</p>',
        invoice: mockInvoice,
        settings: mockSettings
      });

      expect(mockTransportFn().sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          cc: 'cc1@example.com, cc2@example.com'
        })
      );
    });

    it('should attach PDF when provided', async () => {
      const mockTransportFn = createMockTransport();
      const sender = new EmailSender({
        createTransport: mockTransportFn,
        logger: mockLogger
      });

      const pdfBuffer = Buffer.from('fake pdf content');

      await sender.send({
        smtpConfig: mockSmtpConfig,
        userId: 'user-123',
        to: 'test@example.com',
        subject: 'Test',
        body: '<p>Test</p>',
        invoice: mockInvoice,
        settings: mockSettings,
        attachPdf: true,
        pdfBuffer
      });

      expect(mockTransportFn().sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          attachments: expect.arrayContaining([
            expect.objectContaining({
              filename: 'Rechnung_RE-2026-001.pdf',
              contentType: 'application/pdf'
            })
          ])
        })
      );
    });

    it('should log successful send', async () => {
      const mockTransportFn = createMockTransport();
      const sender = new EmailSender({
        createTransport: mockTransportFn,
        logger: mockLogger
      });

      await sender.send({
        smtpConfig: mockSmtpConfig,
        userId: 'user-123',
        invoiceId: mockInvoice.id,
        to: 'test@example.com',
        subject: 'Test',
        body: '<p>Test</p>',
        invoice: mockInvoice,
        settings: mockSettings
      });

      expect(mockLogger.createPendingLog).toHaveBeenCalled();
      expect(mockLogger.markAsSent).toHaveBeenCalledWith('log-123', 'test-message-id');
    });

    it('should log failed send with error', async () => {
      const mockTransport = {
        sendMail: jest.fn().mockRejectedValue(new Error('SMTP Error')),
        close: jest.fn()
      };
      const sender = new EmailSender({
        createTransport: () => mockTransport,
        logger: mockLogger
      });

      const result = await sender.send({
        smtpConfig: mockSmtpConfig,
        userId: 'user-123',
        to: 'test@example.com',
        subject: 'Test',
        body: '<p>Test</p>',
        invoice: mockInvoice,
        settings: mockSettings
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe('SMTP Error');
      expect(mockLogger.markAsFailed).toHaveBeenCalledWith('log-123', 'SMTP Error');
    });

    it('should use from_name in From header when provided', async () => {
      const mockTransportFn = createMockTransport();
      const sender = new EmailSender({
        createTransport: mockTransportFn,
        logger: mockLogger
      });

      await sender.send({
        smtpConfig: mockSmtpConfig,
        userId: 'user-123',
        to: 'test@example.com',
        subject: 'Test',
        body: '<p>Test</p>',
        invoice: mockInvoice,
        settings: mockSettings
      });

      expect(mockTransportFn().sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          from: '"Test Sender" <sender@example.com>'
        })
      );
    });

    it('should include default_cc from config', async () => {
      const mockTransportFn = createMockTransport();
      const sender = new EmailSender({
        createTransport: mockTransportFn,
        logger: mockLogger
      });

      await sender.send({
        smtpConfig: { ...mockSmtpConfig, default_cc: 'archive@example.com' },
        userId: 'user-123',
        to: 'test@example.com',
        subject: 'Test',
        body: '<p>Test</p>',
        invoice: mockInvoice,
        settings: mockSettings
      });

      expect(mockTransportFn().sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          cc: 'archive@example.com'
        })
      );
    });

    it('should include default_bcc from config', async () => {
      const mockTransportFn = createMockTransport();
      const sender = new EmailSender({
        createTransport: mockTransportFn,
        logger: mockLogger
      });

      await sender.send({
        smtpConfig: { ...mockSmtpConfig, default_bcc: 'hidden@example.com' },
        userId: 'user-123',
        to: 'test@example.com',
        subject: 'Test',
        body: '<p>Test</p>',
        invoice: mockInvoice,
        settings: mockSettings
      });

      expect(mockTransportFn().sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          bcc: 'hidden@example.com'
        })
      );
    });
  });

  describe('preview', () => {
    it('should render preview with template variables', () => {
      const sender = new EmailSender({ logger: mockLogger });

      const result = sender.preview({
        invoice: mockInvoice,
        settings: mockSettings,
        subject: 'Rechnung {{invoice_number}}',
        body: '<p>Betrag: {{formatCurrency total_amount}}</p>'
      });

      expect(result.subject).toBe('Rechnung RE-2026-001');
      expect(result.body).toContain('1.190,00');
    });

    it('should generate plain text preview', () => {
      const sender = new EmailSender({ logger: mockLogger });

      const result = sender.preview({
        invoice: mockInvoice,
        settings: mockSettings,
        subject: 'Test',
        body: '<p>Hello <strong>World</strong></p>'
      });

      expect(result.plainText).toBe('Hello World');
    });
  });

  describe('stripHtml', () => {
    it('should remove HTML tags', () => {
      const sender = new EmailSender({ logger: mockLogger });

      expect(sender.stripHtml('<p>Hello</p>')).toBe('Hello');
      expect(sender.stripHtml('<div><span>Test</span></div>')).toBe('Test');
    });

    it('should handle null/undefined', () => {
      const sender = new EmailSender({ logger: mockLogger });

      expect(sender.stripHtml(null)).toBe('');
      expect(sender.stripHtml(undefined)).toBe('');
    });
  });
});
