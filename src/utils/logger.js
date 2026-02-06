/**
 * Structured logger with dev/prod distinction.
 * In production, only warnings and errors are logged.
 * In development, all log levels are active.
 */
const isDev = import.meta.env.DEV

const logger = {
  /** Debug-level: only visible in development */
  debug(message, ...args) {
    if (isDev) console.log(`[DEBUG] ${message}`, ...args)
  },

  /** Info-level: only visible in development */
  info(message, ...args) {
    if (isDev) console.info(`[INFO] ${message}`, ...args)
  },

  /** Warning-level: always visible */
  warn(message, ...args) {
    console.warn(`[WARN] ${message}`, ...args)
  },

  /** Error-level: always visible */
  error(message, ...args) {
    console.error(`[ERROR] ${message}`, ...args)
  }
}

export default logger
