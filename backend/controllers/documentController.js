// controllers/documentController.js
// Handles document upload, download, verification, and management

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Document = require('../models/Document');
const {
  canReviewAllDocuments,
  canAccessDocumentMetadata,
  canDownloadDocument,
  canDeleteDocument,
} = require('../constants/rbac');
const {
  encryptFile,
  decryptFile,
  generateHash,
  signHash,
  verifySignature,
} = require('../services/cryptoService');

// ─── Upload Document ─────────────────────────────────────────────────────────
/**
 * POST /api/documents/upload
 * Encrypt, hash, sign, and store a document
 */
exports.uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided.',
      });
    }

    const fileBuffer = req.file.buffer;

    // Step 1: Generate SHA-256 hash of the ORIGINAL file
    const hash = generateHash(fileBuffer);

    // Step 2: Digitally sign the hash using RSA private key
    const digitalSignature = signHash(hash);

    // Step 3: Encrypt the file using AES-256-CBC
    const { encryptedData, iv } = encryptFile(fileBuffer);

    // Step 4: Generate a unique filename for storage
    const uniqueFilename = `${crypto.randomUUID()}${path.extname(req.file.originalname)}`;
    const encryptedPath = path.join(__dirname, '..', 'uploads', uniqueFilename);

    // Step 5: Write encrypted data to disk
    fs.writeFileSync(encryptedPath, encryptedData);

    // Step 6: Save document metadata to MongoDB
    const document = await Document.create({
      originalName: req.file.originalname,
      filename: uniqueFilename,
      encryptedPath,
      mimeType: req.file.mimetype,
      size: req.file.size,
      owner: req.user._id,
      hash,
      digitalSignature,
      iv, // Stored securely for decryption
      metadata: {
        uploadIP: req.ip,
        userAgent: req.headers['user-agent'],
        description: req.body.description || '',
      },
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded, encrypted, and signed successfully.',
      document: {
        id: document._id,
        originalName: document.originalName,
        mimeType: document.mimeType,
        size: document.size,
        hash: document.hash,
        uploadDate: document.uploadDate,
        verificationStatus: document.verificationStatus,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Document upload failed.',
      error: error.message,
    });
  }
};

// ─── Get Documents ────────────────────────────────────────────────────────────
/**
 * GET /api/documents
 * Get documents based on role:
 * - Users: only their own documents
 * - Managers/Admins: all documents
 */
exports.getDocuments = async (req, res) => {
  try {
    let query = { isDeleted: false };

    // Users: own documents only. Managers & admins: all documents (review / verify).
    if (!canReviewAllDocuments(req.user.role)) {
      query.owner = req.user._id;
    }

    const documents = await Document.find(query)
      .populate('owner', 'name email role')
      .sort({ uploadDate: -1 }); // Most recent first

    res.status(200).json({
      success: true,
      count: documents.length,
      documents: documents.map((doc) => ({
        id: doc._id,
        originalName: doc.originalName,
        mimeType: doc.mimeType,
        size: doc.size,
        hash: doc.hash,
        digitalSignature: doc.digitalSignature,
        uploadDate: doc.uploadDate,
        verificationStatus: doc.verificationStatus,
        owner: doc.owner,
        metadata: {
          description: doc.metadata?.description,
        },
      })),
    });
  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch documents.' });
  }
};

// ─── Download Document ────────────────────────────────────────────────────────
/**
 * GET /api/documents/:id/download
 * Decrypt and send the document to the authorized user
 */
exports.downloadDocument = async (req, res) => {
  try {
    // Fetch document with IV (normally hidden)
    const document = await Document.findById(req.params.id).select('+iv');

    if (!document || document.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Document not found.',
      });
    }

    if (!canDownloadDocument(req.user.role, req.user._id, document.owner)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to download this document.',
      });
    }

    // Read the encrypted file from disk
    if (!fs.existsSync(document.encryptedPath)) {
      return res.status(404).json({
        success: false,
        message: 'Encrypted file not found on server.',
      });
    }

    const encryptedBuffer = fs.readFileSync(document.encryptedPath);

    // Decrypt the file using stored IV
    const decryptedBuffer = decryptFile(encryptedBuffer, document.iv);

    // Set appropriate headers for file download
    res.setHeader('Content-Disposition', `attachment; filename="${document.originalName}"`);
    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Length', decryptedBuffer.length);

    res.status(200).send(decryptedBuffer);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({
      success: false,
      message: 'Document download failed.',
    });
  }
};

// ─── Verify Document Integrity ────────────────────────────────────────────────
/**
 * POST /api/documents/:id/verify
 * Re-compute hash, verify RSA signature, detect tampering
 */
exports.verifyDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id).select('+iv');

    if (!document || document.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Document not found.',
      });
    }

    if (!fs.existsSync(document.encryptedPath)) {
      return res.status(404).json({
        success: false,
        message: 'File not found on server.',
      });
    }

    // Decrypt the stored file
    const encryptedBuffer = fs.readFileSync(document.encryptedPath);
    const decryptedBuffer = decryptFile(encryptedBuffer, document.iv);

    // Re-compute SHA-256 hash of decrypted content
    const currentHash = generateHash(decryptedBuffer);

    // Compare with stored hash
    const hashMatch = currentHash === document.hash;

    // Verify RSA digital signature
    let signatureValid = false;
    try {
      signatureValid = verifySignature(document.hash, document.digitalSignature);
    } catch (err) {
      console.error('Signature verification error:', err);
    }

    const isIntact = hashMatch && signatureValid;

    // Update verification status in DB
    const newStatus = isIntact ? 'verified' : 'tampered';
    await Document.findByIdAndUpdate(req.params.id, {
      verificationStatus: newStatus,
    });

    res.status(200).json({
      success: true,
      document: {
        id: document._id,
        originalName: document.originalName,
      },
      verification: {
        isIntact,
        hashMatch,
        signatureValid,
        storedHash: document.hash,
        currentHash,
        status: newStatus,
        message: isIntact
          ? '✅ Document is authentic and has not been tampered with.'
          : '❌ Document integrity check FAILED. File may have been modified.',
      },
    });
  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({ success: false, message: 'Verification failed.' });
  }
};

// ─── Delete Document ──────────────────────────────────────────────────────────
/**
 * DELETE /api/documents/:id
 * Soft delete a document (marks as deleted without removing from DB)
 */
exports.deleteDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document || document.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Document not found.',
      });
    }

    if (!canDeleteDocument(req.user.role, req.user._id, document.owner)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this document.',
      });
    }

    // Soft delete
    await Document.findByIdAndUpdate(req.params.id, { isDeleted: true });

    // Delete the actual encrypted file from disk
    if (fs.existsSync(document.encryptedPath)) {
      fs.unlinkSync(document.encryptedPath);
    }

    res.status(200).json({
      success: true,
      message: 'Document deleted successfully.',
    });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ success: false, message: 'Delete failed.' });
  }
};

// ─── Get Single Document ──────────────────────────────────────────────────────
/**
 * GET /api/documents/:id
 * Get single document metadata
 */
exports.getDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id).populate(
      'owner',
      'name email'
    );

    if (!document || document.isDeleted) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    if (!canAccessDocumentMetadata(req.user.role, req.user._id, document.owner._id)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.status(200).json({ success: true, document });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch document.' });
  }
};
