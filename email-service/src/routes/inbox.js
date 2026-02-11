const express = require('express');
const router = express.Router();
const { verifyConnection, fetchNewMessages } = require('../services/imapClient');
const { validateImapConfig } = require('../utils/validation');
const { supabase } = require('../services/supabaseClient');
const imapPoller = require('../services/imapPoller');

/**
 * POST /api/inbox/verify-imap
 * IMAP-Verbindung testen
 */
router.post('/verify-imap', async (req, res) => {
  try {
    const config = req.body;

    const validation = validateImapConfig(config);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.errors.join(', '),
      });
    }

    const result = await verifyConnection(config);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error,
      });
    }

    res.json({
      success: true,
      message: 'IMAP-Verbindung erfolgreich',
    });
  } catch (error) {
    (req.log || console).error({ err: error }, 'IMAP verification error');
    res.status(500).json({
      success: false,
      error: error.message || 'IMAP-Verbindungstest fehlgeschlagen',
    });
  }
});

/**
 * POST /api/inbox/check
 * Manueller IMAP-Check ("Jetzt prüfen")
 */
router.post('/check', async (req, res) => {
  try {
    const { imapConfig } = req.body;
    const userId = req.user.id;

    // Config aus DB laden falls nicht mitgegeben
    let config = imapConfig;
    if (!config && supabase) {
      const { data } = await supabase
        .from('email_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (!data || !data.imap_host) {
        return res.status(400).json({
          success: false,
          error: 'IMAP nicht konfiguriert',
        });
      }
      config = data;
    }

    const validation = validateImapConfig(config);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.errors.join(', '),
      });
    }

    const result = await fetchNewMessages(userId, config);

    res.json({
      success: true,
      fetched: result.fetched,
      errors: result.errors,
    });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Inbox check error');
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Abrufen der Nachrichten',
    });
  }
});

/**
 * GET /api/inbox/messages
 * Nachrichten laden (mit optionalem status-Filter)
 */
router.get('/messages', async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;

    if (!supabase) {
      return res.status(500).json({ success: false, error: 'Supabase nicht konfiguriert' });
    }

    let query = supabase
      .from('inbox_messages')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json({
      success: true,
      messages: data || [],
    });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Fetch messages error');
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Laden der Nachrichten',
    });
  }
});

/**
 * PATCH /api/inbox/messages/:id
 * Status ändern (imported/dismissed)
 */
router.patch('/messages/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, imported_expense_id } = req.body;

    if (!supabase) {
      return res.status(500).json({ success: false, error: 'Supabase nicht konfiguriert' });
    }

    const updateData = {};
    if (status) updateData.status = status;
    if (imported_expense_id) updateData.imported_expense_id = imported_expense_id;

    const { data, error } = await supabase
      .from('inbox_messages')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      message: data,
    });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Update message error');
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Aktualisieren',
    });
  }
});

/**
 * DELETE /api/inbox/messages/:id
 * Nachricht löschen
 */
router.delete('/messages/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!supabase) {
      return res.status(500).json({ success: false, error: 'Supabase nicht konfiguriert' });
    }

    const { error } = await supabase.from('inbox_messages').delete().eq('id', id);

    if (error) throw error;

    res.json({ success: true });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Delete message error');
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Löschen',
    });
  }
});

/**
 * POST /api/inbox/polling/start
 * Polling starten/neustarten
 */
router.post('/polling/start', async (req, res) => {
  try {
    const userId = req.user.id;

    if (!supabase) {
      return res.status(500).json({ success: false, error: 'Supabase nicht konfiguriert' });
    }

    // Config aus DB laden
    const { data: config } = await supabase
      .from('email_settings')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (!config || !config.imap_host) {
      return res.status(400).json({
        success: false,
        error: 'IMAP nicht konfiguriert',
      });
    }

    imapPoller.startPolling(userId, config);

    res.json({ success: true, message: 'Polling gestartet' });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Start polling error');
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Starten des Pollings',
    });
  }
});

/**
 * POST /api/inbox/polling/stop
 * Polling stoppen
 */
router.post('/polling/stop', async (req, res) => {
  try {
    const userId = req.user.id;

    imapPoller.stopPolling(userId);

    res.json({ success: true, message: 'Polling gestoppt' });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Stop polling error');
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Stoppen des Pollings',
    });
  }
});

module.exports = router;
