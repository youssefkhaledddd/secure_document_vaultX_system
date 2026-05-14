# 🔒 Secure Document Vault System

A full-stack enterprise-grade secure web application for the **Data Integrity and Authentication** final project.

## 🛡️ Security Features Implemented

| Feature | Technology |
|---|---|
| Password Hashing | bcrypt (cost factor 12) |
| Password Policy | 8+ chars, upper, lower, digit, special char |
| JWT Authentication | jsonwebtoken (HS256, 7-day expiry) |
| Google OAuth 2.0 | passport-google-oauth20 |
| Two-Factor Auth | speakeasy (TOTP), qrcode (QR generation) |
| RBAC | Custom authorize() middleware |
| File Encryption | AES-256-CBC (Node.js crypto) |
| Integrity Hashing | SHA-256 (Node.js crypto) |
| Digital Signatures | RSA-2048 (Node.js crypto) |
| HTTPS | Self-signed X.509 SSL certificate |
| Security Headers | helmet |
| Rate Limiting | express-rate-limit |
| NoSQL Injection | express-mongo-sanitize |
| XSS Prevention | xss |

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- OpenSSL

### 1. Clone / Download the project

```bash
cd secure-vault
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your values (see Environment Variables section below)
bash generate-certs.sh     # Generate SSL certificate
npm run dev
```

The server will:
- Auto-generate RSA keys (`config/private.pem`, `config/public.pem`)
- Start HTTPS on https://localhost:5000
- Start HTTP (MITM demo) on http://localhost:5001

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open https://localhost:5173 (accept the certificate warning)

---

## ⚙️ Environment Variables

Create `backend/.env` based on `.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/secure_vault
JWT_SECRET=your_super_secret_jwt_key_min_32_chars_here
JWT_EXPIRE=7d

# 32-byte hex key (64 hex chars) for AES-256
AES_ENCRYPTION_KEY=a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2

# Google OAuth (from console.cloud.google.com)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=https://localhost:5000/api/auth/google/callback
CLIENT_URL=https://localhost:5173
```

**Generate a secure AES key:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 🏗️ Project Structure

```
secure-vault/
├── backend/
│   ├── server.js              ← Entry point (HTTPS + security middleware)
│   ├── controllers/
│   │   ├── authController.js  ← Register, Login, 2FA, OAuth
│   │   ├── documentController.js ← Upload, Download, Verify, Delete
│   │   └── adminController.js ← User management
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── documentRoutes.js
│   │   └── adminRoutes.js
│   ├── middleware/
│   │   ├── auth.js            ← JWT protect + RBAC authorize()
│   │   ├── upload.js          ← Multer file validation
│   │   └── validation.js      ← Password policy + XSS sanitization
│   ├── models/
│   │   ├── User.js            ← User schema with bcrypt hook
│   │   └── Document.js        ← Document schema with encryption fields
│   ├── services/
│   │   └── cryptoService.js   ← AES-256, SHA-256, RSA signatures
│   ├── config/
│   │   ├── database.js        ← MongoDB connection
│   │   └── passport.js        ← JWT + Google OAuth strategies
│   ├── utils/
│   │   └── jwt.js             ← Token generation and verification
│   ├── certs/                 ← SSL certificate (generated)
│   ├── uploads/               ← Encrypted files storage
│   ├── generate-certs.sh      ← SSL certificate generator
│   └── .env.example
│
└── frontend/
    └── src/
        ├── App.jsx            ← Router + protected route guards
        ├── context/AuthContext.jsx
        ├── services/api.js    ← Axios with JWT interceptor
        ├── layouts/DashboardLayout.jsx
        └── pages/
            ├── LandingPage.jsx
            ├── LoginPage.jsx      ← Email/password + Google + 2FA
            ├── RegisterPage.jsx   ← With real-time password checker
            ├── Dashboard.jsx
            ├── UploadPage.jsx     ← Drag-and-drop upload
            ├── DocumentsPage.jsx  ← With hash/signature viewer
            ├── VerifyPage.jsx     ← Integrity verification (Manager+)
            ├── AdminPanel.jsx     ← User management (Admin only)
            ├── TwoFASetup.jsx     ← QR code 2FA setup
            ├── OAuthCallback.jsx
            ├── UnauthorizedPage.jsx
            └── NotFoundPage.jsx
```

---

## 👥 User Roles

| Role | Permissions |
|---|---|
| **User** | Upload, view, download, delete own documents |
| **Manager** | All user permissions + verify any document's integrity |
| **Admin** | All manager permissions + manage users + change roles |

**First Admin Setup** — Register normally, then run in MongoDB:
```js
db.users.updateOne({ email: "admin@youremail.com" }, { $set: { role: "admin" } })
```

---

## 📡 API Endpoints

### Auth (`/api/auth`)
| Method | Path | Description |
|---|---|---|
| POST | `/register` | Create account |
| POST | `/login` | Login (returns JWT or 2FA challenge) |
| POST | `/verify-2fa` | Submit OTP, receive JWT |
| GET | `/google` | Google OAuth redirect |
| GET | `/me` | Current user (JWT required) |
| POST | `/setup-2fa` | Generate QR code (JWT required) |
| POST | `/enable-2fa` | Activate 2FA (JWT required) |

### Documents (`/api/documents`)
| Method | Path | Description |
|---|---|---|
| POST | `/upload` | Encrypt, hash, sign, store |
| GET | `/` | List documents |
| GET | `/:id/download` | Decrypt and download |
| POST | `/:id/verify` | Integrity check (Manager+) |
| DELETE | `/:id` | Delete |

### Admin (`/api/admin`) — Admin role only
| Method | Path | Description |
|---|---|---|
| GET | `/stats` | System statistics |
| GET | `/users` | List all users |
| PATCH | `/users/:id/role` | Change role |
| DELETE | `/users/:id` | Delete user |

---

## 🔬 Wireshark MITM Demonstration

1. Open Wireshark → select loopback interface (`lo` on Linux, `Loopback` on macOS)
2. **HTTP (Insecure):** Filter `tcp.port == 5001` → POST to `http://localhost:5001/api/auth/login` → Follow TCP Stream → **credentials visible in plain text**
3. **HTTPS (Secure):** Filter `tcp.port == 5000` → Same login → Follow TLS Stream → **all data encrypted**

---

## 🎨 UI Design

- **Colors:** Soft ivory, muted coral, deep royal blue, warm orange, gradient lavender
- **Typography:** Poppins (headings), Inter (body), Playfair Display (hero)
- **Style:** Premium SaaS glassmorphism with smooth Framer Motion animations
- **Theme:** Modern, elegant — NOT the typical dark cybersecurity aesthetic
