import logger from '../utils/logger';

const OCR_API_URL = import.meta.env.VITE_OCR_API_URL || 'http://localhost:3001';

/**
 * Konvertiert eine Datei zu Base64
 */
const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
};

export const ocrService = {
  /**
   * Extrahiert Daten aus einem Belegbild
   * @param {File} file - Die Bilddatei
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async extractFromImage(file) {
    try {
      const base64 = await fileToBase64(file);

      const response = await fetch(`${OCR_API_URL}/api/ocr/extract`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64 })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'OCR-Verarbeitung fehlgeschlagen');
      }

      return result;
    } catch (error) {
      logger.error('OCR Service Error:', error);
      return {
        success: false,
        error: error.message || 'Verbindung zum OCR-Service fehlgeschlagen'
      };
    }
  },

  /**
   * Prüft den Status des OCR-Services
   * @returns {Promise<{ocrService: string, paddleocr: string, ollama: string}>}
   */
  async checkStatus() {
    try {
      const response = await fetch(`${OCR_API_URL}/api/status`);
      return await response.json();
    } catch {
      return {
        ocrService: 'unreachable',
        paddleocr: 'unknown',
        ollama: 'unknown'
      };
    }
  }
};
