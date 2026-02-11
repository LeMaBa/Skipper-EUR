/**
 * Middleware that verifies the authenticated user owns the requested resource.
 * Compares req.user.id against req.params.userId or req.body.userId.
 *
 * @returns {Function} Express middleware
 */
function requireOwnership() {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    const resourceUserId = req.params.userId || req.body.userId;

    if (resourceUserId && resourceUserId !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    next();
  };
}

module.exports = { requireOwnership };
