const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const SALT_LENGTH = 16;

/**
 * Get encryption key from environment
 * SEC-09: Removed insecure fallback - ENCRYPTION_KEY is now required
 */
function getEncryptionKey(salt) {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) {
    throw new Error(
      'ENCRYPTION_KEY environment variable is required. Cannot start without encryption key.'
    );
  }
  // Derive a 32-byte key with provided salt
  return crypto.scryptSync(key, salt, 32);
}

/**
 * Encrypt a plaintext password
 * SEC-09: Uses random salt per encryption instead of hardcoded salt
 * @param {string} plaintext - The password to encrypt
 * @returns {string} - Base64 encoded encrypted string (salt:iv:authTag:ciphertext)
 */
function encrypt(plaintext) {
  if (!plaintext) return null;

  const salt = crypto.randomBytes(SALT_LENGTH);
  const key = getEncryptionKey(salt);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'base64');
  encrypted += cipher.final('base64');

  const authTag = cipher.getAuthTag();

  // Combine salt, iv, authTag, and encrypted data
  return `${salt.toString('base64')}:${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted}`;
}

/**
 * Decrypt an encrypted password
 * Supports both old format (iv:authTag:ciphertext) and new format (salt:iv:authTag:ciphertext)
 * @param {string} encryptedData - The encrypted string
 * @returns {string} - The decrypted plaintext password
 */
function decrypt(encryptedData) {
  if (!encryptedData) return null;

  const parts = encryptedData.split(':');

  let salt, iv, authTag, encrypted;

  if (parts.length === 4) {
    // New format: salt:iv:authTag:ciphertext
    salt = Buffer.from(parts[0], 'base64');
    iv = Buffer.from(parts[1], 'base64');
    authTag = Buffer.from(parts[2], 'base64');
    encrypted = parts[3];
  } else if (parts.length === 3) {
    // Legacy format: iv:authTag:ciphertext (uses old hardcoded salt for backward compat)
    salt = Buffer.from('skipper-email-salt');
    iv = Buffer.from(parts[0], 'base64');
    authTag = Buffer.from(parts[1], 'base64');
    encrypted = parts[2];
  } else {
    throw new Error('Invalid encrypted data format');
  }

  const key = getEncryptionKey(salt);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'base64', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

module.exports = { encrypt, decrypt };
