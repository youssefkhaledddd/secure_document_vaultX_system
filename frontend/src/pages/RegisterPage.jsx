// pages/RegisterPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import { RiLockLine, RiEyeLine, RiEyeOffLine, RiGoogleLine, RiCheckLine, RiCloseLine, RiArrowLeftLine } from 'react-icons/ri';

const checks = [
  { label: 'At least 8 characters', test: p => p.length >= 8 },
  { label: 'Uppercase letter', test: p => /[A-Z]/.test(p) },
  { label: 'Lowercase letter', test: p => /[a-z]/.test(p) },
  { label: 'Number', test: p => /[0-9]/.test(p) },
  { label: 'Special character (!@#$…)', test: p => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(p) },
];

const ROLE_OPTIONS = [
  {
    value: 'user',
    title: 'User',
    blurb: 'Upload and manage your own documents.',
  },
  {
    value: 'manager',
    title: 'Manager',
    blurb: 'User access plus verify integrity of any document.',
  },
  {
    value: 'admin',
    title: 'Admin',
    blurb: 'Full access including user and role management.',
  },
];

export default function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const failed = checks.filter(c => !c.test(form.password));
    if (failed.length) { toast.error('Password does not meet all requirements'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      login(data.token, data.user);
      toast.success('Account created! Welcome to SecureVault.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = `${import.meta.env.VITE_API_URL || 'https://localhost:5000'}/api/auth/google`;
  };

  const goToDetails = () => {
    if (!form.role) {
      toast.error('Please choose a role to continue.');
      return;
    }
    setStep(2);
  };

  return (
    <div className="min-h-screen gradient-mesh flex items-center justify-center p-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="animate-float absolute top-10 right-10 w-64 h-64 rounded-full bg-coral/10 blur-3xl" />
        <div className="animate-float-delayed absolute bottom-10 left-10 w-80 h-80 rounded-full bg-lavender/12 blur-3xl" />
      </div>

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-coral to-warmOrange flex items-center justify-center shadow-xl mx-auto mb-4">
            <RiLockLine className="text-white text-3xl" />
          </div>
          <h1 className="font-poppins font-bold text-2xl text-gray-900">Create an account</h1>
          <p className="text-gray-400 text-sm mt-1">
            {step === 1 ? 'Choose your role to get started' : 'Enter your details to finish signup'}
          </p>
        </div>

        <div className="card shadow-2xl shadow-royal/8">
          <AnimatePresence mode="wait">
            {step === 1 ? (
              <motion.div
                key="roles"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
              >
                {ROLE_OPTIONS.map((opt) => {
                  const selected = form.role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm({ ...form, role: opt.value })}
                      className={`w-full text-left rounded-xl border-2 px-4 py-3.5 transition-all font-inter ${
                        selected
                          ? 'border-royal bg-royal/5 shadow-md shadow-royal/10'
                          : 'border-gray-200 bg-white/80 hover:border-royal/25 hover:bg-white'
                      }`}
                    >
                      <div className="font-semibold text-gray-900">{opt.title}</div>
                      <div className="text-xs text-gray-500 mt-0.5 leading-snug">{opt.blurb}</div>
                    </button>
                  );
                })}

                <button type="button" onClick={goToDetails} className="btn-coral w-full mt-2">
                  Continue
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="details"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
              >
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 font-inter mb-4 -mt-1"
                >
                  <RiArrowLeftLine className="text-base" />
                  Change role
                </button>

                <p className="text-xs text-gray-500 font-inter mb-4">
                  Signing up as{' '}
                  <span className="font-semibold text-gray-800 capitalize">{form.role}</span>
                </p>

                <button onClick={handleGoogleLogin}
                  className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border-2 border-royal/15 bg-white/80 hover:bg-white hover:border-royal/30 transition-all font-inter font-medium text-gray-700 text-sm mb-5 shadow-sm">
                  <RiGoogleLine className="text-red-500 text-lg" />
                  Continue with Google
                </button>

                <div className="flex items-center gap-3 mb-5">
                  <div className="flex-1 h-px bg-gray-200" />
                  <span className="text-xs text-gray-400 font-inter">or register with email</span>
                  <div className="flex-1 h-px bg-gray-200" />
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 font-inter">Full Name</label>
                    <input type="text" className="input-field" placeholder="John Doe"
                      value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 font-inter">Email</label>
                    <input type="email" className="input-field" placeholder="you@example.com"
                      value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5 font-inter">Password</label>
                    <div className="relative">
                      <input type={showPw ? 'text' : 'password'} className="input-field pr-10"
                        placeholder="Create a strong password" value={form.password}
                        onChange={e => setForm({ ...form, password: e.target.value })} required />
                      <button type="button" onClick={() => setShowPw(!showPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                        {showPw ? <RiEyeOffLine /> : <RiEyeLine />}
                      </button>
                    </div>

                    {form.password && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                        className="mt-3 p-3 rounded-xl bg-gray-50 space-y-1.5">
                        {checks.map(c => (
                          <div key={c.label} className={`flex items-center gap-2 text-xs font-inter transition-colors ${c.test(form.password) ? 'text-emerald-600' : 'text-gray-400'}`}>
                            {c.test(form.password)
                              ? <RiCheckLine className="text-emerald-500 flex-shrink-0" />
                              : <RiCloseLine className="text-gray-300 flex-shrink-0" />}
                            {c.label}
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </div>

                  <button type="submit" disabled={loading} className="btn-coral w-full mt-2">
                    {loading ? <span className="flex items-center justify-center gap-2"><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Creating…</span> : 'Create Account'}
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-center text-sm text-gray-500 mt-5 font-inter">
            Already have an account?{' '}
            <Link to="/login" className="text-royal font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
