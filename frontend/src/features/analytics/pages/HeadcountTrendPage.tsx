import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { Users, TrendingUp, TrendingDown } from 'lucide-react';

const headcountData = [
  { month: 'Jan', total: 185, joined: 12, left: 5 },
  { month: 'Feb', total: 192, joined: 10, left: 3 },
  { month: 'Mar', total: 198, joined: 9, left: 3 },
  { month: 'Apr', total: 203, joined: 8, left: 3 },
  { month: 'May', total: 210, joined: 12, left: 5 },
  { month: 'Jun', total: 215, joined: 8, left: 3 },
];

const deptHeadcount = [
  { dept: 'Engineering', count: 85 },
  { dept: 'Product', count: 28 },
  { dept: 'Design', count: 22 },
  { dept: 'Marketing', count: 20 },
  { dept: 'HR', count: 15 },
  { dept: 'Finance', count: 18 },
  { dept: 'Sales', count: 27 },
];

const iv = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };
const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } };

export default function HeadcountTrendPage() {
  const currentTotal = headcountData[headcountData.length - 1].total;
  const prevTotal = headcountData[headcountData.length - 2].total;
  const growth = ((currentTotal - prevTotal) / prevTotal * 100).toFixed(1);

  return (
    <motion.div variants={cv} initial="hidden" animate="visible">
      <motion.div variants={iv} className="page-header">
        <h1 className="page-title">Headcount Analytics</h1>
        <p className="page-subtitle">Track workforce growth and composition</p>
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="glass-card stat-card">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: 'rgba(79,70,229,0.12)' }}>
            <Users size={16} style={{ color: '#4F46E5' }} />
          </div>
          <div className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{currentTotal}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Total Employees</div>
        </div>
        <div className="glass-card stat-card">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: 'rgba(16,185,129,0.12)' }}>
            <TrendingUp size={16} style={{ color: '#10B981' }} />
          </div>
          <div className="text-3xl font-bold text-emerald-500">+{growth}%</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>MoM Growth</div>
        </div>
        <div className="glass-card stat-card">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: 'rgba(245,158,11,0.12)' }}>
            <TrendingUp size={16} style={{ color: '#F59E0B' }} />
          </div>
          <div className="text-3xl font-bold" style={{ color: '#F59E0B' }}>59</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Net Hires (H1 2025)</div>
        </div>
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Headcount Trend (H1 2025)</h2>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={headcountData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="hcGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} domain={[160, 230]} />
              <Tooltip />
              <Area type="monotone" dataKey="total" stroke="#4F46E5" fill="url(#hcGrad)" strokeWidth={2} name="Total" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Headcount by Department</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={deptHeadcount} layout="vertical" barSize={14} margin={{ top: 0, right: 30, bottom: 0, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="dept" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={75} />
              <Tooltip />
              <Bar dataKey="count" fill="#4F46E5" radius={[0, 4, 4, 0]} name="Employees" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Monthly Joins vs Exits</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={headcountData} barSize={16} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="joined" fill="#10B981" radius={[4, 4, 0, 0]} name="Joined" />
              <Bar dataKey="left" fill="#EF4444" radius={[4, 4, 0, 0]} name="Left" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Employment Type Breakdown</h2>
          <div className="space-y-3">
            {[
              { label: 'Full-time', count: 172, pct: 80, color: '#4F46E5' },
              { label: 'Contract', count: 28, pct: 13, color: '#06B6D4' },
              { label: 'Part-time', count: 10, pct: 5, color: '#8B5CF6' },
              { label: 'Intern', count: 5, pct: 2, color: '#F59E0B' },
            ].map((e) => (
              <div key={e.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: 'var(--text-secondary)' }}>{e.label}</span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{e.count} ({e.pct}%)</span>
                </div>
                <div className="h-2 rounded-full" style={{ background: 'rgba(99,102,241,0.1)' }}>
                  <div className="h-full rounded-full" style={{ width: `${e.pct}%`, background: e.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
