// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const passport = require('passport');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../middleware/validation');

// Public routes
router.post('/register', validateRegister, authController.register);
router.post('/login', validateLogin, authController.login);
router.post('/verify-2fa', authController.verifyTwoFactor);

// Google OAuth
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }));
router.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.CLIENT_URL}/login?error=oauth_failed` }),
  authController.oauthCallback
);

// Protected routes (require JWT)
router.get('/me', protect, authController.getMe);
router.post('/setup-2fa', protect, authController.setupTwoFactor);
router.post('/enable-2fa', protect, authController.enableTwoFactor);
router.post('/disable-2fa', protect, authController.disableTwoFactor);

module.exports = router;
