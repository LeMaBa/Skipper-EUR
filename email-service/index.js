const express = require('express');
const cors = require('cors');
const emailRoutes = require('./src/routes/email');
const inboxRoutes = require('./src/routes/inbox');
const imapPoller = require('./src/services/imapPoller');

const app = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Email Routes
app.use('/api/email', emailRoutes);

// Inbox Routes (IMAP)
app.use('/api/inbox', inboxRoutes);

// Error Handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

// Only start server if not in test mode
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, async () => {
    console.log(`Email Service läuft auf Port ${PORT}`);

    // IMAP-Poller für aktive Konfigurationen starten
    await imapPoller.initializeActivePollers();
  });
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM empfangen, stoppe IMAP-Poller...');
  imapPoller.stopAll();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT empfangen, stoppe IMAP-Poller...');
  imapPoller.stopAll();
  process.exit(0);
});

module.exports = app;
