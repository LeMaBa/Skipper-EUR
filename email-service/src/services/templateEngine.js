const Handlebars = require('handlebars');
const fs = require('fs');
const path = require('path');

// Register Handlebars helpers
Handlebars.registerHelper('formatCurrency', function (amount) {
  if (amount === null || amount === undefined) return '0,00 €';
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount);
});

Handlebars.registerHelper('formatDate', function (dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
});

Handlebars.registerHelper('ifEquals', function (a, b, options) {
  return a === b ? options.fn(this) : options.inverse(this);
});

/**
 * Template Engine for email rendering
 */
class TemplateEngine {
  constructor(options = {}) {
    this.templatesDir = options.templatesDir || path.join(__dirname, '../templates');
    this.cache = new Map();
  }

  /**
   * Load and compile a template
   * @param {string} templateName - Template file name (without extension)
   * @returns {Function} - Compiled Handlebars template
   */
  loadTemplate(templateName) {
    if (this.cache.has(templateName)) {
      return this.cache.get(templateName);
    }

    // SEC-02: Path traversal protection
    if (!templateName || !/^[a-zA-Z0-9_-]+$/.test(templateName)) {
      throw new Error(`Invalid template name: ${templateName}`);
    }

    const templatePath = path.resolve(this.templatesDir, `${templateName}.html`);
    const resolvedDir = path.resolve(this.templatesDir);

    if (!templatePath.startsWith(resolvedDir)) {
      throw new Error(`Invalid template path: ${templateName}`);
    }

    if (!fs.existsSync(templatePath)) {
      throw new Error(`Template not found: ${templateName}`);
    }

    const templateSource = fs.readFileSync(templatePath, 'utf8');
    const compiled = Handlebars.compile(templateSource);

    this.cache.set(templateName, compiled);
    return compiled;
  }

  /**
   * Render a template with data
   * @param {string} templateName - Template name
   * @param {object} data - Data to render
   * @returns {string} - Rendered HTML
   */
  render(templateName, data) {
    const template = this.loadTemplate(templateName);
    return template(data);
  }

  /**
   * Render a string template (for subject lines, etc.)
   * @param {string} templateString - Template string with {{placeholders}}
   * @param {object} data - Data to render
   * @returns {string} - Rendered string
   */
  renderString(templateString, data) {
    if (!templateString) return '';
    const template = Handlebars.compile(templateString);
    return template(data);
  }

  /**
   * Prepare template data from invoice and settings
   * @param {object} invoice - Invoice data
   * @param {object} settings - User settings
   * @returns {object} - Template-ready data
   */
  prepareData(invoice, settings) {
    return {
      // Invoice data
      invoice_number: invoice.invoice_number || '',
      invoice_date: invoice.invoice_date,
      due_date: invoice.due_date,
      total_amount: invoice.total_amount || 0,
      subtotal: invoice.subtotal || 0,
      tax_amount: invoice.tax_amount || 0,
      tax_rate: invoice.tax_rate || 0,
      terms: invoice.terms || '',
      items: invoice.items || [],

      // Customer data
      customer_name: invoice.customer?.name || '',
      customer_company: invoice.customer?.company || '',
      customer_email: invoice.customer?.email || '',

      // Sender/Company data
      company_name: settings.name || '',
      company_email: settings.email || '',
      company_phone: settings.phone || '',
      company_address: settings.address || '',
      company_city: settings.city || '',
      company_postal_code: settings.postal_code || '',

      // Bank details
      bank_name: settings.bank_name || '',
      iban: settings.iban || '',
      bic: settings.bic || '',

      // Raw objects for complex templates
      invoice,
      settings,
    };
  }

  /**
   * Prepare template data for dunning emails
   * @param {object} invoice - Invoice data
   * @param {object} settings - User settings
   * @param {object} dunningData - Dunning-specific data
   * @returns {object} - Template-ready data with dunning fields
   */
  prepareDunningData(invoice, settings, dunningData) {
    const baseData = this.prepareData(invoice, settings);

    const dueDate = new Date(invoice.due_date);
    const today = new Date();
    const daysOverdue = Math.max(0, Math.floor((today - dueDate) / (1000 * 60 * 60 * 24)));

    const previousFees = parseFloat(dunningData.previous_fees || 0);
    const currentFee = parseFloat(dunningData.fee_amount || 0);
    const totalFees = previousFees + currentFee;
    const totalAmount = parseFloat(invoice.total_amount || 0);
    const totalWithFees = totalAmount + totalFees;

    return {
      ...baseData,
      dunning_level: dunningData.level,
      dunning_label: dunningData.label || '',
      days_overdue: daysOverdue,
      dunning_fee: currentFee,
      previous_fees: previousFees,
      total_fees: totalFees,
      total_with_fees: totalWithFees,
      has_fees: totalFees > 0,
      new_deadline: dunningData.new_deadline,
    };
  }

  /**
   * Clear template cache
   */
  clearCache() {
    this.cache.clear();
  }
}

// Export singleton instance and class
const defaultEngine = new TemplateEngine();

module.exports = {
  TemplateEngine,
  templateEngine: defaultEngine,
};
