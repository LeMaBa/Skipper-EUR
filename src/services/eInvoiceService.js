/**
 * E-Rechnung Service - Validierung und XRechnung-Download
 */

import { config } from '../lib/config';

const PDF_SERVICE_URL = config.PDF_SERVICE_URL;

export const eInvoiceService = {
  /**
   * Pflichtfelder fuer E-Rechnung validieren
   * Gibt Array mit Fehlermeldungen zurueck (leer = alles OK)
   */
  validateForEInvoice(invoice, settings) {
    const errors = [];

    // Verkaeufer-Daten pruefen
    if (!settings.name?.trim()) {
      errors.push('Firmenname fehlt in den Einstellungen');
    }
    if (!settings.address?.trim()) {
      errors.push('Adresse fehlt in den Einstellungen');
    }
    if (!settings.postal_code?.trim()) {
      errors.push('PLZ fehlt in den Einstellungen');
    }
    if (!settings.city?.trim()) {
      errors.push('Stadt fehlt in den Einstellungen');
    }
    if (!settings.ust_id?.trim() && !settings.tax_number?.trim()) {
      errors.push('USt-IdNr. oder Steuernummer fehlt in den Einstellungen');
    }
    if (!settings.iban?.trim()) {
      errors.push('IBAN fehlt in den Einstellungen');
    }

    // Kaeufer-Daten pruefen
    const customer = invoice.customer || {};
    if (!customer.name?.trim() && !customer.company?.trim()) {
      errors.push('Kundenname oder Firma fehlt');
    }
    if (!customer.address?.trim()) {
      errors.push('Kundenadresse fehlt');
    }
    if (!customer.postal_code?.trim()) {
      errors.push('Kunden-PLZ fehlt');
    }
    if (!customer.city?.trim()) {
      errors.push('Kundenstadt fehlt');
    }

    // Positionen pruefen
    const items = invoice.items || [];
    if (items.length === 0) {
      errors.push('Rechnung hat keine Positionen');
    } else {
      items.forEach((item, i) => {
        if (!item.description?.trim()) {
          errors.push(`Position ${i + 1}: Beschreibung fehlt`);
        }
        if (!item.quantity || parseFloat(item.quantity) <= 0) {
          errors.push(`Position ${i + 1}: Menge muss groesser als 0 sein`);
        }
        if (
          item.unit_price === undefined ||
          item.unit_price === null ||
          parseFloat(item.unit_price) < 0
        ) {
          errors.push(`Position ${i + 1}: Einzelpreis ungueltig`);
        }
      });
    }

    return errors;
  },

  /**
   * XRechnung XML herunterladen (reines XML fuer B2G)
   */
  async downloadXRechnung(invoice, settings) {
    const response = await fetch(`${PDF_SERVICE_URL}/api/pdf/xrechnung`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ invoice, settings }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'XRechnung generation failed' }));
      throw new Error(error.error || 'XRechnung generation failed');
    }

    const blob = await response.blob();
    const filename = `${(invoice.invoice_number || 'unknown').replace(/\//g, '-')}_xrechnung.xml`;
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  },
};
