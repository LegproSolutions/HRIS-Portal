import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Lock, Check, X, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { authService } from '@/services/authService';

export default function ForceChangePasswordPage() {
  const { user, login } = useAuthStore();
  const { addToast } = useUIStore();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Password requirements checks
  const isExactly8 = password.length === 8;
  const match = password === confirmPassword && password.length > 0;
  const isPasswordValid = isExactly8;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPasswordValid) {
      setError('Password must be exactly 8 characters.');
      return;
    }
    if (!match) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await authService.changePassword(password);
      
      // Update local storage/state with mustChangePassword = false
      if (user) {
        const updatedUser = { ...user, mustChangePassword: false };
        // Save back in store
        useAuthStore.setState({ user: updatedUser });
      }

      addToast({
        title: 'Success',
        description: 'Password changed successfully. Redirecting...',
        variant: 'success',
      });

      setIsLoading(false);
      navigate('/dashboard');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to update password. Please try again.');
      setIsLoading(false);
    }
  };

  const inputBase = `w-full px-3 py-2.5 rounded-xl text-sm transition-all outline-none placeholder-slate-500`;
  const inputStyle = {
    background: 'rgba(15,23,42,0.6)',
    border: '1px solid rgba(99,102,241,0.2)',
    color: '#f1f5f9',
  };

  const Requirement = ({ met, text }: { met: boolean; text: string }) => (
    <div className="flex items-center gap-2 text-xs transition-colors duration-200">
      {met ? (
        <Check size={14} className="text-emerald-400 shrink-0" />
      ) : (
        <X size={14} className="text-slate-500 shrink-0" />
      )}
      <span className={met ? 'text-emerald-400 font-medium' : 'text-slate-400'}>{text}</span>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-12 relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md glass-card p-8 rounded-3xl relative z-10 border border-slate-800 bg-slate-900/60 backdrop-blur-xl shadow-2xl"
      >
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-indigo-500/20 text-indigo-400">
            <Lock size={22} />
          </div>
          <h2 className="text-xl font-bold text-slate-100 mb-2">Change Password Required</h2>
          <p className="text-xs text-slate-400 leading-relaxed px-4">
            For security reasons, you must update your temporary password before accessing the dashboard.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <X size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              New Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                className={inputBase}
                style={inputStyle}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Confirm Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className={inputBase}
              style={inputStyle}
              required
            />
          </div>

          {/* Requirements Check List */}
          <div className="p-4 rounded-2xl bg-slate-950/40 border border-slate-800/60 space-y-2 mt-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Password Requirements</h4>
            <Requirement met={isExactly8} text="Must be exactly 8 characters long" />
            <Requirement met={match} text="Passwords match" />
          </div>

          <button
            type="submit"
            disabled={isLoading || !isPasswordValid || !match}
            className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white transition-all bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 disabled:opacity-40 disabled:pointer-events-none mt-6 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
          >
            {isLoading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              'Update Password & Continue'
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
