const nodemailer = require('nodemailer');
const { decrypt } = require('../utils/encryption');

/**
 * Create a nodemailer transport from SMTP configuration
 * @param {object} config - SMTP configuration
 * @param {object} options - Additional options
 * @returns {object} - Nodemailer transport
 */
function createTransport(config, options = {}) {
  // Decrypt password if encrypted
  let password = config.smtp_password;
  if (config.smtp_password_encrypted && !password) {
    password = decrypt(config.smtp_password_encrypted);
  }

  const transportConfig = {
    host: config.smtp_host,
    port: config.smtp_port || 587,
    secure: config.smtp_secure || config.smtp_port === 465,
    auth: {
      user: config.smtp_user,
      pass: password
    },
    // Reasonable timeouts
    connectionTimeout: options.connectionTimeout || 10000,
    greetingTimeout: options.greetingTimeout || 10000,
    socketTimeout: options.socketTimeout || 30000
  };

  // Allow overriding for tests
  if (options.createTransport) {
    return options.createTransport(transportConfig);
  }

  return nodemailer.createTransport(transportConfig);
}

/**
 * Verify SMTP connection
 * @param {object} config - SMTP configuration
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
async function verifyConnection(config) {
  try {
    const transport = createTransport(config);
    await transport.verify();
    transport.close();
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'SMTP verification failed'
    };
  }
}

module.exports = {
  createTransport,
  verifyConnection
};
