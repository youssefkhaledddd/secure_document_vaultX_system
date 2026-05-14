// models/Document.js
// MongoDB schema for uploaded & encrypted documents

const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    // Original filename as uploaded by the user
    originalName: {
      type: String,
      required: [true, 'Original filename is required'],
      trim: true,
    },
    // Stored filename (UUID-based, not original name for security)
    filename: {
      type: String,
      required: true,
    },
    // Path where the encrypted file is stored on disk
    encryptedPath: {
      type: String,
      required: true,
    },
    // MIME type of the file
    mimeType: {
      type: String,
      required: true,
    },
    // Original file size in bytes (before encryption)
    size: {
      type: Number,
      required: true,
    },
    // Owner: reference to the User who uploaded this document
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // SHA-256 hash of the ORIGINAL (unencrypted) file content
    hash: {
      type: String,
      required: true,
    },
    // RSA digital signature of the hash
    digitalSignature: {
      type: String,
      required: true,
    },
    // Initialization Vector used for AES-256-CBC encryption
    iv: {
      type: String,
      required: true,
      select: false, // Hidden from normal queries for security
    },
    // Verification status (set by Managers/Admins)
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'tampered'],
      default: 'pending',
    },
    // Additional metadata
    metadata: {
      uploadIP: String,
      userAgent: String,
      description: String,
    },
    // Soft delete flag
    isDeleted: {
      type: Boolean,
      default: false,
    },
    uploadDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast queries by owner
documentSchema.index({ owner: 1, isDeleted: 1 });

const Document = mongoose.model('Document', documentSchema);
module.exports = Document;
