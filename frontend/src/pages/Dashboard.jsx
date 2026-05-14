// pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { canManageUsersAndRoles, canVerifyDocuments } from '../utils/rbac';
import api from '../services/api';
import { RiUploadCloudLine, RiFileList3Line, RiShieldCheckLine, RiAdminLine, RiArrowRightLine, RiLockLine } from 'react-icons/ri';

const StatCard = ({ label, value, icon: Icon, color, delay }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
    className="card hover:shadow-lg hover:shadow-royal/10 transition-all duration-300">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-400 font-inter">{label}</p>
        <p className="font-poppins font-bold text-3xl text-gray-800 mt-1">{value ?? '—'}</p>
      </div>
      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center shadow-lg`}>
        <Icon className="text-white text-2xl" />
      </div>
    </div>
  </motion.div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [docs, setDocs] = useState([]);

  useEffect(() => {
    api.get('/documents').then(r => setDocs(r.data.documents || [])).catch(() => {});
    if (canManageUsersAndRoles(user?.role)) {
      api.get('/admin/stats').then(r => setStats(r.data.stats)).catch(() => {});
    }
  }, [user]);

  const docListLabel = canVerifyDocuments(user?.role) ? 'All Documents' : 'My Documents';
  const docListDesc = canVerifyDocuments(user?.role) ? 'Browse every vault file you can review' : 'View and manage your files';

  const roleCards = [
    { label: docListLabel, value: docs.length, icon: RiFileList3Line, color: 'from-royal to-lavender', delay: 0.1, show: true },
    { label: 'Verified', value: docs.filter(d => d.verificationStatus === 'verified').length, icon: RiShieldCheckLine, color: 'from-emerald-400 to-teal-500', delay: 0.2, show: true },
    { label: 'Pending Review', value: docs.filter(d => d.verificationStatus === 'pending').length, icon: RiLockLine, color: 'from-warmOrange to-coral', delay: 0.3, show: true },
    { label: 'Total Users', value: stats?.totalUsers, icon: RiAdminLine, color: 'from-lavender to-coral', delay: 0.4, show: canManageUsersAndRoles(user?.role) },
  ];

  const quickLinks = [
    { to: '/dashboard/upload', label: 'Upload Document', desc: 'Encrypt & store a new document', icon: RiUploadCloudLine, color: 'bg-royal/8 text-royal hover:bg-royal/12' },
    { to: '/dashboard/documents', label: docListLabel, desc: docListDesc, icon: RiFileList3Line, color: 'bg-coral/8 text-coral hover:bg-coral/12' },
    ...(canVerifyDocuments(user?.role) ? [{ to: '/dashboard/verify', label: 'Verify Documents', desc: 'Review integrity and signatures', icon: RiShieldCheckLine, color: 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' }] : []),
    ...(canManageUsersAndRoles(user?.role) ? [{ to: '/dashboard/admin', label: 'Admin Panel', desc: 'Manage users & roles', icon: RiAdminLine, color: 'bg-lavender/15 text-purple-700 hover:bg-lavender/25' }] : []),
  ];

  return (
    <div>
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-poppins font-bold text-3xl text-gray-900">
          Good day, <span className="text-transparent bg-clip-text bg-gradient-to-r from-royal to-lavender">{user?.name?.split(' ')[0]}</span> 👋
        </h1>
        <p className="text-gray-400 mt-1 font-inter text-sm">Here's an overview of your secure vault.</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {roleCards.filter(c => c.show).map(c => <StatCard key={c.label} {...c} />)}
      </div>

      {/* Quick actions */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mb-8">
        <h2 className="font-poppins font-semibold text-lg text-gray-700 mb-4">Quick Actions</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickLinks.map(({ to, label, desc, icon: Icon, color }) => (
            <Link key={to} to={to}
              className={`card flex items-center gap-4 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 group`}>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${color} transition-colors`}>
                <Icon className="text-xl" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-poppins font-semibold text-sm text-gray-800">{label}</p>
                <p className="text-xs text-gray-400 font-inter mt-0.5 truncate">{desc}</p>
              </div>
              <RiArrowRightLine className="text-gray-300 group-hover:text-gray-500 flex-shrink-0 transition-colors" />
            </Link>
          ))}
        </div>
      </motion.div>

      {/* Recent documents */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-poppins font-semibold text-lg text-gray-700">Recent Documents</h2>
          <Link to="/dashboard/documents" className="text-sm text-royal hover:underline font-inter">View all →</Link>
        </div>
        <div className="card overflow-hidden">
          {docs.length === 0 ? (
            <div className="text-center py-12">
              <RiFileList3Line className="text-5xl text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 font-inter text-sm">No documents yet.</p>
              <Link to="/dashboard/upload" className="btn-primary text-sm mt-4 inline-flex">Upload your first document</Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {docs.slice(0, 5).map(doc => (
                <div key={doc.id} className="flex items-center gap-4 py-3 px-1 hover:bg-royal/3 rounded-xl transition-colors">
                  <div className="w-9 h-9 rounded-xl bg-royal/8 flex items-center justify-center flex-shrink-0">
                    <RiFileList3Line className="text-royal" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-inter font-medium text-sm text-gray-800 truncate">{doc.originalName}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{new Date(doc.uploadDate).toLocaleDateString()}</p>
                  </div>
                  <span className={`badge-${doc.verificationStatus} flex-shrink-0`}>{doc.verificationStatus}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
