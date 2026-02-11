/**
 * Enhanced logger with dev/prod distinction, remote reporting, and Web Vitals.
 * In production, errors are buffered and sent to the backend.
 * In development, only console output (no remote reporting).
 */
import { config } from '../lib/config';

const isDev = import.meta.env.DEV;
const PDF_SERVICE_URL = config.PDF_SERVICE_URL;

// Error buffer for batched remote reporting
const errorBuffer = [];
const MAX_BUFFER_SIZE = 10;
const FLUSH_INTERVAL_MS = 10000;
/**
 * Flush buffered errors to the backend.
 */
async function flushErrors() {
  if (errorBuffer.length === 0) return;

  const entries = errorBuffer.splice(0, MAX_BUFFER_SIZE);

  try {
    await fetch(`${PDF_SERVICE_URL}/api/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entries }),
    });
  } catch {
    // Silently fail - don't cause more errors from error reporting
  }
}

// Start flush timer in production
if (!isDev) {
  setInterval(flushErrors, FLUSH_INTERVAL_MS);
}

const logger = {
  /** Debug-level: only visible in development */
  debug(message, ...args) {
    if (isDev) console.log(`[DEBUG] ${message}`, ...args);
  },

  /** Info-level: only visible in development */
  info(message, ...args) {
    if (isDev) console.info(`[INFO] ${message}`, ...args);
  },

  /** Warning-level: always visible */
  warn(message, ...args) {
    console.warn(`[WARN] ${message}`, ...args);
  },

  /** Error-level: always visible, reported in production */
  error(message, ...args) {
    console.error(`[ERROR] ${message}`, ...args);

    if (!isDev) {
      errorBuffer.push({
        level: 'error',
        message: String(message),
        timestamp: new Date().toISOString(),
        url: window.location.href,
        userAgent: navigator.userAgent,
      });

      if (errorBuffer.length >= MAX_BUFFER_SIZE) {
        flushErrors();
      }
    }
  },

  /**
   * Report an error with context to the backend.
   * Used by ErrorBoundary and global error handlers.
   */
  reportError(error, context = {}) {
    const entry = {
      level: 'error',
      message: error?.message || String(error),
      stack: error?.stack || null,
      context,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
    };

    console.error('[REPORT]', entry.message, context);

    if (!isDev) {
      errorBuffer.push(entry);
      // Flush immediately for reported errors
      flushErrors();
    }
  },
};

/**
 * Initialize Web Vitals collection.
 * Logs metrics in dev, sends to backend in production.
 */
async function initWebVitals() {
  try {
    const { onCLS, onFID, onLCP } = await import('web-vitals');

    const handleMetric = (metric) => {
      if (isDev) {
        console.log(`[WebVital] ${metric.name}: ${Math.round(metric.value * 100) / 100}`);
      } else {
        errorBuffer.push({
          level: 'metric',
          message: `WebVital: ${metric.name}`,
          metric: {
            name: metric.name,
            value: metric.value,
            rating: metric.rating,
            id: metric.id,
          },
          timestamp: new Date().toISOString(),
          url: window.location.href,
        });
      }
    };

    onCLS(handleMetric);
    onFID(handleMetric);
    onLCP(handleMetric);
  } catch {
    // web-vitals not available, skip
  }
}

// Initialize Web Vitals
initWebVitals();

export default logger;
