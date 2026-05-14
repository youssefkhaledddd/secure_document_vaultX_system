// pages/NotFoundPage.jsx
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RiFileUnknowLine } from 'react-icons/ri';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen gradient-mesh flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-md">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-royal to-lavender flex items-center justify-center mx-auto mb-6 shadow-2xl">
          <RiFileUnknowLine className="text-white text-4xl" />
        </div>
        <h1 className="font-poppins font-bold text-5xl text-gray-900 mb-3">404</h1>
        <h2 className="font-poppins font-semibold text-xl text-gray-700 mb-3">Page Not Found</h2>
        <p className="text-gray-400 font-inter text-sm mb-8">The page you're looking for doesn't exist or has been moved.</p>
        <div className="flex gap-3 justify-center">
          <Link to="/" className="btn-ghost text-sm">Go Home</Link>
          <Link to="/dashboard" className="btn-primary text-sm">Dashboard</Link>
        </div>
      </motion.div>
    </div>
  );
}
