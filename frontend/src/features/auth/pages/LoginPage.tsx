import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { isAxiosError } from 'axios';
import {
  Eye, EyeOff, Mail, Lock, ArrowRight, Loader2,
  Building2, Shield, AlertCircle,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useClientStore } from '@/stores/clientStore';
import { authService } from '@/services/authService';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});
type LoginForm = z.infer<typeof loginSchema>;

type LoginTab = 'legpro' | 'client';

export default function LoginPage() {
  const { login } = useAuthStore();
  const { loginAsClient } = useClientStore();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<LoginTab>('legpro');
  const [loginError, setLoginError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const switchTab = (tab: LoginTab) => {
    setActiveTab(tab);
    setLoginError(null);
    reset();
  };

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    setLoginError(null);

    try {
      const response = await authService.login(data.email.trim(), data.password.trim());
      
      login(response.user, response.accessToken);

      if (response.user.role === 'client_admin' && response.user.assignedClientId) {
        loginAsClient(response.user.assignedClientId);
      }

      setIsLoading(false);
      navigate('/dashboard');
    } catch (err: unknown) {
      console.error('Login error:', err);
      const message = isAxiosError<{ message?: string }>(err)
        ? err.response?.data?.message || (
          err.request
            ? 'Unable to reach the sign-in server. Please try again shortly.'
            : 'Unable to sign in. Please try again.'
        )
        : 'Unable to sign in. Please try again.';
      setLoginError(message);
      setIsLoading(false);
    }
  };

  const inputBase = `w-full px-3 py-2.5 rounded-xl text-sm transition-all outline-none placeholder-slate-500`;
  const inputStyle = {
    background: 'rgba(15,23,42,0.6)',
    border: '1px solid rgba(99,102,241,0.2)',
    color: '#f1f5f9',
  };

  return (
    <div>
      {/* ── Tab Toggle ─────────────────────────────────────────────────── */}
      <div className="flex rounded-xl overflow-hidden mb-6 p-0.5" style={{ background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(99,102,241,0.15)' }}>
        {(['legpro', 'client'] as LoginTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => switchTab(tab)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all"
            style={
              activeTab === tab
                ? { background: tab === 'client' ? 'linear-gradient(135deg, #0891b2, #0e7490)' : 'linear-gradient(135deg, #4F46E5, #7C3AED)', color: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }
                : { color: '#64748b' }
            }
          >
            {tab === 'legpro' ? <Shield size={12} /> : <Building2 size={12} />}
            {tab === 'legpro' ? 'LEGPRO Login' : 'Client Portal'}
          </button>
        ))}
      </div>

      {/* ── Tab description ────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.18 }}
        >
          {activeTab === 'legpro' ? (
            <>
              <h1 className="text-xl font-bold mb-1" style={{ color: '#f1f5f9' }}>Welcome back</h1>
              <p className="text-sm mb-6" style={{ color: '#94a3b8' }}>Sign in to your LEGPRO account</p>
            </>
          ) : (
            <>
              <h1 className="text-xl font-bold mb-1" style={{ color: '#f1f5f9' }}>Client Portal</h1>
              <p className="text-sm mb-6" style={{ color: '#94a3b8' }}>Sign in with your client-specific credentials to manage your workforce</p>
            </>
          )}

          {/* ── Form ─────────────────────────────────────────────────── */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Error banner */}
            <AnimatePresence>
              {loginError && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-start gap-2 px-3 py-2.5 rounded-xl text-xs"
                  style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' }}
                >
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  <span>{loginError}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Email */}
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#94a3b8' }}>Email Address</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#64748b' }} />
                <input
                  {...register('email')}
                  type="email"
                  placeholder={activeTab === 'client' ? 'yourname@client-portal.com' : 'you@legpro.com'}
                  className={`${inputBase} pl-10 pr-4`}
                  style={{ ...inputStyle, borderColor: errors.email ? '#ef4444' : undefined }}
                  onFocus={(e) => { e.target.style.borderColor = activeTab === 'client' ? '#0891b2' : '#4F46E5'; e.target.style.boxShadow = `0 0 0 3px ${activeTab === 'client' ? 'rgba(8,145,178,0.1)' : 'rgba(79,70,229,0.1)'}`; }}
                  onBlur={(e) => { e.target.style.borderColor = errors.email ? '#ef4444' : 'rgba(99,102,241,0.2)'; e.target.style.boxShadow = 'none'; }}
                />
              </div>
              {errors.email && <p className="text-xs mt-1 text-red-400">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: '#94a3b8' }}>Password</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#64748b' }} />
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className={`${inputBase} pl-10 pr-10`}
                  style={{ ...inputStyle, borderColor: errors.password ? '#ef4444' : undefined }}
                  onFocus={(e) => { e.target.style.borderColor = activeTab === 'client' ? '#0891b2' : '#4F46E5'; e.target.style.boxShadow = `0 0 0 3px ${activeTab === 'client' ? 'rgba(8,145,178,0.1)' : 'rgba(79,70,229,0.1)'}`; }}
                  onBlur={(e) => { e.target.style.borderColor = errors.password ? '#ef4444' : 'rgba(99,102,241,0.2)'; e.target.style.boxShadow = 'none'; }}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: '#64748b' }}>
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && <p className="text-xs mt-1 text-red-400">{errors.password.message}</p>}
            </div>

            {/* Remember / Forgot */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-3.5 h-3.5 rounded accent-indigo-500" />
                <span className="text-xs" style={{ color: '#64748b' }}>Remember me</span>
              </label>
              <Link to="/forgot-password" className="text-xs font-medium" style={{ color: activeTab === 'client' ? '#22d3ee' : '#818cf8' }}>
                Forgot password?
              </Link>
            </div>

            {/* Submit */}
            <motion.button
              type="submit"
              disabled={isLoading}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
              style={{
                background: activeTab === 'client'
                  ? 'linear-gradient(135deg, #0891b2, #0e7490)'
                  : 'linear-gradient(135deg, #4F46E5, #7C3AED)',
                boxShadow: activeTab === 'client'
                  ? '0 4px 16px rgba(8,145,178,0.4)'
                  : '0 4px 16px rgba(79,70,229,0.4)',
              }}
            >
              {isLoading
                ? <Loader2 size={16} className="animate-spin" />
                : <><span>{activeTab === 'client' ? 'Sign In to Client Portal' : 'Sign In'}</span><ArrowRight size={14} /></>
              }
            </motion.button>
          </form>

          {/* Client Portal Hint */}
          {activeTab === 'client' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4 p-3 rounded-xl text-xs"
              style={{ background: 'rgba(8,145,178,0.06)', border: '1px solid rgba(8,145,178,0.15)', color: '#94a3b8' }}
            >
              <p className="font-medium mb-1" style={{ color: '#22d3ee' }}>Client Portal Access</p>
              <p>Use your personal client portal credentials issued by LEGPRO. Each portal account is scoped to a specific client site.</p>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      <p className="text-center text-xs mt-4" style={{ color: '#475569' }}>
        Need help?{' '}
        <a href="mailto:support@legpro.com" className="font-medium" style={{ color: activeTab === 'client' ? '#22d3ee' : '#818cf8' }}>Contact Support</a>
      </p>
    </div>
  );
}
