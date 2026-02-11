const { createAuthMiddleware } = require('./middleware');
const { requireOwnership } = require('./ownership');

module.exports = {
  createAuthMiddleware,
  requireOwnership
};
