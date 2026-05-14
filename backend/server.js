// server.js
// Main entry point - Express server with HTTPS, security middleware, and routes

require('dotenv').config();
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');
const passport = require('./config/passport');

const connectDB = require('./config/database');
const { initRSAKeys } = require('./services/cryptoService');

// Import routes
const authRoutes = require('./routes/authRoutes');
const documentRoutes = require('./routes/documentRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Initialize Express app
const app = express();

// ─── Security Middleware ────────────────────────────────────────────────────

// Helmet: sets secure HTTP response headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS: allow only frontend origin
app.use(cors({
  origin: process.env.CLIENT_URL || 'https://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiting: prevent brute-force attacks
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter rate limit on auth routes (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many authentication attempts. Please wait 15 minutes.' },
});

app.use(globalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// MongoDB injection sanitization (removes $ and . from inputs)
app.use(mongoSanitize());

// HTTP request logging (development)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Passport initialization (no sessions - stateless JWT)
app.use(passport.initialize());

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/admin', adminRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, message: 'SecureVault API is running.', https: true });
});

// ─── 404 Handler ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);

  // Multer errors (file upload)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, message: 'File too large. Maximum size is 10MB.' });
  }
  if (err.message && err.message.includes('File type not allowed')) {
    return res.status(400).json({ success: false, message: err.message });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error.',
  });
});

// ─── Server Startup ──────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Connect to MongoDB
  await connectDB();

  // Initialize RSA key pair (generates if not present)
  initRSAKeys();

  // Try to start HTTPS server with SSL certificates
  const certPath = path.join(__dirname, 'certs', 'server.cert');
  const keyPath = path.join(__dirname, 'certs', 'server.key');

  if (fs.existsSync(certPath) && fs.existsSync(keyPath)) {
    // ── HTTPS Server (production-ready) ──
    const sslOptions = {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath),
    };
    https.createServer(sslOptions, app).listen(PORT, () => {
      console.log(`🔒 HTTPS Server running on https://localhost:${PORT}`);
    });

    // Also start HTTP server on port 5001 for MITM demonstration
    http.createServer(app).listen(5001, () => {
      console.log(`⚠️  HTTP Server (MITM demo) running on http://localhost:5001`);
      console.log(`   Use Wireshark to capture traffic on port 5001 vs ${PORT}`);
    });
  } else {
    // ── HTTP fallback (dev without certs) ──
    console.warn('⚠️  SSL certificates not found. Running in HTTP mode.');
    console.warn('   Run: openssl req -x509 -newkey rsa:4096 -keyout certs/server.key -out certs/server.cert -days 365 -nodes');
    app.listen(PORT, () => {
      console.log(`🌐 HTTP Server running on http://localhost:${PORT}`);
    });
  }
};

startServer();
