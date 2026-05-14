// utils/jwt.js
// Helper functions for creating and verifying JWT tokens

const jwt = require('jsonwebtoken');

/**
 * Generate a signed JWT token for a user
 * @param {string} userId - MongoDB ObjectId of the user
 * @param {string} role - User's role (user/manager/admin)
 * @returns {string} Signed JWT token
 */
const generateToken = (userId, role) => {
  return jwt.sign(
    {
      id: userId,
      role: role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || '7d',
      issuer: 'SecureVault',
      audience: 'SecureVaultClient',
    }
  );
};

/**
 * Verify and decode a JWT token
 * @param {string} token - JWT token string
 * @returns {object} Decoded payload
 */
const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET, {
    issuer: 'SecureVault',
    audience: 'SecureVaultClient',
  });
};

module.exports = { generateToken, verifyToken };
