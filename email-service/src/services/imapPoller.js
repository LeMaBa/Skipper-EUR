const { fetchNewMessages } = require('./imapClient');
const { supabase } = require('./supabaseClient');
const { createLogger } = require('@skipper/observability');

const logger = createLogger('imap-poller');

// Aktive Poller pro User
const activePollers = new Map();

/**
 * Polling für einen User starten
 */
function startPolling(userId, imapConfig) {
  // Bestehenden Poller stoppen falls vorhanden
  stopPolling(userId);

  const intervalMs = (imapConfig.imap_poll_interval || 300) * 1000;

  logger.info(
    { userId, intervalSec: imapConfig.imap_poll_interval || 300 },
    'IMAP polling started'
  );

  const intervalId = setInterval(async () => {
    try {
      logger.debug({ userId }, 'IMAP poll tick');
      const result = await fetchNewMessages(userId, imapConfig);

      if (result.fetched > 0) {
        logger.info({ userId, fetched: result.fetched }, 'IMAP poll: new messages');
      }
      if (result.errors.length > 0) {
        logger.warn({ userId, errors: result.errors }, 'IMAP poll errors');
      }
    } catch (error) {
      logger.error({ userId, err: error }, 'IMAP poll error');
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
    logger.info({ userId }, 'IMAP polling stopped');
  }
}

/**
 * Alle Poller stoppen (graceful shutdown)
 */
function stopAll() {
  for (const [userId, intervalId] of activePollers) {
    clearInterval(intervalId);
    logger.info({ userId }, 'IMAP polling stopped');
  }
  activePollers.clear();
}

/**
 * Beim Start: alle User mit imap_enabled=true laden und Poller starten
 */
async function initializeActivePollers() {
  if (!supabase) {
    logger.info('Supabase not configured - IMAP polling skipped');
    return;
  }

  try {
    const { data: configs, error } = await supabase
      .from('email_settings')
      .select('*')
      .eq('imap_enabled', true);

    if (error) {
      logger.error({ err: error }, 'Failed to load IMAP configurations');
      return;
    }

    if (!configs || configs.length === 0) {
      logger.info('No active IMAP configurations found');
      return;
    }

    logger.info({ count: configs.length }, 'Active IMAP configurations found, starting polling');

    for (const config of configs) {
      if (config.imap_host && config.imap_user) {
        startPolling(config.user_id, config);
      }
    }
  } catch (error) {
    logger.error({ err: error }, 'Failed to initialize IMAP pollers');
  }
}

module.exports = {
  startPolling,
  stopPolling,
  stopAll,
  initializeActivePollers,
};
