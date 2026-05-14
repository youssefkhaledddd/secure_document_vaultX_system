// pages/OAuthCallback.jsx
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function OAuthCallback() {
  const [params] = useSearchParams();
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const token = params.get('token');
    if (!token) { navigate('/login'); return; }
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    api.get('/auth/me')
      .then(res => {
        login(token, res.data.user);
        toast.success(`Welcome, ${res.data.user.name}!`);
        navigate('/dashboard');
      })
      .catch(() => { toast.error('OAuth failed'); navigate('/login'); });
  }, []);

  return (
    <div className="min-h-screen gradient-mesh flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-royal border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="font-inter text-gray-500">Completing sign-in…</p>
      </div>
    </div>
  );
}
