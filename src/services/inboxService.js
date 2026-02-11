/**
 * Inbox Service - Client für IMAP-Posteingang
 */

import { authFetch, authJsonFetch } from './authFetch';
import { config } from '../lib/config';

const EMAIL_SERVICE_URL = config.EMAIL_SERVICE_URL;

export const inboxService = {
  /**
   * IMAP-Verbindung testen
   */
  async verifyImap(config) {
    const response = await authJsonFetch(`${EMAIL_SERVICE_URL}/api/inbox/verify-imap`, config, {
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'IMAP-Test fehlgeschlagen' }));
      throw new Error(error.error || 'IMAP-Test fehlgeschlagen');
    }

    return await response.json();
  },

  /**
   * Manueller IMAP-Check ("Jetzt prüfen")
   */
  async checkNow(userId, imapConfig) {
    const response = await authJsonFetch(
      `${EMAIL_SERVICE_URL}/api/inbox/check`,
      { imapConfig },
      {
        signal: AbortSignal.timeout(60000),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Abruf fehlgeschlagen' }));
      throw new Error(error.error || 'Abruf fehlgeschlagen');
    }

    return await response.json();
  },

  /**
   * Nachrichten laden
   */
  async getMessages(userId, { status } = {}) {
    const params = new URLSearchParams();
    if (status) params.set('status', status);

    const response = await authFetch(`${EMAIL_SERVICE_URL}/api/inbox/messages?${params}`, {
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Laden fehlgeschlagen' }));
      throw new Error(error.error || 'Laden fehlgeschlagen');
    }

    const result = await response.json();
    return result.messages;
  },

  /**
   * Status einer Nachricht ändern
   */
  async updateStatus(id, status, expenseId) {
    const response = await authFetch(`${EMAIL_SERVICE_URL}/api/inbox/messages/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, imported_expense_id: expenseId }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Update fehlgeschlagen' }));
      throw new Error(error.error || 'Update fehlgeschlagen');
    }

    return await response.json();
  },

  /**
   * Nachricht löschen
   */
  async deleteMessage(id) {
    const response = await authFetch(`${EMAIL_SERVICE_URL}/api/inbox/messages/${id}`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Löschen fehlgeschlagen' }));
      throw new Error(error.error || 'Löschen fehlgeschlagen');
    }

    return await response.json();
  },

  /**
   * Polling starten
   */
  async startPolling() {
    const response = await authJsonFetch(
      `${EMAIL_SERVICE_URL}/api/inbox/polling/start`,
      {},
      {
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Polling-Start fehlgeschlagen' }));
      throw new Error(error.error || 'Polling-Start fehlgeschlagen');
    }

    return await response.json();
  },

  /**
   * Polling stoppen
   */
  async stopPolling() {
    const response = await authJsonFetch(
      `${EMAIL_SERVICE_URL}/api/inbox/polling/stop`,
      {},
      {
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Polling-Stop fehlgeschlagen' }));
      throw new Error(error.error || 'Polling-Stop fehlgeschlagen');
    }

    return await response.json();
  },
};
