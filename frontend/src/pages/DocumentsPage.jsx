// pages/DocumentsPage.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { canDeleteDocument, canVerifyDocuments } from '../utils/rbac';
import { RiFileList3Line, RiDownloadLine, RiDeleteBin6Line, RiSearchLine, RiInformationLine } from 'react-icons/ri';

const statusBadge = (s) => <span className={`badge-${s} capitalize`}>{s}</span>;

const fmt = (bytes) => bytes < 1024*1024 ? `${(bytes/1024).toFixed(1)} KB` : `${(bytes/1024/1024).toFixed(1)} MB`;

export default function DocumentsPage() {
  const { user } = useAuth();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    api.get('/documents')
      .then(r => setDocs(r.data.documents || []))
      .catch(() => toast.error('Failed to load documents'))
      .finally(() => setLoading(false));
  }, []);

  const handleDownload = async (doc) => {
    try {
      const res = await api.get(`/documents/${doc.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url; a.download = doc.originalName; a.click();
      URL.revokeObjectURL(url);
      toast.success('Download started');
    } catch { toast.error('Download failed'); }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.originalName}"? This cannot be undone.`)) return;
    setDeleting(doc.id);
    try {
      await api.delete(`/documents/${doc.id}`);
      setDocs(prev => prev.filter(d => d.id !== doc.id));
      toast.success('Document deleted');
      if (selected?.id === doc.id) setSelected(null);
    } catch { toast.error('Delete failed'); }
    finally { setDeleting(null); }
  };

  const filtered = docs.filter(d => d.originalName.toLowerCase().includes(search.toLowerCase()));

  const isReviewer = canVerifyDocuments(user?.role);
  const pageTitle = isReviewer ? 'Documents' : 'My Documents';
  const pageSubtitle = isReviewer
    ? `${docs.length} document${docs.length !== 1 ? 's' : ''} across the vault (review & verify)`
    : `${docs.length} document${docs.length !== 1 ? 's' : ''} in your vault`;

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-royal border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div>
          <h1 className="font-poppins font-bold text-3xl text-gray-900">{pageTitle}</h1>
          <p className="text-gray-400 text-sm mt-1 font-inter">{pageSubtitle}</p>
        </div>
        <div className="relative">
          <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input-field pl-9 w-56 text-sm py-2" placeholder="Search documents…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </motion.div>

      {filtered.length === 0 ? (
        <div className="card text-center py-16">
          <RiFileList3Line className="text-5xl text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 font-inter">{search ? 'No documents match your search.' : 'No documents yet.'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((doc, i) => (
            <motion.div key={doc.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="card hover:shadow-lg hover:shadow-royal/8 transition-all duration-200 group">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-royal/8 flex items-center justify-center flex-shrink-0 group-hover:bg-royal/12 transition-colors">
                  <RiFileList3Line className="text-royal" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-inter font-medium text-sm text-gray-800 truncate">{doc.originalName}</p>
                    {statusBadge(doc.verificationStatus)}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-400 font-inter flex-wrap">
                    <span>{fmt(doc.size)}</span>
                    <span>·</span>
                    <span>{new Date(doc.uploadDate).toLocaleDateString()}</span>
                    {doc.owner?.name && doc.owner.name !== user?.name && (
                      <><span>·</span><span>by {doc.owner.name}</span></>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={() => setSelected(selected?.id === doc.id ? null : doc)}
                    className="p-2 rounded-lg hover:bg-royal/8 text-gray-400 hover:text-royal transition-colors" title="Details">
                    <RiInformationLine />
                  </button>
                  <button onClick={() => handleDownload(doc)}
                    className="p-2 rounded-lg hover:bg-royal/8 text-gray-400 hover:text-royal transition-colors" title="Download">
                    <RiDownloadLine />
                  </button>
                  {(canDeleteDocument(user?.role, user?.id, doc.owner?._id ?? doc.owner?.id)) && (
                    <button onClick={() => handleDelete(doc)} disabled={deleting === doc.id}
                      className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors" title="Delete">
                      <RiDeleteBin6Line />
                    </button>
                  )}
                </div>
              </div>

              {/* Expandable details */}
              <AnimatePresence>
                {selected?.id === doc.id && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="mt-4 pt-4 border-t border-royal/10">
                    <div className="grid sm:grid-cols-2 gap-3 text-xs font-mono">
                      <div className="bg-gray-50 rounded-xl p-3">
                        <p className="text-gray-400 font-sans font-medium mb-1">SHA-256 Hash</p>
                        <p className="text-gray-700 break-all">{doc.hash}</p>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <p className="text-gray-400 font-sans font-medium mb-1">RSA Signature (preview)</p>
                        <p className="text-gray-700 break-all">{doc.digitalSignature?.substring(0, 80)}…</p>
                      </div>
                    </div>
                    {doc.metadata?.description && (
                      <p className="mt-3 text-sm text-gray-500 font-inter">{doc.metadata.description}</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
