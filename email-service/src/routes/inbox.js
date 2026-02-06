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
        error: validation.errors.join(', ')
      });
    }

    const result = await verifyConnection(config);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error
      });
    }

    res.json({
      success: true,
      message: 'IMAP-Verbindung erfolgreich'
    });
  } catch (error) {
    console.error('IMAP verification error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'IMAP-Verbindungstest fehlgeschlagen'
    });
  }
});

/**
 * POST /api/inbox/check
 * Manueller IMAP-Check ("Jetzt prüfen")
 */
router.post('/check', async (req, res) => {
  try {
    const { userId, imapConfig } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, error: 'userId is required' });
    }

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
          error: 'IMAP nicht konfiguriert'
        });
      }
      config = data;
    }

    const validation = validateImapConfig(config);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.errors.join(', ')
      });
    }

    const result = await fetchNewMessages(userId, config);

    res.json({
      success: true,
      fetched: result.fetched,
      errors: result.errors
    });
  } catch (error) {
    console.error('Inbox check error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Abrufen der Nachrichten'
    });
  }
});

/**
 * GET /api/inbox/messages/:userId
 * Nachrichten laden (mit optionalem status-Filter)
 */
router.get('/messages/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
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
      messages: data || []
    });
  } catch (error) {
    console.error('Fetch messages error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Laden der Nachrichten'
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
      message: data
    });
  } catch (error) {
    console.error('Update message error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Aktualisieren'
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

    const { error } = await supabase
      .from('inbox_messages')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({ success: true });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Löschen'
    });
  }
});

/**
 * POST /api/inbox/polling/start
 * Polling starten/neustarten
 */
router.post('/polling/start', async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, error: 'userId is required' });
    }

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
        error: 'IMAP nicht konfiguriert'
      });
    }

    imapPoller.startPolling(userId, config);

    res.json({ success: true, message: 'Polling gestartet' });
  } catch (error) {
    console.error('Start polling error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Starten des Pollings'
    });
  }
});

/**
 * POST /api/inbox/polling/stop
 * Polling stoppen
 */
router.post('/polling/stop', async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, error: 'userId is required' });
    }

    imapPoller.stopPolling(userId);

    res.json({ success: true, message: 'Polling gestoppt' });
  } catch (error) {
    console.error('Stop polling error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Fehler beim Stoppen des Pollings'
    });
  }
});

module.exports = router;
