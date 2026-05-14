// pages/AdminPanel.jsx
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { RiAdminLine, RiUserLine, RiShieldLine, RiDeleteBin6Line, RiToggleLine, RiToggleFill } from 'react-icons/ri';

const roles = ['user', 'manager', 'admin'];

export default function AdminPanel() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/admin/users'), api.get('/admin/stats')])
      .then(([u, s]) => { setUsers(u.data.users || []); setStats(s.data.stats); })
      .catch(() => toast.error('Failed to load admin data'))
      .finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (userId, role) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/role`, { role });
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, role } : u));
      toast.success(`Role updated to ${role}`);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleToggleStatus = async (userId) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/status`);
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, isActive: data.isActive } : u));
      toast.success(data.message);
    } catch { toast.error('Failed to update status'); }
  };

  const handleDelete = async (userId, name) => {
    if (!window.confirm(`Delete user "${name}"? All their documents will also be deleted.`)) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      setUsers(prev => prev.filter(u => u._id !== userId));
      toast.success('User deleted');
    } catch { toast.error('Failed to delete user'); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-royal border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-poppins font-bold text-3xl text-gray-900">Admin Panel</h1>
        <p className="text-gray-400 mt-1 font-inter text-sm">Manage users, roles, and system access.</p>
      </motion.div>

      {/* Stats */}
      {stats && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Users', value: stats.totalUsers, color: 'from-royal to-lavender' },
            { label: 'Total Documents', value: stats.totalDocuments, color: 'from-coral to-warmOrange' },
            { label: 'Admins', value: stats.roleBreakdown?.find(r => r._id === 'admin')?.count || 0, color: 'from-lavender to-coral' },
            { label: 'Managers', value: stats.roleBreakdown?.find(r => r._id === 'manager')?.count || 0, color: 'from-warmOrange to-royal' },
          ].map(({ label, value, color }, i) => (
            <motion.div key={label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="card text-center">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mx-auto mb-2`}>
                <RiAdminLine className="text-white" />
              </div>
              <p className="font-poppins font-bold text-2xl text-gray-800">{value}</p>
              <p className="text-xs text-gray-400 font-inter mt-0.5">{label}</p>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Users table */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="card overflow-hidden">
        <h2 className="font-poppins font-semibold text-lg text-gray-800 mb-5 flex items-center gap-2">
          <RiUserLine className="text-royal" /> All Users
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-inter">
            <thead>
              <tr className="border-b border-royal/10">
                <th className="text-left py-2 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">User</th>
                <th className="text-left py-2 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Role</th>
                <th className="text-left py-2 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Status</th>
                <th className="text-left py-2 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Provider</th>
                <th className="text-left py-2 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map(u => (
                <tr key={u._id} className="hover:bg-royal/2 transition-colors group">
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-royal/20 to-lavender/30 flex items-center justify-center text-royal font-bold text-xs flex-shrink-0">
                        {u.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800 flex items-center gap-1">
                          {u.name}
                          {u._id === me?._id && <span className="text-xs text-gray-300">(you)</span>}
                        </p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    {u._id === me?._id ? (
                      <span className="badge-admin capitalize">{u.role}</span>
                    ) : (
                      <select value={u.role} onChange={e => handleRoleChange(u._id, e.target.value)}
                        className="text-xs border border-royal/20 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-royal/20 cursor-pointer">
                        {roles.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="text-xs text-gray-400 capitalize">{u.oauthProvider || 'local'}</span>
                  </td>
                  <td className="py-3 px-3">
                    {u._id !== me?._id && (
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleToggleStatus(u._id)}
                          className="p-1.5 rounded-lg hover:bg-amber-50 text-gray-400 hover:text-amber-500 transition-colors" title="Toggle status">
                          {u.isActive ? <RiToggleFill className="text-emerald-500 text-lg" /> : <RiToggleLine className="text-lg" />}
                        </button>
                        <button onClick={() => handleDelete(u._id, u.name)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors" title="Delete user">
                          <RiDeleteBin6Line />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
