// pages/VerifyPage.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import toast from 'react-hot-toast';
import { RiShieldCheckLine, RiShieldLine, RiAlertLine, RiFileList3Line, RiCheckLine, RiCloseLine } from 'react-icons/ri';

export default function VerifyPage() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(null);
  const [results, setResults] = useState({});

  useEffect(() => {
    api.get('/documents')
      .then(r => setDocs(r.data.documents || []))
      .catch(() => toast.error('Failed to load documents'))
      .finally(() => setLoading(false));
  }, []);

  const handleVerify = async (doc) => {
    setVerifying(doc.id);
    try {
      const { data } = await api.post(`/documents/${doc.id}/verify`);
      setResults(prev => ({ ...prev, [doc.id]: data.verification }));
      setDocs(prev => prev.map(d => d.id === doc.id ? { ...d, verificationStatus: data.verification.status } : d));
      if (data.verification.isIntact) toast.success('Document is authentic!');
      else toast.error('Document integrity check FAILED!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    } finally {
      setVerifying(null);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-royal border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-poppins font-bold text-3xl text-gray-900">Verify Documents</h1>
        <p className="text-gray-400 mt-1 font-inter text-sm">Re-compute SHA-256 hashes and validate RSA signatures to detect tampering.</p>
      </motion.div>

      {/* How it works */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
        className="card bg-royal/3 border border-royal/12 mb-6">
        <h3 className="font-poppins font-semibold text-royal mb-3 flex items-center gap-2"><RiShieldCheckLine /> How Verification Works</h3>
        <div className="grid sm:grid-cols-3 gap-3 text-sm font-inter text-gray-600">
          {[
            ['1. Decrypt', 'The encrypted file is decrypted using the stored AES-256 key and IV.'],
            ['2. Re-Hash', 'A fresh SHA-256 hash of the decrypted content is computed.'],
            ['3. Compare & Sign', 'The new hash is compared to the stored hash, and the RSA signature is verified.'],
          ].map(([step, desc]) => (
            <div key={step} className="bg-white/60 rounded-xl p-3">
              <p className="font-semibold text-royal text-xs mb-1">{step}</p>
              <p className="text-xs">{desc}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {docs.length === 0 ? (
        <div className="card text-center py-16">
          <RiFileList3Line className="text-5xl text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 font-inter">No documents available for verification.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {docs.map((doc, i) => {
            const result = results[doc.id];
            const status = doc.verificationStatus;
            return (
              <motion.div key={doc.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                className="card">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    status === 'verified' ? 'bg-emerald-100' : status === 'tampered' ? 'bg-red-100' : 'bg-amber-100'
                  }`}>
                    {status === 'verified' ? <RiShieldCheckLine className="text-emerald-600" /> :
                      status === 'tampered' ? <RiAlertLine className="text-red-500" /> :
                      <RiShieldLine className="text-amber-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-inter font-medium text-sm text-gray-800 truncate">{doc.originalName}</p>
                      <span className={`badge-${status} capitalize`}>{status}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5 font-inter">
                      Uploaded {new Date(doc.uploadDate).toLocaleDateString()}
                      {doc.owner?.name && ` · by ${doc.owner.name}`}
                    </p>
                  </div>
                  <button onClick={() => handleVerify(doc)} disabled={verifying === doc.id}
                    className="btn-primary text-sm py-2 px-4 flex-shrink-0">
                    {verifying === doc.id ? (
                      <span className="flex items-center gap-2"><span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> Verifying…</span>
                    ) : 'Verify'}
                  </button>
                </div>

                {/* Verification result */}
                <AnimatePresence>
                  {result && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                      className="mt-4 pt-4 border-t border-royal/10">
                      <div className={`rounded-xl p-4 ${result.isIntact ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
                        <div className="flex items-center gap-2 mb-3">
                          {result.isIntact
                            ? <RiCheckLine className="text-emerald-600 text-xl" />
                            : <RiCloseLine className="text-red-500 text-xl" />}
                          <p className={`font-poppins font-semibold text-sm ${result.isIntact ? 'text-emerald-700' : 'text-red-700'}`}>
                            {result.message}
                          </p>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-2 text-xs font-mono">
                          <div>
                            <p className="text-gray-500 font-sans mb-1">Hash Match</p>
                            <span className={`font-bold ${result.hashMatch ? 'text-emerald-600' : 'text-red-600'}`}>
                              {result.hashMatch ? '✓ Match' : '✗ Mismatch'}
                            </span>
                          </div>
                          <div>
                            <p className="text-gray-500 font-sans mb-1">Signature Valid</p>
                            <span className={`font-bold ${result.signatureValid ? 'text-emerald-600' : 'text-red-600'}`}>
                              {result.signatureValid ? '✓ Valid' : '✗ Invalid'}
                            </span>
                          </div>
                          <div className="sm:col-span-2">
                            <p className="text-gray-500 font-sans mb-1">Stored Hash</p>
                            <p className="text-gray-600 break-all">{result.storedHash}</p>
                          </div>
                          <div className="sm:col-span-2">
                            <p className="text-gray-500 font-sans mb-1">Current Hash</p>
                            <p className={`break-all ${result.hashMatch ? 'text-emerald-600' : 'text-red-600'}`}>{result.currentHash}</p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
