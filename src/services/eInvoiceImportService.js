import { authFetch } from './authFetch';
import { config } from '../lib/config';

const PDF_SERVICE_URL = config.PDF_SERVICE_URL;

export const eInvoiceImportService = {
  /**
   * Parst eine E-Rechnung (ZUGFeRD-PDF oder XRechnung-XML)
   * @param {File} file - Die PDF- oder XML-Datei
   * @returns {Promise<{success: boolean, data?: object, format?: string, errors?: string[], error?: string}>}
   */
  async parseEInvoice(file) {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await authFetch(`${PDF_SERVICE_URL}/api/einvoice/parse`, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(30000),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'E-Rechnung konnte nicht verarbeitet werden');
      }

      return result;
    } catch (error) {
      if (error.name === 'TimeoutError') {
        return {
          success: false,
          error: 'Zeitüberschreitung — PDF-Service antwortet nicht',
        };
      }
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return {
          success: false,
          error: 'PDF-Service nicht erreichbar',
        };
      }
      return {
        success: false,
        error: error.message || 'Verbindung zum PDF-Service fehlgeschlagen',
      };
    }
  },
};
