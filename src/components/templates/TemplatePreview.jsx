import { useState, useEffect } from 'react';
import { templateService, DEFAULT_STYLE_SETTINGS } from '../../services/templateService';
import LoadingSpinner from '../shared/LoadingSpinner';

const TemplatePreview = ({ invoice, settings, styleSettings, logoPath }) => {
  const [html, setHtml] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    generatePreview();
  }, [invoice, settings, styleSettings, logoPath]);

  const generatePreview = async () => {
    setLoading(true);

    // Logo-URL hinzufügen falls vorhanden
    const settingsWithLogo = {
      ...settings,
      logo_url: logoPath ? templateService.getLogoUrl(logoPath) : null
    };

    const mergedStyles = { ...DEFAULT_STYLE_SETTINGS, ...styleSettings };

    // Immer lokale Vorschau nutzen (schneller, kein Backend nötig)
    // Backend wird nur für finale PDF-Generierung verwendet
    generateFallbackPreview(settingsWithLogo, mergedStyles);
    setLoading(false);
  };

  const generateFallbackPreview = (settingsWithLogo, mergedStyles) => {
    // Einfache lokale Vorschau
    const fallbackHtml = generateLocalPreview(invoice, settingsWithLogo, mergedStyles);
    setHtml(fallbackHtml);
  };

  const generateLocalPreview = (invoice, settings, styles) => {
    const formatCurrency = (amount) => {
      return new Intl.NumberFormat('de-DE', {
        style: 'currency',
        currency: 'EUR'
      }).format(amount || 0);
    };

    const formatDate = (dateString) => {
      if (!dateString) return '';
      return new Date(dateString).toLocaleDateString('de-DE');
    };

    const formatNumber = (num) => {
      return (num || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const customer = invoice.customer || {};
    const items = invoice.items || [];

    // Footer-Daten vorbereiten
    const addressLines = [settings.name, settings.address, `${settings.postal_code || ''} ${settings.city || ''}`.trim()].filter(Boolean);
    const contactLines = [
      settings.phone ? `Tel: ${settings.phone}` : '',
      settings.email ? `E-Mail: ${settings.email}` : '',
      settings.website ? `Web: ${settings.website}` : ''
    ].filter(Boolean);
    const bankLines = [
      settings.bank_name,
      settings.iban ? `IBAN: ${settings.iban}` : '',
      settings.bic ? `BIC: ${settings.bic}` : ''
    ].filter(Boolean);

    return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html { height: 100%; }
    body {
      font-family: ${styles.fontFamily};
      font-size: 10px;
      color: ${styles.textColor};
      line-height: 1.4;
      background: white;
      height: 100%;
      position: relative;
    }
    .page {
      position: relative;
      height: 100%;
      display: flex;
      flex-direction: column;
    }
    .content {
      flex: 1;
      padding: 50px;
      overflow: hidden;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 30px;
      padding-bottom: 15px;
      border-bottom: 2px solid ${styles.primaryColor};
    }
    .sender-name { font-size: 13px; font-weight: bold; margin-bottom: 4px; }
    .sender-address { font-size: 9px; color: ${styles.secondaryColor}; line-height: 1.5; }
    .invoice-title { font-size: 22px; font-weight: bold; color: ${styles.secondaryColor}; margin-bottom: 12px; letter-spacing: 2px; }
    .invoice-details { font-size: 9px; text-align: right; }
    .invoice-details div { margin-bottom: 2px; }
    .invoice-details strong { margin-right: 8px; }
    .logo-container { margin-bottom: 8px; text-align: ${styles.logoPosition || 'left'}; }
    .logo { max-width: ${styles.logoMaxWidth || '150px'}; max-height: 60px; object-fit: contain; }
    .customer-section { margin-bottom: 25px; }
    .customer-label { font-size: 9px; color: ${styles.secondaryColor}; margin-bottom: 4px; }
    .customer-address { font-weight: bold; font-size: 11px; line-height: 1.5; }
    .greeting { margin-bottom: 15px; font-size: 10px; }
    .greeting p { margin-bottom: 8px; }
    .items-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 9px; }
    .items-table th { background: #f3f4f6; padding: 8px 6px; text-align: left; font-weight: bold; border-top: 1px solid #333; border-bottom: 1px solid #333; }
    .items-table th.right { text-align: right; }
    .items-table td { padding: 8px 6px; border-bottom: 1px solid #eee; }
    .items-table td.right { text-align: right; }
    .items-table tr:last-child td { border-bottom: 1px solid #333; }
    .totals-section { display: flex; justify-content: flex-end; margin-bottom: 20px; }
    .totals-table { width: 180px; font-size: 9px; }
    .totals-row { display: flex; justify-content: space-between; padding: 4px 0; }
    .small-business-note { font-size: 8px; color: ${styles.secondaryColor}; margin: 8px 0; }
    .totals-divider { border-top: 2px solid #333; margin: 8px 0; }
    .total-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 11px; }
    .terms-section { margin: 20px 0 15px 0; font-size: 9px; }
    .section-title { font-weight: bold; margin-bottom: 4px; }
    .section-content { color: ${styles.secondaryColor}; }
    .closing { margin-top: 20px; font-size: 10px; }
    .closing p { margin-bottom: 4px; }
    .closing .signature { font-weight: bold; margin-top: 12px; }
    .invoice-hash { margin-top: 20px; font-size: 7px; color: #999; }
    .footer {
      padding: 12px 50px;
      border-top: 1px solid #ddd;
      font-size: 7px;
      color: ${styles.secondaryColor};
      display: flex;
      gap: 30px;
      background: #fafafa;
      flex-shrink: 0;
    }
    .footer-column { flex: 1; }
    .footer-title { font-weight: bold; color: #333; margin-bottom: 3px; font-size: 7px; }
    .footer-line { line-height: 1.4; }
    .page-number { text-align: right; color: #999; margin-top: 6px; }
  </style>
</head>
<body>
  <div class="page">
  <div class="content">
    ${settings.logo_url ? `<div class="logo-container"><img src="${settings.logo_url}" alt="Logo" class="logo"></div>` : ''}

    <div class="header">
      <div>
        <div class="sender-name">${settings.name || 'Ihr Unternehmen'}</div>
        <div class="sender-address">
          ${settings.address || ''}<br>
          ${settings.postal_code || ''} ${settings.city || ''}
        </div>
      </div>
      <div>
        <div class="invoice-title">RECHNUNG</div>
        <div class="invoice-details">
          <div><strong>Rechnungs-Nr.:</strong>${invoice.invoice_number}</div>
          <div><strong>Datum:</strong>${formatDate(invoice.invoice_date)}</div>
          <div><strong>Fällig am:</strong>${formatDate(invoice.due_date)}</div>
        </div>
      </div>
    </div>

    <div class="customer-section">
      <div class="customer-label">Rechnung an:</div>
      <div class="customer-address">
        ${customer.name || 'Kunde'}<br>
        ${customer.company ? customer.company + '<br>' : ''}
        ${customer.address ? customer.address + '<br>' : ''}
        ${customer.postal_code || ''} ${customer.city || ''}
      </div>
    </div>

    <div class="greeting">
      <p>Sehr geehrte Damen und Herren,</p>
      <p>für die erbrachten Leistungen stellen wir Ihnen folgende Positionen in Rechnung:</p>
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th>Beschreibung</th>
          <th class="right">Menge</th>
          <th class="right">Einzelpreis</th>
          <th class="right">Gesamt</th>
        </tr>
      </thead>
      <tbody>
        ${items.map((item) => `
          <tr>
            <td>${item.description || ''}</td>
            <td class="right">${formatNumber(item.quantity)}</td>
            <td class="right">${formatCurrency(item.unit_price)}</td>
            <td class="right">${formatCurrency(item.total)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="totals-section">
      <div class="totals-table">
        <div class="totals-row">
          <span>Zwischensumme:</span>
          <span>${formatCurrency(invoice.subtotal)}</span>
        </div>
        ${invoice.tax_rate > 0 ? `
          <div class="totals-row">
            <span>zzgl. MwSt. (${invoice.tax_rate}%):</span>
            <span>${formatCurrency(invoice.tax_amount)}</span>
          </div>
        ` : `
          <div class="small-business-note">Gemäß §19 UStG wird keine Umsatzsteuer berechnet.</div>
        `}
        <div class="totals-divider"></div>
        <div class="total-row">
          <span>Gesamtbetrag:</span>
          <span>${formatCurrency(invoice.total_amount)}</span>
        </div>
      </div>
    </div>

    ${invoice.terms ? `
      <div class="terms-section">
        <div class="section-title">Zahlungsbedingungen:</div>
        <div class="section-content">${invoice.terms}</div>
      </div>
    ` : ''}

    <div class="closing">
      <p>Vielen Dank für Ihr Vertrauen!</p>
      <p>Mit freundlichen Grüßen</p>
      <p class="signature">${settings.name || 'Ihr Unternehmen'}</p>
    </div>
  </div>

  ${styles.showBankDetails !== false ? `
  <div class="footer">
    <div class="footer-column">
      <div class="footer-title">KONTAKT</div>
      ${addressLines.map(line => `<div class="footer-line">${line}</div>`).join('')}
    </div>
    ${contactLines.length > 0 ? `
    <div class="footer-column">
      ${contactLines.map(line => `<div class="footer-line">${line}</div>`).join('')}
    </div>
    ` : ''}
    ${bankLines.length > 0 ? `
    <div class="footer-column">
      <div class="footer-title">BANKVERBINDUNG</div>
      ${bankLines.map(line => `<div class="footer-line">${line}</div>`).join('')}
      ${styles.showPageNumbers !== false ? '<div class="page-number">Seite 1 von 1</div>' : ''}
    </div>
    ` : ''}
  </div>
  ` : ''}
  </div>
</body>
</html>`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96 bg-white rounded-lg shadow">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="flex justify-center overflow-auto" style={{ maxHeight: 'calc(100vh - 150px)' }}>
      <div className="flex flex-col">
        {/* A4 Format: 210mm x 297mm im Verhältnis */}
        <div
          className="bg-white rounded shadow-lg"
          style={{
            width: '595px',  /* A4 bei 72dpi */
            height: '842px', /* A4 bei 72dpi */
            flexShrink: 0
          }}
        >
          <iframe
            srcDoc={html}
            title="Template Preview"
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
};

export default TemplatePreview;
