// pages/LoginPage.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import { RiLockLine, RiEyeLine, RiEyeOffLine, RiGoogleLine, RiShieldCheckLine } from 'react-icons/ri';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('login'); // 'login' | '2fa'
  const [tempUserId, setTempUserId] = useState(null);
  const [otp, setOtp] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      if (data.requiresTwoFactor) {
        setTempUserId(data.tempUserId);
        setStep('2fa');
        toast('Enter your 2FA code', { icon: '🔐' });
      } else {
        login(data.token, data.user);
        toast.success(`Welcome back, ${data.user.name}!`);
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-2fa', { userId: tempUserId, token: otp });
      login(data.token, data.user);
      toast.success('Authenticated successfully!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid 2FA code');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = `${import.meta.env.VITE_API_URL || 'https://localhost:5000'}/api/auth/google`;
  };

  return (
    <div className="min-h-screen gradient-mesh flex items-center justify-center p-4">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="animate-float absolute top-10 left-10 w-64 h-64 rounded-full bg-lavender/12 blur-3xl" />
        <div className="animate-float-delayed absolute bottom-10 right-10 w-80 h-80 rounded-full bg-coral/10 blur-3xl" />
      </div>

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-royal to-lavender flex items-center justify-center shadow-xl mx-auto mb-4">
            <RiLockLine className="text-white text-3xl" />
          </div>
          <h1 className="font-poppins font-bold text-2xl text-gray-900">
            {step === '2fa' ? 'Two-Factor Auth' : 'Welcome back'}
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            {step === '2fa' ? 'Enter the code from your authenticator app' : 'Sign in to SecureVault'}
          </p>
        </div>

        <div className="card shadow-2xl shadow-royal/8">
          {step === 'login' ? (
            <>
              {/* Google OAuth */}
              <button onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border-2 border-royal/15 bg-white/80 hover:bg-white hover:border-royal/30 transition-all font-inter font-medium text-gray-700 text-sm mb-5 shadow-sm">
                <RiGoogleLine className="text-red-500 text-lg" />
                Continue with Google
              </button>

              <div className="flex items-center gap-3 mb-5">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-xs text-gray-400 font-inter">or sign in with email</span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5 font-inter">Email</label>
                  <input type="email" className="input-field" placeholder="you@example.com"
                    value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5 font-inter">Password</label>
                  <div className="relative">
                    <input type={showPw ? 'text' : 'password'} className="input-field pr-10"
                      placeholder="Your password" value={form.password}
                      onChange={e => setForm({ ...form, password: e.target.value })} required />
                    <button type="button" onClick={() => setShowPw(!showPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showPw ? <RiEyeOffLine /> : <RiEyeLine />}
                    </button>
                  </div>
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
                  {loading ? <span className="flex items-center justify-center gap-2"><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Signing in…</span> : 'Sign In'}
                </button>
              </form>

              <p className="text-center text-sm text-gray-500 mt-5 font-inter">
                No account?{' '}
                <Link to="/register" className="text-royal font-semibold hover:underline">Create one</Link>
              </p>
            </>
          ) : (
            /* 2FA step */
            <form onSubmit={handleVerify2FA} className="space-y-5">
              <div className="text-center py-2">
                <RiShieldCheckLine className="text-5xl text-royal mx-auto mb-3" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5 font-inter">6-Digit Code</label>
                <input type="text" inputMode="numeric" maxLength={6} className="input-field text-center text-2xl tracking-widest font-poppins"
                  placeholder="000000" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} required />
              </div>
              <button type="submit" disabled={loading || otp.length !== 6} className="btn-primary w-full">
                {loading ? 'Verifying…' : 'Verify & Sign In'}
              </button>
              <button type="button" onClick={() => setStep('login')} className="w-full text-sm text-gray-400 hover:text-gray-600 font-inter">
                ← Back to login
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
