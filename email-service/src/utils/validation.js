/**
 * Validate email address format
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  if (email.length > 254) return false;
  // SEC-19: Stricter email validation
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
}

/**
 * Validate SMTP configuration
 * @param {object} config
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateSmtpConfig(config) {
  const errors = [];

  if (!config) {
    return { valid: false, errors: ['SMTP configuration is required'] };
  }

  if (!config.smtp_host) {
    errors.push('SMTP host is required');
  }

  if (!config.smtp_port || typeof config.smtp_port !== 'number') {
    errors.push('Valid SMTP port is required');
  }

  if (!config.smtp_user) {
    errors.push('SMTP username is required');
  }

  if (!config.smtp_password && !config.smtp_password_encrypted) {
    errors.push('SMTP password is required');
  }

  if (!config.from_email || !isValidEmail(config.from_email)) {
    errors.push('Valid from_email is required');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate send email request
 * @param {object} data
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateSendRequest(data) {
  const errors = [];

  if (!data.to || !isValidEmail(data.to)) {
    errors.push('Valid recipient email (to) is required');
  }

  if (!data.subject) {
    errors.push('Email subject is required');
  }

  if (!data.invoice) {
    errors.push('Invoice data is required');
  }

  if (!data.settings) {
    errors.push('SMTP settings are required');
  }

  // Validate CC emails if provided
  if (data.cc && Array.isArray(data.cc)) {
    data.cc.forEach((email, index) => {
      if (!isValidEmail(email)) {
        errors.push(`Invalid CC email at index ${index}`);
      }
    });
  }

  // Validate BCC emails if provided
  if (data.bcc && Array.isArray(data.bcc)) {
    data.bcc.forEach((email, index) => {
      if (!isValidEmail(email)) {
        errors.push(`Invalid BCC email at index ${index}`);
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate IMAP configuration
 * @param {object} config
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateImapConfig(config) {
  const errors = [];

  if (!config) {
    return { valid: false, errors: ['IMAP configuration is required'] };
  }

  if (!config.imap_host) {
    errors.push('IMAP host is required');
  }

  if (!config.imap_port || typeof config.imap_port !== 'number') {
    errors.push('Valid IMAP port is required');
  }

  if (!config.imap_user) {
    errors.push('IMAP username is required');
  }

  if (!config.imap_password && !config.imap_password_encrypted) {
    errors.push('IMAP password is required');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

module.exports = {
  isValidEmail,
  validateSmtpConfig,
  validateSendRequest,
  validateImapConfig,
};
