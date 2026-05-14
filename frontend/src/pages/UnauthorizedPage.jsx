// pages/UnauthorizedPage.jsx
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RiShieldLine } from 'react-icons/ri';

export function UnauthorizedPage() {
  return (
    <div className="min-h-screen gradient-mesh flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-md">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-coral to-warmOrange flex items-center justify-center mx-auto mb-6 shadow-2xl">
          <RiShieldLine className="text-white text-4xl" />
        </div>
        <h1 className="font-poppins font-bold text-4xl text-gray-900 mb-3">403</h1>
        <h2 className="font-poppins font-semibold text-xl text-gray-700 mb-3">Access Denied</h2>
        <p className="text-gray-400 font-inter text-sm mb-8">You don't have permission to access this page. Contact your administrator if you need access.</p>
        <Link to="/dashboard" className="btn-primary">Back to Dashboard</Link>
      </motion.div>
    </div>
  );
}

export default UnauthorizedPage;
