const express = require('express');
const router = express.Router();
const { requireOwnership } = require('@skipper/auth');
const { emailSender, EmailSender } = require('../services/emailSender');
const { verifyConnection } = require('../services/smtpClient');
const { emailLogger } = require('../services/emailLogger');
const { validateSendRequest, validateSmtpConfig } = require('../utils/validation');
const { encrypt } = require('../utils/encryption');

/**
 * POST /api/email/send
 * Send an email with invoice
 */
router.post('/send', async (req, res) => {
  try {
    const { invoice, settings, to, cc, bcc, subject, body, attachPdf, pdfBuffer, dunningData } =
      req.body;
    const userId = req.user.id;

    // Validate request
    const validation = validateSendRequest({ invoice, settings, to, subject, cc, bcc });
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.errors.join(', '),
      });
    }

    // Validate SMTP config
    const smtpValidation = validateSmtpConfig(settings);
    if (!smtpValidation.valid) {
      return res.status(400).json({
        success: false,
        error: 'SMTP not configured: ' + smtpValidation.errors.join(', '),
      });
    }

    // Send email
    const result = await emailSender.send({
      smtpConfig: settings,
      userId,
      invoiceId: invoice.id,
      to,
      cc,
      bcc,
      subject,
      body,
      invoice,
      settings,
      attachPdf,
      pdfBuffer: pdfBuffer ? Buffer.from(pdfBuffer, 'base64') : null,
      dunningData: dunningData || null,
    });

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error,
      });
    }

    res.json({
      success: true,
      messageId: result.messageId,
    });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Send email error');
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to send email',
    });
  }
});

/**
 * POST /api/email/preview
 * Generate email preview
 */
router.post('/preview', (req, res) => {
  try {
    const { invoice, settings, subject, body, templateName, dunningData } = req.body;

    if (!invoice) {
      return res.status(400).json({
        success: false,
        error: 'Invoice data is required',
      });
    }

    const preview = emailSender.preview({
      invoice,
      settings: settings || {},
      subject: subject || 'Rechnung {{invoice_number}}',
      body,
      templateName,
      dunningData: dunningData || null,
    });

    res.json({
      success: true,
      preview,
    });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Preview error');
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate preview',
    });
  }
});

/**
 * POST /api/email/verify-smtp
 * Verify SMTP connection
 */
router.post('/verify-smtp', async (req, res) => {
  try {
    const config = req.body;

    // Validate config
    const validation = validateSmtpConfig(config);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.errors.join(', '),
      });
    }

    // Test connection
    const result = await verifyConnection(config);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error,
      });
    }

    res.json({
      success: true,
      message: 'SMTP connection verified successfully',
    });
  } catch (error) {
    (req.log || console).error({ err: error }, 'SMTP verification error');
    res.status(500).json({
      success: false,
      error: error.message || 'SMTP verification failed',
    });
  }
});

/**
 * POST /api/email/encrypt-password
 * Encrypt SMTP password for storage
 */
router.post('/encrypt-password', (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        error: 'Password is required',
      });
    }

    const encrypted = encrypt(password);

    res.json({
      success: true,
      encrypted,
    });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Encryption error');
    res.status(500).json({
      success: false,
      error: 'Failed to encrypt password',
    });
  }
});

/**
 * GET /api/email/logs/:invoiceId
 * Get email logs for an invoice
 */
router.get('/logs/:invoiceId', async (req, res) => {
  try {
    const { invoiceId } = req.params;

    const logs = await emailLogger.getLogsForInvoice(invoiceId);

    res.json({
      success: true,
      logs,
    });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Fetch logs error');
    res.status(500).json({
      success: false,
      error: 'Failed to fetch email logs',
    });
  }
});

/**
 * GET /api/email/logs/user/:userId
 * Get email logs for a user
 */
router.get('/logs/user/:userId', requireOwnership(), async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 50 } = req.query;

    const logs = await emailLogger.getLogsForUser(userId, parseInt(limit));

    res.json({
      success: true,
      logs,
    });
  } catch (error) {
    (req.log || console).error({ err: error }, 'Fetch user logs error');
    res.status(500).json({
      success: false,
      error: 'Failed to fetch email logs',
    });
  }
});

module.exports = router;
