/**
 * Email Service - Client für den Backend Email-Service
 */

import { authFetch, authJsonFetch } from './authFetch';
import { config } from '../lib/config';

const EMAIL_SERVICE_URL = config.EMAIL_SERVICE_URL;

// Cache für Health-Status (vermeidet wiederholte Timeouts)
let healthCache = { available: null, checkedAt: 0 };
const HEALTH_CACHE_TTL = 30000; // 30 Sekunden

export const emailService = {
  /**
   * Health Check des Email-Service (mit Cache)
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
      const response = await fetch(`${EMAIL_SERVICE_URL}/health`, {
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
   * E-Mail senden
   */
  async sendEmail(options) {
    const { invoice, settings, to, cc, bcc, subject, body, attachPdf, pdfBuffer, dunningData } =
      options;

    const available = await this.isAvailable();
    if (!available) {
      throw new Error('Email service not available');
    }

    const response = await authJsonFetch(
      `${EMAIL_SERVICE_URL}/api/email/send`,
      {
        invoice,
        settings,
        to,
        cc,
        bcc,
        subject,
        body,
        attachPdf,
        pdfBuffer: pdfBuffer ? arrayBufferToBase64(pdfBuffer) : null,
        dunningData: dunningData || null,
      },
      {
        signal: AbortSignal.timeout(60000), // 60s Timeout für E-Mail-Versand
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Email sending failed' }));
      throw new Error(error.error || 'Email sending failed');
    }

    return await response.json();
  },

  /**
   * E-Mail-Vorschau generieren
   */
  async generatePreview(options) {
    const { invoice, settings, subject, body, templateName, dunningData } = options;

    const available = await this.isAvailable();
    if (!available) {
      throw new Error('Email service not available');
    }

    const response = await authJsonFetch(
      `${EMAIL_SERVICE_URL}/api/email/preview`,
      {
        invoice,
        settings,
        subject,
        body,
        templateName,
        dunningData: dunningData || null,
      },
      {
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Preview generation failed' }));
      throw new Error(error.error || 'Preview generation failed');
    }

    const result = await response.json();
    return result.preview;
  },

  /**
   * SMTP-Verbindung testen
   */
  async verifySmtp(config) {
    const available = await this.isAvailable();
    if (!available) {
      throw new Error('Email service not available');
    }

    const response = await authJsonFetch(`${EMAIL_SERVICE_URL}/api/email/verify-smtp`, config, {
      signal: AbortSignal.timeout(15000), // 15s Timeout für SMTP-Test
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'SMTP verification failed' }));
      throw new Error(error.error || 'SMTP verification failed');
    }

    return await response.json();
  },

  /**
   * SMTP-Passwort verschlüsseln
   */
  async encryptPassword(password) {
    const available = await this.isAvailable();
    if (!available) {
      throw new Error('Email service not available');
    }

    const response = await authJsonFetch(
      `${EMAIL_SERVICE_URL}/api/email/encrypt-password`,
      { password },
      {
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Encryption failed' }));
      throw new Error(error.error || 'Encryption failed');
    }

    const result = await response.json();
    return result.encrypted;
  },

  /**
   * E-Mail-Logs für eine Rechnung abrufen
   */
  async getLogsForInvoice(invoiceId) {
    const available = await this.isAvailable();
    if (!available) {
      throw new Error('Email service not available');
    }

    const response = await authFetch(`${EMAIL_SERVICE_URL}/api/email/logs/${invoiceId}`, {
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch logs' }));
      throw new Error(error.error || 'Failed to fetch logs');
    }

    const result = await response.json();
    return result.logs;
  },

  /**
   * E-Mail-Logs für einen User abrufen
   */
  async getLogsForUser(userId, limit = 50) {
    const available = await this.isAvailable();
    if (!available) {
      throw new Error('Email service not available');
    }

    const response = await authFetch(
      `${EMAIL_SERVICE_URL}/api/email/logs/user/${userId}?limit=${limit}`,
      {
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to fetch logs' }));
      throw new Error(error.error || 'Failed to fetch logs');
    }

    const result = await response.json();
    return result.logs;
  },
};

/**
 * ArrayBuffer zu Base64 konvertieren
 */
function arrayBufferToBase64(buffer) {
  if (buffer instanceof Blob) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      };
      reader.readAsDataURL(buffer);
    });
  }

  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
