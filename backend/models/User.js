// models/User.js
// MongoDB schema for users with all security fields

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      validate: [validator.isEmail, 'Please provide a valid email'],
    },
    password: {
      type: String,
      // Not required for OAuth users
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // Never returned in queries by default
    },
    role: {
      type: String,
      enum: ['user', 'manager', 'admin'],
      default: 'user',
    },
    // 2FA fields
    twoFactorSecret: {
      type: String,
      select: false, // Hidden from normal queries
    },
    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    // OAuth fields
    oauthProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },
    oauthId: {
      type: String,
    },
    // Account status
    isActive: {
      type: Boolean,
      default: true,
    },
    // Password reset fields (optional feature)
    passwordChangedAt: Date,
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

// ─── Pre-save Middleware ────────────────────────────────────────────────────
// Hash password before saving to database
userSchema.pre('save', async function (next) {
  // Only hash password if it was modified (or is new)
  if (!this.isModified('password') || !this.password) return next();

  // Hash with cost factor 12 (strong but not too slow)
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ─── Instance Methods ───────────────────────────────────────────────────────

// Compare provided password with hashed password in DB
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Check if password was changed after JWT was issued
userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false; // Password not changed
};

const User = mongoose.model('User', userSchema);
module.exports = User;
