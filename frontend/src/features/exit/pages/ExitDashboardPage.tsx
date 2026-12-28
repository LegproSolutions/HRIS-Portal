import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { LogOut, Users, CheckCircle2, Clock, TrendingDown } from 'lucide-react';
import { mockExits } from '@/services/mockData';
import { getInitials, getAvatarBg } from '@/lib/utils';

const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.07 } } };
const iv = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const exitTypeColors: Record<string, string> = {
  voluntary: 'badge-warning',
  involuntary: 'badge-danger',
  retirement: 'badge-neutral',
  'contract-end': 'badge-info',
};

export default function ExitDashboardPage() {
  const stats = [
    { label: 'Total Exits', value: mockExits.length, icon: Users, color: '#4F46E5', bg: 'rgba(79,70,229,0.12)' },
    { label: 'In Progress', value: mockExits.filter((e) => e.status === 'in-progress').length, icon: Clock, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
    { label: 'Completed', value: mockExits.filter((e) => e.status === 'completed').length, icon: CheckCircle2, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
    { label: 'Attrition Rate', value: '4.9%', icon: TrendingDown, color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
  ];

  return (
    <motion.div variants={cv} initial="hidden" animate="visible">
      <motion.div variants={iv} className="page-header">
        <h1 className="page-title">Exit Management</h1>
        <p className="page-subtitle">Manage employee separations and offboarding</p>
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => (
          <div key={s.label} className="glass-card stat-card">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: s.bg }}>
              <s.icon size={16} style={{ color: s.color }} />
            </div>
            <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{s.value}</div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{s.label}</div>
          </div>
        ))}
      </motion.div>

      <motion.div variants={iv} className="glass-card overflow-hidden">
        <div className="p-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Exit Requests</h2>
        </div>
        <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
          {mockExits.map((ex, i) => (
            <motion.div key={ex.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                        className="flex items-center gap-4 px-4 py-4 hover:bg-black/5 transition-colors">
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                   style={{ background: getAvatarBg(ex.employeeName) }}>
                {getInitials(ex.employeeName)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{ex.employeeName}</span>
                  <span className={exitTypeColors[ex.exitType] ?? 'badge-neutral'}>{ex.exitType}</span>
                </div>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {ex.designation} · {ex.department} · LWD: {ex.lastWorkingDay}
                </p>
                <p className="text-[10px] mt-1" style={{ color: 'var(--text-secondary)' }}>Reason: {ex.reason}</p>
              </div>

              <div className="hidden sm:block w-32">
                <div className="flex justify-between text-[10px] mb-1" style={{ color: 'var(--text-secondary)' }}>
                  <span>Clearance</span>
                  <span>{ex.clearanceProgress}%</span>
                </div>
                <div className="h-1.5 rounded-full" style={{ background: 'rgba(99,102,241,0.1)' }}>
                  <div className="h-full rounded-full" style={{
                    width: `${ex.clearanceProgress}%`,
                    background: ex.clearanceProgress === 100 ? '#10B981' : 'linear-gradient(90deg, #4F46E5, #8B5CF6)',
                  }} />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`badge-${ex.status === 'completed' ? 'success' : ex.status === 'in-progress' ? 'warning' : 'info'}`}>
                  {ex.status}
                </span>
                <Link to={`/exit/clearance/${ex.id}`}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium"
                      style={{ background: 'rgba(79,70,229,0.08)', color: '#4F46E5' }}>
                  Clearance
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
