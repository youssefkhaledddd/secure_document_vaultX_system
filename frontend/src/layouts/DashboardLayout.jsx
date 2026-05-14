// layouts/DashboardLayout.jsx
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { canVerifyDocuments } from '../utils/rbac';
import toast from 'react-hot-toast';
import {
  RiDashboardLine, RiUploadCloudLine, RiFileList3Line,
  RiShieldCheckLine, RiAdminLine, RiLogoutBoxRLine,
  RiMenuLine, RiCloseLine, RiQrCodeLine, RiLockLine,
} from 'react-icons/ri';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: RiDashboardLine, end: true, roles: ['user','manager','admin'] },
  { path: '/dashboard/upload', label: 'Upload Document', icon: RiUploadCloudLine, roles: ['user','manager','admin'] },
  { path: '/dashboard/documents', label: 'My Documents', labelReviewer: 'All Documents', icon: RiFileList3Line, roles: ['user','manager','admin'] },
  { path: '/dashboard/verify', label: 'Verify Documents', icon: RiShieldCheckLine, roles: ['manager','admin'] },
  { path: '/dashboard/admin', label: 'Admin Panel', icon: RiAdminLine, roles: ['admin'] },
  { path: '/dashboard/2fa-setup', label: '2FA Settings', icon: RiQrCodeLine, roles: ['user','manager','admin'] },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  const roleClass = { admin: 'badge-admin', manager: 'badge-manager', user: 'badge-user' };

  const Sidebar = ({ mobile = false }) => (
    <aside className={`${mobile ? 'w-72' : 'w-64'} h-full flex flex-col glass border-r border-white/60`}>
      {/* Logo */}
      <div className="p-6 border-b border-royal/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-royal to-lavender flex items-center justify-center shadow-lg">
            <RiLockLine className="text-white text-lg" />
          </div>
          <div>
            <h1 className="font-poppins font-bold text-royal text-lg leading-none">SecureVault</h1>
            <p className="text-xs text-gray-400 font-inter mt-0.5">Document Security</p>
          </div>
        </div>
      </div>

      {/* User info */}
      <div className="px-5 py-4 border-b border-royal/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-coral to-warmOrange flex items-center justify-center text-white font-poppins font-bold text-sm shadow-md">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-poppins font-semibold text-sm text-gray-800 truncate">{user?.name}</p>
            <span className={`${roleClass[user?.role]} capitalize`}>{user?.role}</span>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems
          .filter(item => item.roles.includes(user?.role))
          .map(({ path, label, labelReviewer, icon: Icon, end }) => {
            const displayLabel =
              labelReviewer && canVerifyDocuments(user?.role) ? labelReviewer : label;
            return (
            <NavLink
              key={path}
              to={path}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-xl font-inter text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-royal text-white shadow-md shadow-royal/20'
                    : 'text-gray-600 hover:bg-royal/8 hover:text-royal'
                }`
              }
            >
              <Icon className="text-lg flex-shrink-0" />
              {displayLabel}
            </NavLink>
            );
          })}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-royal/10">
        <button onClick={handleLogout} className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-sm font-medium font-inter text-gray-500 hover:bg-red-50 hover:text-red-500 transition-all duration-150">
          <RiLogoutBoxRLine className="text-lg" />
          Sign Out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen gradient-mesh flex">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
            <motion.div initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed left-0 top-0 h-full z-50 lg:hidden">
              <Sidebar mobile />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (mobile) */}
        <header className="lg:hidden glass border-b border-white/60 px-4 py-3 flex items-center gap-3 sticky top-0 z-30">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-royal/10 text-royal">
            <RiMenuLine className="text-xl" />
          </button>
          <span className="font-poppins font-bold text-royal">SecureVault</span>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6 lg:p-8 overflow-auto">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
