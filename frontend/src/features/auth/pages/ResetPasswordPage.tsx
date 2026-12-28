import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Eye, EyeOff, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '@/services/api';

export default function ResetPasswordPage() {
  const [token] = useState(() => new URLSearchParams(window.location.search).get('token') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (token) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError('This reset link is missing its token. Request a new link and try again.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'Could not reset your password. Request a new link and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-4">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
             style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)' }}>
          <CheckCircle2 size={32} style={{ color: '#10B981' }} />
        </div>
        <h2 className="text-lg font-bold mb-2" style={{ color: '#f1f5f9' }}>Password reset!</h2>
        <p className="text-sm" style={{ color: '#94a3b8' }}>Redirecting to login...</p>
      </motion.div>
    );
  }

  return (
    <div>
      <Link to="/login" className="inline-flex items-center gap-1.5 text-xs mb-6" style={{ color: '#64748b' }}>
        <ArrowLeft size={12} /> Back to login
      </Link>
      <h1 className="text-xl font-bold mb-1" style={{ color: '#f1f5f9' }}>Set new password</h1>
      <p className="text-sm mb-6" style={{ color: '#94a3b8' }}>Must be at least 8 characters</p>
      {!token && <p role="alert" className="text-xs text-red-400 mb-4">This reset link is missing its token. Request a new password reset link.</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        {[
          { label: 'New Password', value: password, setter: setPassword },
          { label: 'Confirm Password', value: confirm, setter: setConfirm },
        ].map((field) => (
          <div key={field.label}>
            <label className="block text-xs font-medium mb-1.5" style={{ color: '#94a3b8' }}>{field.label}</label>
            <div className="relative">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#64748b' }} />
              <input
                type={show ? 'text' : 'password'}
                value={field.value}
                onChange={(e) => field.setter(e.target.value)}
                required
                minLength={8}
                maxLength={128}
                className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(99,102,241,0.2)', color: '#f1f5f9' }}
              />
              <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: '#64748b' }}>
                {show ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        ))}
        {confirm && password !== confirm && (
          <p className="text-xs text-red-400">Passwords do not match</p>
        )}
        {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
        <motion.button
          type="submit"
          disabled={loading || !token || password !== confirm || password.length < 8 || password.length > 128}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)', boxShadow: '0 4px 16px rgba(79,70,229,0.4)' }}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : 'Reset Password'}
        </motion.button>
      </form>
    </div>
  );
}
