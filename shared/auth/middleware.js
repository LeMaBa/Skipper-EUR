const jwt = require('jsonwebtoken');

/**
 * Creates JWT authentication middleware for Supabase tokens.
 *
 * @param {Object} options
 * @param {string} options.jwtSecret - SUPABASE_JWT_SECRET (required)
 * @param {string[]} [options.excludePaths] - Paths that skip auth (e.g. ['/api/logs'])
 * @returns {Function} Express middleware
 */
function createAuthMiddleware(options) {
  const { jwtSecret, excludePaths = [] } = options;

  if (!jwtSecret) {
    throw new Error('jwtSecret is required for auth middleware');
  }

  return (req, res, next) => {
    // Check if path is excluded
    if (excludePaths.some(p => req.path.startsWith(p.replace(/^\/api/, '')))) {
      return next();
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    const token = authHeader.slice(7);

    try {
      const payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
      req.user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role
      };
      next();
    } catch (err) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired token'
      });
    }
  };
}

module.exports = { createAuthMiddleware };
