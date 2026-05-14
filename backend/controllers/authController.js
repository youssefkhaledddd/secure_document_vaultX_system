// controllers/authController.js
// Handles registration, login, logout, OAuth, and 2FA

const User = require('../models/User');
const { generateToken } = require('../utils/jwt');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');
const { validatePassword } = require('../middleware/validation');

// ─── Register ───────────────────────────────────────────────────────────────
/**
 * POST /api/auth/register
 * Create a new user account
 */
exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if email is already taken
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // Validate password policy
    const { valid, errors } = validatePassword(password);
    if (!valid) {
      return res.status(400).json({
        success: false,
        message: 'Password does not meet security requirements.',
        errors,
      });
    }

    // Create user (password will be hashed by pre-save middleware)
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'user',
    });

    // Generate JWT token
    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed. Please try again.',
    });
  }
};

// ─── Login ──────────────────────────────────────────────────────────────────
/**
 * POST /api/auth/login
 * Authenticate with email/password
 * If 2FA is enabled, returns a temporary flag to prompt for OTP
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Fetch user WITH password field (normally hidden with select: false)
    const user = await User.findOne({ email, oauthProvider: 'local' }).select(
      '+password +twoFactorSecret'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // If 2FA is enabled, require OTP before issuing full token
    if (user.twoFactorEnabled) {
      return res.status(200).json({
        success: true,
        requiresTwoFactor: true,
        tempUserId: user._id, // Client will send this back with OTP
        message: 'Please enter your 2FA code.',
      });
    }

    // Issue JWT token
    const token = generateToken(user._id, user.role);

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.',
    });
  }
};

// ─── Verify 2FA and Complete Login ──────────────────────────────────────────
/**
 * POST /api/auth/verify-2fa
 * Verify OTP code and issue JWT if valid
 */
exports.verifyTwoFactor = async (req, res) => {
  try {
    const { userId, token: otpToken } = req.body;

    if (!userId || !otpToken) {
      return res.status(400).json({
        success: false,
        message: 'User ID and OTP token are required.',
      });
    }

    const user = await User.findById(userId).select('+twoFactorSecret');

    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request.',
      });
    }

    // Verify the TOTP code using speakeasy
    const isValid = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: otpToken,
      window: 2, // Allow 2 time steps of drift (±60 seconds)
    });

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired 2FA code.',
      });
    }

    // Issue JWT token after successful 2FA
    const jwtToken = generateToken(user._id, user.role);

    res.status(200).json({
      success: true,
      message: 'Two-factor authentication verified.',
      token: jwtToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    console.error('2FA verify error:', error);
    res.status(500).json({ success: false, message: 'Verification failed.' });
  }
};

// ─── Setup 2FA ──────────────────────────────────────────────────────────────
/**
 * POST /api/auth/setup-2fa
 * Generate TOTP secret and QR code for authenticator app setup
 */
exports.setupTwoFactor = async (req, res) => {
  try {
    // Generate a TOTP secret
    const secret = speakeasy.generateSecret({
      name: `SecureVault (${req.user.email})`,
      length: 20,
    });

    // Save secret to user (not enabled yet until verified)
    await User.findByIdAndUpdate(req.user._id, {
      twoFactorSecret: secret.base32,
    });

    // Generate QR code for Google Authenticator / Authy
    const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);

    res.status(200).json({
      success: true,
      secret: secret.base32,
      qrCode: qrCodeUrl,
      message: 'Scan the QR code with your authenticator app, then verify.',
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ success: false, message: '2FA setup failed.' });
  }
};

/**
 * POST /api/auth/enable-2fa
 * Enable 2FA after user verifies the first OTP
 */
exports.enableTwoFactor = async (req, res) => {
  try {
    const { token: otpToken } = req.body;

    const user = await User.findById(req.user._id).select('+twoFactorSecret');

    if (!user.twoFactorSecret) {
      return res.status(400).json({
        success: false,
        message: 'Please set up 2FA first.',
      });
    }

    const isValid = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: otpToken,
      window: 2,
    });

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP. Please try again.',
      });
    }

    // Mark 2FA as enabled
    await User.findByIdAndUpdate(req.user._id, { twoFactorEnabled: true });

    res.status(200).json({
      success: true,
      message: 'Two-factor authentication enabled successfully.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to enable 2FA.' });
  }
};

/**
 * POST /api/auth/disable-2fa
 * Disable 2FA
 */
exports.disableTwoFactor = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      twoFactorEnabled: false,
      twoFactorSecret: undefined,
    });

    res.status(200).json({
      success: true,
      message: 'Two-factor authentication disabled.',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to disable 2FA.' });
  }
};

// ─── Get Current User ────────────────────────────────────────────────────────
/**
 * GET /api/auth/me
 * Get the currently authenticated user's profile
 */
exports.getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      twoFactorEnabled: req.user.twoFactorEnabled,
      oauthProvider: req.user.oauthProvider,
      createdAt: req.user.createdAt,
    },
  });
};

// ─── OAuth Callback Handler ──────────────────────────────────────────────────
/**
 * Handles redirect after Google OAuth success
 */
exports.oauthCallback = (req, res) => {
  const token = generateToken(req.user._id, req.user.role);
  // Redirect to frontend with token in query params
  // Frontend will extract token and store it
  res.redirect(`${process.env.CLIENT_URL}/oauth-callback?token=${token}`);
};
