// middleware/validation.js
// Input validation and sanitization middleware

const xss = require('xss');
const { ALL_ROLES } = require('../constants/rbac');

/**
 * Validate password policy
 * Requirements: min 8 chars, uppercase, lowercase, number, special char
 * @param {string} password
 * @returns {{ valid: boolean, errors: string[] }}
 */
const validatePassword = (password) => {
  const errors = [];

  if (!password || password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Middleware to validate registration input
 */
const validateRegister = (req, res, next) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and password are required.',
    });
  }

  if (!role || !ALL_ROLES.includes(String(role).toLowerCase())) {
    return res.status(400).json({
      success: false,
      message: 'A valid role is required (user, manager, or admin).',
    });
  }
  req.body.role = String(role).toLowerCase();

  // Sanitize inputs against XSS
  req.body.name = xss(name.trim());
  req.body.email = xss(email.trim().toLowerCase());

  // Validate password policy
  const { valid, errors } = validatePassword(password);
  if (!valid) {
    return res.status(400).json({
      success: false,
      message: 'Password does not meet requirements.',
      errors,
    });
  }

  next();
};

/**
 * Middleware to validate login input
 */
const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.',
    });
  }

  req.body.email = xss(email.trim().toLowerCase());
  next();
};

module.exports = { validateRegister, validateLogin, validatePassword };
