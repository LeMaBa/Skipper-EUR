const { TemplateEngine } = require('../src/services/templateEngine');
const path = require('path');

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
  phone: '+49 40 123456',
  address: 'Hauptstraße 1',
  postal_code: '20095',
  city: 'Hamburg',
  bank_name: 'Sparkasse Hamburg',
  iban: 'DE89 3704 0044 0532 0130 00',
  bic: 'COBADEFFXXX'
};

describe('TemplateEngine', () => {
  let engine;

  beforeEach(() => {
    engine = new TemplateEngine({
      templatesDir: path.join(__dirname, '../src/templates')
    });
  });

  describe('renderString', () => {
    it('should replace {{invoice_number}}', () => {
      const data = engine.prepareData(mockInvoice, mockSettings);
      const result = engine.renderString('Rechnung {{invoice_number}}', data);
      expect(result).toBe('Rechnung RE-2026-001');
    });

    it('should format {{total_amount}} as currency', () => {
      const data = engine.prepareData(mockInvoice, mockSettings);
      const result = engine.renderString('Betrag: {{formatCurrency total_amount}}', data);
      expect(result).toContain('1.190,00');
      expect(result).toContain('€');
    });

    it('should format date correctly', () => {
      const data = engine.prepareData(mockInvoice, mockSettings);
      const result = engine.renderString('Datum: {{formatDate invoice_date}}', data);
      expect(result).toBe('Datum: 15.01.2026');
    });

    it('should handle missing customer gracefully', () => {
      const invoiceWithoutCustomer = { ...mockInvoice, customer: null };
      const data = engine.prepareData(invoiceWithoutCustomer, mockSettings);
      const result = engine.renderString('Kunde: {{customer_name}}', data);
      expect(result).toBe('Kunde: ');
    });

    it('should handle null amount', () => {
      const invoiceWithNull = { ...mockInvoice, total_amount: null };
      const data = engine.prepareData(invoiceWithNull, mockSettings);
      const result = engine.renderString('{{formatCurrency total_amount}}', data);
      expect(result).toContain('0,00');
    });

    it('should handle empty string', () => {
      const result = engine.renderString('', {});
      expect(result).toBe('');
    });

    it('should handle null input', () => {
      const result = engine.renderString(null, {});
      expect(result).toBe('');
    });
  });

  describe('prepareData', () => {
    it('should include all invoice fields', () => {
      const data = engine.prepareData(mockInvoice, mockSettings);

      expect(data.invoice_number).toBe('RE-2026-001');
      expect(data.total_amount).toBe(1190);
      expect(data.tax_rate).toBe(19);
      expect(data.customer_name).toBe('Max Mustermann');
      expect(data.customer_company).toBe('Musterfirma GmbH');
    });

    it('should include all settings fields', () => {
      const data = engine.prepareData(mockInvoice, mockSettings);

      expect(data.company_name).toBe('Meine Firma GmbH');
      expect(data.company_email).toBe('info@meinefirma.de');
      expect(data.iban).toBe('DE89 3704 0044 0532 0130 00');
    });

    it('should handle missing customer', () => {
      const invoiceWithoutCustomer = { ...mockInvoice, customer: undefined };
      const data = engine.prepareData(invoiceWithoutCustomer, mockSettings);

      expect(data.customer_name).toBe('');
      expect(data.customer_company).toBe('');
    });

    it('should include raw objects', () => {
      const data = engine.prepareData(mockInvoice, mockSettings);

      expect(data.invoice).toBe(mockInvoice);
      expect(data.settings).toBe(mockSettings);
    });
  });

  describe('loadTemplate', () => {
    it('should load default template', () => {
      const template = engine.loadTemplate('default');
      expect(typeof template).toBe('function');
    });

    it('should throw error for non-existent template', () => {
      expect(() => {
        engine.loadTemplate('non-existent-template');
      }).toThrow('Template not found');
    });

    it('should cache templates', () => {
      const template1 = engine.loadTemplate('default');
      const template2 = engine.loadTemplate('default');
      expect(template1).toBe(template2);
    });
  });

  describe('render', () => {
    it('should render default template with invoice data', () => {
      const data = engine.prepareData(mockInvoice, mockSettings);
      const result = engine.render('default', data);

      expect(result).toContain('RE-2026-001');
      expect(result).toContain('Meine Firma GmbH');
      expect(result).toContain('1.190,00');
    });

    it('should include customer info in template', () => {
      const data = engine.prepareData(mockInvoice, mockSettings);
      const result = engine.render('default', data);

      expect(result).toContain('Musterfirma GmbH');
    });

    it('should include payment info when IBAN provided', () => {
      const data = engine.prepareData(mockInvoice, mockSettings);
      const result = engine.render('default', data);

      expect(result).toContain('DE89 3704 0044 0532 0130 00');
      expect(result).toContain('Sparkasse Hamburg');
    });
  });

  describe('clearCache', () => {
    it('should clear template cache', () => {
      engine.loadTemplate('default');
      expect(engine.cache.size).toBe(1);

      engine.clearCache();
      expect(engine.cache.size).toBe(0);
    });
  });

  describe('Handlebars helpers', () => {
    it('ifEquals helper should work correctly', () => {
      const data = engine.prepareData(mockInvoice, mockSettings);
      const result = engine.renderString(
        '{{#ifEquals tax_rate 19}}Standard-MwSt{{else}}Andere{{/ifEquals}}',
        data
      );
      expect(result).toBe('Standard-MwSt');
    });

    it('should format negative amounts', () => {
      const data = { amount: -500 };
      const result = engine.renderString('{{formatCurrency amount}}', data);
      expect(result).toContain('-500,00');
    });
  });
});
