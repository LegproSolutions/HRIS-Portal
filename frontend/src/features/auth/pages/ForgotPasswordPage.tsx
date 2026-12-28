import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '@/services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'Could not send reset instructions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-4">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
             style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)' }}>
          <CheckCircle2 size={32} style={{ color: '#10B981' }} />
        </div>
        <h2 className="text-lg font-bold mb-2" style={{ color: '#f1f5f9' }}>Check your inbox</h2>
        <p className="text-sm mb-6" style={{ color: '#94a3b8' }}>
          If an account exists for <strong className="text-indigo-300">{email}</strong>, password reset instructions will be sent. The link expires in one hour.
        </p>
        <Link to="/login" className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: '#818cf8' }}>
          <ArrowLeft size={14} /> Back to login
        </Link>
      </motion.div>
    );
  }

  return (
    <div>
      <Link to="/login" className="inline-flex items-center gap-1.5 text-xs mb-6" style={{ color: '#64748b' }}>
        <ArrowLeft size={12} /> Back to login
      </Link>
      <h1 className="text-xl font-bold mb-1" style={{ color: '#f1f5f9' }}>Forgot password?</h1>
      <p className="text-sm mb-6" style={{ color: '#94a3b8' }}>Enter your email and we'll send a reset link</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: '#94a3b8' }}>Email Address</label>
          <div className="relative">
            <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#64748b' }} />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@legpro.com"
              required
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none"
              style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(99,102,241,0.2)', color: '#f1f5f9' }}
            />
          </div>
        </div>
        {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white"
          style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)', boxShadow: '0 4px 16px rgba(79,70,229,0.4)' }}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : 'Send Reset Link'}
        </motion.button>
      </form>
    </div>
  );
}
