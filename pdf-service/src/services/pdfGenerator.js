const puppeteer = require('puppeteer');
const Handlebars = require('handlebars');
const fs = require('fs');
const path = require('path');

// Default Template laden
const defaultTemplate = fs.readFileSync(
  path.join(__dirname, '../templates/default.html'),
  'utf-8'
);

// Handlebars Helpers registrieren
Handlebars.registerHelper('formatDate', (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
});

Handlebars.registerHelper('formatCurrency', (amount) => {
  if (amount === null || amount === undefined) return '0,00 €';
  const num = parseFloat(amount);
  return num.toLocaleString('de-DE', {
    style: 'currency',
    currency: 'EUR'
  });
});

Handlebars.registerHelper('formatNumber', (num) => {
  if (num === null || num === undefined) return '0,00';
  return parseFloat(num).toLocaleString('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
});

Handlebars.registerHelper('ifEquals', function(arg1, arg2, options) {
  return (arg1 == arg2) ? options.fn(this) : options.inverse(this);
});

Handlebars.registerHelper('ifNotEquals', function(arg1, arg2, options) {
  return (arg1 != arg2) ? options.fn(this) : options.inverse(this);
});

Handlebars.registerHelper('gt', function(a, b) {
  return a > b;
});

// Default Style Settings
const defaultStyleSettings = {
  primaryColor: '#3B82F6',
  secondaryColor: '#6B7280',
  textColor: '#1F2937',
  logoPosition: 'left',
  logoMaxWidth: '150px',
  logoMaxHeight: '80px',
  fontFamily: 'Helvetica, Arial, sans-serif',
  fontSize: '10px',
  headerLayout: 'modern',
  footerLayout: 'columns',
  showBankDetails: true,
  showPageNumbers: true,
  alternateRowBackground: false
};

// Browser-Instanz (wird lazy initialisiert)
let browserInstance = null;

async function getBrowser() {
  if (!browserInstance) {
    browserInstance = await puppeteer.launch({
      headless: 'new',
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    });
  }
  return browserInstance;
}

// Cleanup bei Prozessende
process.on('SIGTERM', async () => {
  if (browserInstance) {
    await browserInstance.close();
  }
  process.exit(0);
});

/**
 * HTML aus Template und Daten generieren
 */
async function generateHtml(invoice, settings = {}, customTemplate = null, styleSettings = {}) {
  // Template wählen
  const templateSource = customTemplate || defaultTemplate;
  const template = Handlebars.compile(templateSource);

  // Style Settings mergen
  const styles = { ...defaultStyleSettings, ...styleSettings };

  // Daten aufbereiten
  const customer = invoice.customer || {};
  const items = Array.isArray(invoice.items) ? invoice.items : [];

  // Adresszeilen für Footer vorbereiten
  const addressLines = [];
  if (settings.name) addressLines.push(settings.name);
  if (settings.address) addressLines.push(settings.address);
  if (settings.postal_code || settings.city) {
    addressLines.push(`${settings.postal_code || ''} ${settings.city || ''}`.trim());
  }

  // Kontaktzeilen vorbereiten
  const contactLines = [];
  if (settings.phone) contactLines.push(`Tel: ${settings.phone}`);
  if (settings.email) contactLines.push(`E-Mail: ${settings.email}`);
  if (settings.website) contactLines.push(`Web: ${settings.website}`);

  // Bankzeilen vorbereiten
  const bankLines = [];
  if (settings.bank_name) bankLines.push(settings.bank_name);
  if (settings.iban) bankLines.push(`IBAN: ${settings.iban}`);
  if (settings.bic) bankLines.push(`BIC: ${settings.bic}`);

  // Template-Daten zusammenstellen
  const data = {
    // Invoice
    invoice: {
      ...invoice,
      items: items.map((item, index) => ({
        ...item,
        index: index + 1,
        isEven: index % 2 === 0
      }))
    },

    // Customer
    customer,

    // Settings
    settings,

    // Style Settings
    styles,

    // Prepared Data
    addressLines: addressLines.join('\n'),
    contactLines: contactLines.join('\n'),
    bankLines: bankLines.join('\n'),

    // Flags
    hasCustomer: !!customer.name,
    hasItems: items.length > 0,
    hasGreeting: !!invoice.greeting,
    hasTerms: !!invoice.terms,
    hasNotes: !!invoice.notes,
    hasInvoiceHash: !!invoice.invoice_hash && invoice.invoice_hash.length > 0,
    hasBankDetails: bankLines.length > 0 && styles.showBankDetails,
    hasContactDetails: contactLines.length > 0,
    isSmallBusiness: invoice.tax_rate === 0,
    hasTax: invoice.tax_rate > 0,

    // Logo URL (wenn vorhanden)
    logoUrl: settings.logo_url || null
  };

  return template(data);
}

/**
 * PDF aus HTML generieren
 */
async function generatePdf(invoice, settings = {}, customTemplate = null, styleSettings = {}) {
  const html = await generateHtml(invoice, settings, customTemplate, styleSettings);
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setContent(html, {
      waitUntil: 'networkidle0',
      timeout: 30000
    });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '15mm',
        right: '15mm',
        bottom: '25mm',
        left: '15mm'
      },
      displayHeaderFooter: false
    });

    return pdfBuffer;

  } finally {
    await page.close();
  }
}

module.exports = {
  generatePdf,
  generateHtml
};
