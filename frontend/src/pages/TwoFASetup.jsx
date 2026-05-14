// pages/TwoFASetup.jsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { RiQrCodeLine, RiShieldCheckLine, RiShieldLine, RiCheckLine } from 'react-icons/ri';

export default function TwoFASetup() {
  const { user, setUser } = useAuth();
  const [step, setStep] = useState('info'); // info | qr | verify | done
  const [qrData, setQrData] = useState(null);
  const [secret, setSecret] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSetup = async () => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/setup-2fa');
      setQrData(data.qrCode);
      setSecret(data.secret);
      setStep('qr');
    } catch { toast.error('Failed to start 2FA setup'); }
    finally { setLoading(false); }
  };

  const handleEnable = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/enable-2fa', { token: otp });
      setUser(prev => ({ ...prev, twoFactorEnabled: true }));
      setStep('done');
      toast.success('2FA enabled successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid code');
    } finally { setLoading(false); }
  };

  const handleDisable = async () => {
    if (!window.confirm('Disable two-factor authentication? This will reduce your account security.')) return;
    setLoading(true);
    try {
      await api.post('/auth/disable-2fa');
      setUser(prev => ({ ...prev, twoFactorEnabled: false }));
      setStep('info');
      toast.success('2FA disabled');
    } catch { toast.error('Failed to disable 2FA'); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-lg mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-poppins font-bold text-3xl text-gray-900">Two-Factor Authentication</h1>
        <p className="text-gray-400 mt-1 font-inter text-sm">Add an extra layer of security with a TOTP authenticator app.</p>
      </motion.div>

      <div className="card">
        <AnimatePresence mode="wait">
          {/* Info / current status */}
          {step === 'info' && (
            <motion.div key="info" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className={`flex items-center gap-4 p-4 rounded-2xl mb-6 ${user?.twoFactorEnabled ? 'bg-emerald-50 border border-emerald-200' : 'bg-amber-50 border border-amber-200'}`}>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${user?.twoFactorEnabled ? 'bg-emerald-500' : 'bg-amber-400'}`}>
                  {user?.twoFactorEnabled ? <RiShieldCheckLine className="text-white text-2xl" /> : <RiShieldLine className="text-white text-2xl" />}
                </div>
                <div>
                  <p className="font-poppins font-semibold text-gray-800">
                    2FA is {user?.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                  </p>
                  <p className="text-sm font-inter text-gray-500 mt-0.5">
                    {user?.twoFactorEnabled
                      ? 'Your account is protected with two-factor authentication.'
                      : 'Enable 2FA to secure your account with Google Authenticator or Authy.'}
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-sm text-gray-500 font-inter mb-6">
                <p className="font-medium text-gray-700">How it works:</p>
                {['Install Google Authenticator or Authy on your phone.', 'Scan the QR code shown in the next step.', 'Enter the 6-digit code each time you sign in.'].map((t, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-royal/10 text-royal text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-semibold">{i+1}</span>
                    <span>{t}</span>
                  </div>
                ))}
              </div>

              {user?.twoFactorEnabled ? (
                <button onClick={handleDisable} disabled={loading} className="w-full py-3 px-4 rounded-xl border-2 border-red-200 text-red-500 font-poppins font-semibold text-sm hover:bg-red-50 transition-all">
                  {loading ? 'Disabling…' : 'Disable 2FA'}
                </button>
              ) : (
                <button onClick={handleSetup} disabled={loading} className="btn-primary w-full">
                  {loading ? 'Loading…' : 'Set Up 2FA'}
                </button>
              )}
            </motion.div>
          )}

          {/* QR code scan */}
          {step === 'qr' && (
            <motion.div key="qr" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
              <RiQrCodeLine className="text-5xl text-royal mx-auto mb-4" />
              <h2 className="font-poppins font-semibold text-lg text-gray-800 mb-2">Scan with your app</h2>
              <p className="text-sm text-gray-500 font-inter mb-6">Open Google Authenticator or Authy and scan this QR code.</p>
              {qrData && <img src={qrData} alt="2FA QR Code" className="mx-auto w-52 h-52 rounded-2xl border-4 border-royal/10 mb-5 shadow-lg" />}
              <div className="bg-gray-50 rounded-xl p-3 mb-6">
                <p className="text-xs text-gray-400 font-inter mb-1">Manual entry key:</p>
                <p className="font-mono text-xs text-gray-700 break-all select-all">{secret}</p>
              </div>
              <button onClick={() => setStep('verify')} className="btn-primary w-full">I've Scanned It →</button>
            </motion.div>
          )}

          {/* Verify OTP */}
          {step === 'verify' && (
            <motion.div key="verify" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <h2 className="font-poppins font-semibold text-lg text-gray-800 mb-2 text-center">Verify your code</h2>
              <p className="text-sm text-gray-500 font-inter text-center mb-6">Enter the 6-digit code from your authenticator app to confirm setup.</p>
              <form onSubmit={handleEnable} className="space-y-4">
                <input type="text" inputMode="numeric" maxLength={6} className="input-field text-center text-2xl tracking-widest font-poppins"
                  placeholder="000000" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} required />
                <button type="submit" disabled={loading || otp.length !== 6} className="btn-primary w-full">
                  {loading ? 'Verifying…' : 'Enable 2FA'}
                </button>
                <button type="button" onClick={() => setStep('qr')} className="w-full text-sm text-gray-400 hover:text-gray-600 font-inter">← Back</button>
              </form>
            </motion.div>
          )}

          {/* Done */}
          {step === 'done' && (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-4 shadow-xl">
                <RiCheckLine className="text-white text-3xl" />
              </div>
              <h2 className="font-poppins font-bold text-xl text-gray-800 mb-2">2FA Enabled!</h2>
              <p className="text-gray-500 font-inter text-sm mb-6">Your account is now protected with two-factor authentication.</p>
              <button onClick={() => setStep('info')} className="btn-ghost w-full text-sm">Back to Settings</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
