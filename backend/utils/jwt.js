const jwt = require('jsonwebtoken');

/**
 * Generate a signed JWT for a user ID.
 */
function signToken(userId) {
  const secret = process.env.JWT_SECRET || 'borrowbuddy_fallback_secret';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: userId }, secret, { expiresIn });
}

module.exports = { signToken };
