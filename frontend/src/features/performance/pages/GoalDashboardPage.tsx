import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Target, CheckCircle2, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { mockGoals } from '@/services/mockData';
import { useUIStore } from '@/stores/uiStore';

const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.07 } } };
const iv = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const statusConfig: Record<string, { color: string; bg: string; badgeClass: string; icon: React.ElementType }> = {
  'not-started': { color: '#64748b', bg: 'rgba(100,116,139,0.12)', badgeClass: 'badge-neutral', icon: Clock },
  'in-progress': { color: '#4F46E5', bg: 'rgba(79,70,229,0.12)', badgeClass: 'badge-info', icon: TrendingUp },
  'completed': { color: '#10B981', bg: 'rgba(16,185,129,0.12)', badgeClass: 'badge-success', icon: CheckCircle2 },
  'cancelled': { color: '#EF4444', bg: 'rgba(239,68,68,0.12)', badgeClass: 'badge-danger', icon: AlertCircle },
};

export default function GoalDashboardPage() {
  const { addToast } = useUIStore();
  const [filter, setFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Technical', priority: 'medium', targetDate: '' });

  const stats = {
    total: mockGoals.length,
    completed: mockGoals.filter((g) => g.status === 'completed').length,
    inProgress: mockGoals.filter((g) => g.status === 'in-progress').length,
    notStarted: mockGoals.filter((g) => g.status === 'not-started').length,
  };

  const avgProgress = Math.round(mockGoals.reduce((s, g) => s + g.progress, 0) / mockGoals.length);

  const filtered = filter === 'all' ? mockGoals : mockGoals.filter((g) => g.status === filter);

  return (
    <motion.div variants={cv} initial="hidden" animate="visible">
      <motion.div variants={iv} className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Performance Goals</h1>
          <p className="page-subtitle">Track and manage your OKRs & KPIs</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary"><Plus size={14} /> Add Goal</button>
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Goals', value: stats.total, color: '#4F46E5', bg: 'rgba(79,70,229,0.12)' },
          { label: 'Completed', value: stats.completed, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
          { label: 'In Progress', value: stats.inProgress, color: '#06B6D4', bg: 'rgba(6,182,212,0.12)' },
          { label: 'Avg Progress', value: `${avgProgress}%`, color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
        ].map((s) => (
          <div key={s.label} className="glass-card stat-card">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: s.bg }}>
              <Target size={18} style={{ color: s.color }} />
            </div>
            <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{s.value}</div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{s.label}</div>
          </div>
        ))}
      </motion.div>

      <motion.div variants={iv} className="flex gap-2 mb-4 flex-wrap">
        {['all', 'in-progress', 'not-started', 'completed'].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium capitalize transition-all"
                  style={{
                    background: filter === f ? 'linear-gradient(135deg, #4F46E5, #7C3AED)' : 'var(--border-color)',
                    color: filter === f ? 'white' : 'var(--text-secondary)',
                  }}>
            {f.replace(/-/g, ' ')}
          </button>
        ))}
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((goal, i) => {
          const config = statusConfig[goal.status] ?? statusConfig['not-started'];
          const StatusIcon = config.icon;
          return (
            <motion.div key={goal.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                        className="glass-card p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: config.bg }}>
                  <StatusIcon size={16} style={{ color: config.color }} />
                </div>
                <div className="flex gap-1.5">
                  <span className={`badge-${goal.priority === 'high' ? 'danger' : goal.priority === 'medium' ? 'warning' : 'neutral'} text-[9px]`}>
                    {goal.priority}
                  </span>
                  <span className={`${config.badgeClass} text-[9px]`}>{goal.status.replace(/-/g, ' ')}</span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>{goal.title}</h3>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{goal.category}</p>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span style={{ color: 'var(--text-secondary)' }}>Progress</span>
                  <span className="font-bold" style={{ color: '#4F46E5' }}>{goal.progress}%</span>
                </div>
                <div className="h-2 rounded-full" style={{ background: 'rgba(99,102,241,0.1)' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${goal.progress}%` }}
                    transition={{ duration: 0.8, delay: i * 0.05 }}
                    className="h-full rounded-full"
                    style={{ background: goal.progress === 100 ? '#10B981' : 'linear-gradient(90deg, #4F46E5, #8B5CF6)' }}
                  />
                </div>
              </div>

              <div className="flex justify-between text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                <span>Due: {goal.targetDate}</span>
                <button className="font-medium hover:text-indigo-400 transition-colors" style={{ color: '#4F46E5' }}>Update</button>
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </motion.div>
  );
}
