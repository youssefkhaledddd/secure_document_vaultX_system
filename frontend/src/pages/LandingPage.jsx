// pages/LandingPage.jsx
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { RiShieldCheckLine, RiLockLine, RiFileShieldLine, RiKey2Line, RiArrowRightLine, RiGithubLine } from 'react-icons/ri';

const features = [
  { icon: RiLockLine, title: 'AES-256 Encryption', desc: 'Every uploaded document is encrypted with military-grade AES-256-CBC before storage.', color: 'from-royal to-lavender' },
  { icon: RiShieldCheckLine, title: 'Digital Signatures', desc: 'RSA digital signatures and SHA-256 hashing guarantee document authenticity and integrity.', color: 'from-coral to-warmOrange' },
  { icon: RiKey2Line, title: 'JWT + OAuth + 2FA', desc: 'Multi-layer authentication: JWT tokens, Google OAuth, and TOTP two-factor authentication.', color: 'from-lavender to-coral' },
  { icon: RiFileShieldLine, title: 'Role-Based Access', desc: 'Granular RBAC with Admin, Manager, and User roles to control document access.', color: 'from-warmOrange to-royal' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen gradient-mesh font-inter overflow-hidden">
      {/* Floating background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="animate-float absolute top-20 left-10 w-72 h-72 rounded-full bg-lavender/10 blur-3xl" />
        <div className="animate-float-delayed absolute bottom-20 right-10 w-96 h-96 rounded-full bg-coral/8 blur-3xl" />
        <div className="animate-float absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-royal/6 blur-3xl" />
      </div>

      {/* Navbar */}
      <nav className="relative z-10 glass border-b border-white/50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-royal to-lavender flex items-center justify-center shadow-lg">
              <RiLockLine className="text-white text-lg" />
            </div>
            <span className="font-poppins font-bold text-royal text-xl">SecureVault</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-ghost py-2 px-5 text-sm">Sign In</Link>
            <Link to="/register" className="btn-primary py-2 px-5 text-sm">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pt-24 pb-20 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <span className="inline-flex items-center gap-2 bg-royal/8 border border-royal/20 text-royal text-sm font-medium px-4 py-2 rounded-full font-inter mb-6">
            <RiShieldCheckLine /> Enterprise-Grade Document Security
          </span>
          <h1 className="font-playfair text-5xl md:text-7xl font-bold text-gray-900 leading-tight mb-6">
            Your Documents,<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-royal via-lavender to-coral">
              Fortified.
            </span>
          </h1>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto mb-10 font-inter leading-relaxed">
            A secure enterprise platform featuring AES-256 encryption, RSA digital signatures,
            JWT authentication, OAuth, 2FA, and RBAC — built for the modern age.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link to="/register" className="btn-primary text-base px-8 py-3.5 flex items-center gap-2">
              Start for Free <RiArrowRightLine />
            </Link>
            <Link to="/login" className="btn-ghost text-base px-8 py-3.5">Sign In</Link>
          </div>
        </motion.div>

        {/* Stats row */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6 }}
          className="mt-16 grid grid-cols-3 gap-6 max-w-xl mx-auto">
          {[['AES-256', 'Encryption'], ['RSA-2048', 'Signatures'], ['TOTP', '2FA Auth']].map(([val, lbl]) => (
            <div key={lbl} className="card text-center py-4">
              <div className="font-poppins font-bold text-royal text-xl">{val}</div>
              <div className="text-xs text-gray-400 mt-1">{lbl}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
        <motion.h2 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          className="font-poppins font-bold text-3xl text-center text-gray-800 mb-12">
          Security at Every Layer
        </motion.h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }} viewport={{ once: true }}
              className="card group hover:shadow-xl hover:shadow-royal/10 transition-all duration-300 hover:-translate-y-1">
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                <f.icon className="text-white text-2xl" />
              </div>
              <h3 className="font-poppins font-semibold text-gray-800 mb-2">{f.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-royal/10 py-8 text-center text-sm text-gray-400 font-inter">
        <p>© 2024 SecureVault — Secure Document Vault System</p>
        <p className="mt-1 text-xs">Built with React, Node.js, MongoDB, AES-256, RSA &amp; JWT</p>
      </footer>
    </div>
  );
}
