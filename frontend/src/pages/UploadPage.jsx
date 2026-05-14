// pages/UploadPage.jsx
import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import toast from 'react-hot-toast';
import { RiUploadCloudLine, RiFileLine, RiCloseLine, RiShieldCheckLine, RiLockLine, RiCheckLine } from 'react-icons/ri';

const ALLOWED_EXTS = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif';

export default function UploadPage() {
  const navigate = useNavigate();
  const fileRef = useRef();
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState('');
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFile = (f) => {
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) { toast.error('File too large. Max 10MB.'); return; }
    setFile(f);
    setResult(null);
  };

  const handleDrop = (e) => {
    e.preventDefault(); setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { toast.error('Please select a file'); return; }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('document', file);
      fd.append('description', description);
      const { data } = await api.post('/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(data.document);
      toast.success('Document uploaded and encrypted!');
      setFile(null);
      setDescription('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const fmt = (bytes) => bytes < 1024 * 1024 ? `${(bytes/1024).toFixed(1)} KB` : `${(bytes/1024/1024).toFixed(1)} MB`;

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-poppins font-bold text-3xl text-gray-900">Upload Document</h1>
        <p className="text-gray-400 mt-1 font-inter text-sm">Your file will be encrypted with AES-256 and digitally signed.</p>
      </motion.div>

      {/* Security info */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
        className="grid grid-cols-3 gap-3 mb-6">
        {[
          { icon: RiLockLine, label: 'AES-256 Encrypted', color: 'text-royal' },
          { icon: RiShieldCheckLine, label: 'RSA Signed', color: 'text-emerald-600' },
          { icon: RiCheckLine, label: 'SHA-256 Hashed', color: 'text-purple-600' },
        ].map(({ icon: Icon, label, color }) => (
          <div key={label} className="card text-center py-3">
            <Icon className={`text-2xl mx-auto mb-1 ${color}`} />
            <p className="text-xs font-inter text-gray-500">{label}</p>
          </div>
        ))}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <form onSubmit={handleSubmit} className="card space-y-5">
          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current.click()}
            className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-200 ${
              dragging ? 'border-royal bg-royal/5 scale-[1.01]' : file ? 'border-emerald-300 bg-emerald-50/50' : 'border-royal/25 hover:border-royal/50 hover:bg-royal/3'
            }`}
          >
            <input ref={fileRef} type="file" accept={ALLOWED_EXTS} className="hidden" onChange={e => handleFile(e.target.files[0])} />
            <AnimatePresence mode="wait">
              {file ? (
                <motion.div key="file" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                  <RiFileLine className="text-5xl text-emerald-500 mx-auto mb-3" />
                  <p className="font-poppins font-semibold text-gray-800">{file.name}</p>
                  <p className="text-sm text-gray-400 mt-1">{fmt(file.size)}</p>
                  <button type="button" onClick={e => { e.stopPropagation(); setFile(null); }}
                    className="mt-3 inline-flex items-center gap-1 text-xs text-red-400 hover:text-red-600 font-inter">
                    <RiCloseLine /> Remove
                  </button>
                </motion.div>
              ) : (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <RiUploadCloudLine className="text-5xl text-royal/40 mx-auto mb-3" />
                  <p className="font-poppins font-semibold text-gray-600">Drop your file here</p>
                  <p className="text-sm text-gray-400 mt-1">or click to browse</p>
                  <p className="text-xs text-gray-300 mt-3">PDF, DOC, XLS, PPT, TXT, Images — max 10MB</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5 font-inter">Description (optional)</label>
            <textarea className="input-field resize-none" rows={2} placeholder="Brief description of this document…"
              value={description} onChange={e => setDescription(e.target.value)} />
          </div>

          <button type="submit" disabled={loading || !file} className="btn-primary w-full">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Encrypting & uploading…
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <RiUploadCloudLine className="text-lg" /> Upload Securely
              </span>
            )}
          </button>
        </form>
      </motion.div>

      {/* Upload result */}
      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mt-6 card border border-emerald-200 bg-emerald-50/50">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center">
                <RiCheckLine className="text-white text-xl" />
              </div>
              <div>
                <p className="font-poppins font-semibold text-emerald-700">Upload Successful!</p>
                <p className="text-xs text-emerald-500 font-inter">Encrypted, hashed, and signed</p>
              </div>
            </div>
            <div className="space-y-2 text-xs font-mono bg-white/70 rounded-xl p-4">
              <div><span className="text-gray-400">File: </span><span className="text-gray-700">{result.originalName}</span></div>
              <div><span className="text-gray-400">SHA-256: </span><span className="text-gray-700 break-all">{result.hash}</span></div>
              <div><span className="text-gray-400">Status: </span><span className="badge-pending">pending verification</span></div>
            </div>
            <button onClick={() => navigate('/dashboard/documents')} className="btn-ghost w-full mt-4 text-sm">
              View My Documents →
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
