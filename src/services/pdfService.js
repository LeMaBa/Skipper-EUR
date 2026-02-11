/**
 * PDF Service - Client für den Backend PDF-Service
 */

import { authJsonFetch } from './authFetch';
import { config } from '../lib/config';

const PDF_SERVICE_URL = config.PDF_SERVICE_URL;

// Cache für Health-Status (vermeidet wiederholte Timeouts)
let healthCache = { available: null, checkedAt: 0 };
const HEALTH_CACHE_TTL = 30000; // 30 Sekunden

export const pdfService = {
  /**
   * Health Check des PDF-Service (mit Cache)
   */
  async checkHealth(forceCheck = false) {
    const now = Date.now();

    // Cache nutzen wenn noch gültig
    if (
      !forceCheck &&
      healthCache.available !== null &&
      now - healthCache.checkedAt < HEALTH_CACHE_TTL
    ) {
      return healthCache.available;
    }

    try {
      const response = await fetch(`${PDF_SERVICE_URL}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(2000), // Kurzer Timeout
      });
      healthCache = { available: response.ok, checkedAt: now };
      return response.ok;
    } catch {
      healthCache = { available: false, checkedAt: now };
      return false;
    }
  },

  /**
   * Prüft ob Backend verfügbar ist (schnell, mit Cache)
   */
  async isAvailable() {
    return await this.checkHealth();
  },

  /**
   * PDF generieren und als Blob zurückgeben
   */
  async generatePdf(
    invoice,
    settings,
    template = null,
    styleSettings = null,
    eInvoiceFormat = null,
    documentType = null
  ) {
    // Schneller Check ob Service verfügbar
    const available = await this.isAvailable();
    if (!available) {
      throw new Error('PDF service not available');
    }

    const body = {
      invoice,
      settings,
      template,
      styleSettings,
    };
    if (eInvoiceFormat) {
      body.eInvoiceFormat = eInvoiceFormat;
    }
    if (documentType) {
      body.documentType = documentType;
    }

    const response = await authJsonFetch(`${PDF_SERVICE_URL}/api/pdf/generate`, body, {
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'PDF generation failed' }));
      throw new Error(error.error || 'PDF generation failed');
    }

    return await response.blob();
  },

  /**
   * HTML-Vorschau generieren
   */
  async generatePreview(
    invoice,
    settings,
    template = null,
    styleSettings = null,
    documentType = null
  ) {
    // Schneller Check ob Service verfügbar
    const available = await this.isAvailable();
    if (!available) {
      throw new Error('PDF service not available');
    }

    const body = {
      invoice,
      settings,
      template,
      styleSettings,
    };
    if (documentType) {
      body.documentType = documentType;
    }

    const response = await authJsonFetch(`${PDF_SERVICE_URL}/api/pdf/preview`, body, {
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Preview generation failed' }));
      throw new Error(error.error || 'Preview generation failed');
    }

    return await response.text();
  },

  /**
   * PDF generieren und herunterladen
   */
  async downloadPdf(
    invoice,
    settings,
    template = null,
    styleSettings = null,
    eInvoiceFormat = null,
    documentType = null
  ) {
    const blob = await this.generatePdf(
      invoice,
      settings,
      template,
      styleSettings,
      eInvoiceFormat,
      documentType
    );

    const isQuote = documentType === 'quote';
    const prefix = isQuote ? 'Angebot' : 'Rechnung';
    const docNumber = isQuote
      ? invoice.quote_number || 'unknown'
      : invoice.invoice_number || 'unknown';
    const filename = `${prefix}_${docNumber.replace(/\//g, '-')}.pdf`;
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  },

  /**
   * PDF generieren und in neuem Tab öffnen
   */
  async openPdf(
    invoice,
    settings,
    template = null,
    styleSettings = null,
    eInvoiceFormat = null,
    documentType = null
  ) {
    const blob = await this.generatePdf(
      invoice,
      settings,
      template,
      styleSettings,
      eInvoiceFormat,
      documentType
    );

    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');

    // URL nach kurzer Zeit freigeben
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },

  /**
   * PDF generieren und direkt in Supabase archivieren (Server-seitig)
   */
  async archivePdf(
    invoice,
    settings,
    userId,
    template = null,
    styleSettings = null,
    eInvoiceFormat = null
  ) {
    // Schneller Check ob Service verfügbar
    const available = await this.isAvailable();
    if (!available) {
      throw new Error('PDF service not available');
    }

    const body = {
      invoice,
      settings,
      template,
      styleSettings,
    };
    if (eInvoiceFormat) {
      body.eInvoiceFormat = eInvoiceFormat;
    }

    const response = await authJsonFetch(`${PDF_SERVICE_URL}/api/pdf/archive`, body, {
      signal: AbortSignal.timeout(60000), // Längerer Timeout für Upload
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'PDF archiving failed' }));
      throw new Error(error.error || 'PDF archiving failed');
    }

    const result = await response.json();
    return result.pdfPath;
  },
};
