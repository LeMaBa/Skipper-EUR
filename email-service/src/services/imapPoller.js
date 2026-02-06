const { fetchNewMessages } = require('./imapClient');
const { supabase } = require('./supabaseClient');

// Aktive Poller pro User
const activePollers = new Map();

/**
 * Polling für einen User starten
 */
function startPolling(userId, imapConfig) {
  // Bestehenden Poller stoppen falls vorhanden
  stopPolling(userId);

  const intervalMs = (imapConfig.imap_poll_interval || 300) * 1000;

  console.log(`IMAP-Polling gestartet für User ${userId} (alle ${imapConfig.imap_poll_interval || 300}s)`);

  const intervalId = setInterval(async () => {
    try {
      console.log(`IMAP-Poll für User ${userId}...`);
      const result = await fetchNewMessages(userId, imapConfig);

      if (result.fetched > 0) {
        console.log(`IMAP-Poll: ${result.fetched} neue Nachrichten für User ${userId}`);
      }
      if (result.errors.length > 0) {
        console.warn(`IMAP-Poll Fehler für User ${userId}:`, result.errors);
      }
    } catch (error) {
      console.error(`IMAP-Poll Fehler für User ${userId}:`, error.message);
    }
  }, intervalMs);

  activePollers.set(userId, intervalId);
}

/**
 * Polling für einen User stoppen
 */
function stopPolling(userId) {
  const intervalId = activePollers.get(userId);
  if (intervalId) {
    clearInterval(intervalId);
    activePollers.delete(userId);
    console.log(`IMAP-Polling gestoppt für User ${userId}`);
  }
}

/**
 * Alle Poller stoppen (graceful shutdown)
 */
function stopAll() {
  for (const [userId, intervalId] of activePollers) {
    clearInterval(intervalId);
    console.log(`IMAP-Polling gestoppt für User ${userId}`);
  }
  activePollers.clear();
}

/**
 * Beim Start: alle User mit imap_enabled=true laden und Poller starten
 */
async function initializeActivePollers() {
  if (!supabase) {
    console.log('Supabase nicht konfiguriert - IMAP-Polling übersprungen');
    return;
  }

  try {
    const { data: configs, error } = await supabase
      .from('email_settings')
      .select('*')
      .eq('imap_enabled', true);

    if (error) {
      console.error('Fehler beim Laden der IMAP-Konfigurationen:', error.message);
      return;
    }

    if (!configs || configs.length === 0) {
      console.log('Keine aktiven IMAP-Konfigurationen gefunden');
      return;
    }

    console.log(`${configs.length} aktive IMAP-Konfiguration(en) gefunden, starte Polling...`);

    for (const config of configs) {
      if (config.imap_host && config.imap_user) {
        startPolling(config.user_id, config);
      }
    }
  } catch (error) {
    console.error('Fehler beim Initialisieren der IMAP-Poller:', error.message);
  }
}

module.exports = {
  startPolling,
  stopPolling,
  stopAll,
  initializeActivePollers
};
