// services/cryptoService.js
// Handles AES-256 encryption/decryption and RSA digital signatures

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// ─── AES-256-CBC Encryption ─────────────────────────────────────────────────

/**
 * Encrypt a file buffer using AES-256-CBC
 * @param {Buffer} fileBuffer - Raw file content
 * @returns {{ encryptedData: Buffer, iv: string }} Encrypted data and IV
 */
const encryptFile = (fileBuffer) => {
  // Generate a random 16-byte IV for each encryption (ensures uniqueness)
  const iv = crypto.randomBytes(16);

  // Get the 32-byte (256-bit) key from environment
  const key = Buffer.from(process.env.AES_ENCRYPTION_KEY, 'hex');

  // Create AES-256-CBC cipher
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);

  // Encrypt the file buffer
  const encrypted = Buffer.concat([cipher.update(fileBuffer), cipher.final()]);

  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'), // Store IV as hex string in DB
  };
};

/**
 * Decrypt an encrypted file buffer using AES-256-CBC
 * @param {Buffer} encryptedBuffer - Encrypted file content
 * @param {string} ivHex - IV stored in database (hex string)
 * @returns {Buffer} Decrypted file content
 */
const decryptFile = (encryptedBuffer, ivHex) => {
  const key = Buffer.from(process.env.AES_ENCRYPTION_KEY, 'hex');
  const iv = Buffer.from(ivHex, 'hex');

  // Create AES-256-CBC decipher
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);

  // Decrypt and return the original file buffer
  return Buffer.concat([decipher.update(encryptedBuffer), decipher.final()]);
};

// ─── SHA-256 Hashing ────────────────────────────────────────────────────────

/**
 * Generate SHA-256 hash of file content
 * @param {Buffer} fileBuffer - Raw file content
 * @returns {string} Hex-encoded SHA-256 hash
 */
const generateHash = (fileBuffer) => {
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
};

// ─── RSA Digital Signature ──────────────────────────────────────────────────

/**
 * Sign a hash using RSA private key
 * @param {string} hash - SHA-256 hash string
 * @returns {string} Base64-encoded RSA signature
 */
const signHash = (hash) => {
  const privateKeyPath = path.resolve(
    process.env.RSA_PRIVATE_KEY_PATH || './config/private.pem'
  );

  // Check if key exists, generate if not
  if (!fs.existsSync(privateKeyPath)) {
    generateRSAKeys();
  }

  const privateKey = fs.readFileSync(privateKeyPath, 'utf8');

  // Create RSA-SHA256 signer
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(hash);
  sign.end();

  return sign.sign(privateKey, 'base64');
};

/**
 * Verify an RSA signature against a hash
 * @param {string} hash - Original SHA-256 hash
 * @param {string} signature - Base64-encoded signature to verify
 * @returns {boolean} True if signature is valid
 */
const verifySignature = (hash, signature) => {
  const publicKeyPath = path.resolve(
    process.env.RSA_PUBLIC_KEY_PATH || './config/public.pem'
  );

  if (!fs.existsSync(publicKeyPath)) {
    throw new Error('RSA public key not found. Run key generation first.');
  }

  const publicKey = fs.readFileSync(publicKeyPath, 'utf8');

  const verify = crypto.createVerify('RSA-SHA256');
  verify.update(hash);
  verify.end();

  return verify.verify(publicKey, signature, 'base64');
};

// ─── RSA Key Generation ─────────────────────────────────────────────────────

/**
 * Generate RSA key pair (2048-bit) and save to config/
 * Called automatically on first run if keys don't exist
 */
const generateRSAKeys = () => {
  const configDir = path.resolve('./config');
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  console.log('🔑 Generating RSA key pair...');

  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048, // 2048-bit key for security
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  fs.writeFileSync(path.resolve('./config/private.pem'), privateKey);
  fs.writeFileSync(path.resolve('./config/public.pem'), publicKey);

  console.log('✅ RSA key pair generated and saved to config/');
};

/**
 * Initialize RSA keys on startup
 */
const initRSAKeys = () => {
  const privateKeyPath = path.resolve('./config/private.pem');
  const publicKeyPath = path.resolve('./config/public.pem');

  if (!fs.existsSync(privateKeyPath) || !fs.existsSync(publicKeyPath)) {
    generateRSAKeys();
  } else {
    console.log('✅ RSA keys found');
  }
};

module.exports = {
  encryptFile,
  decryptFile,
  generateHash,
  signHash,
  verifySignature,
  initRSAKeys,
  generateRSAKeys,
};
