import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, Legend } from 'recharts';
import { DollarSign, TrendingUp, Users } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

const monthly = [
  { month: 'Jan', cost: 4850000, benefits: 490000, bonus: 0 },
  { month: 'Feb', cost: 4920000, benefits: 500000, bonus: 0 },
  { month: 'Mar', cost: 4980000, benefits: 510000, bonus: 250000 },
  { month: 'Apr', cost: 5020000, benefits: 520000, bonus: 0 },
  { month: 'May', cost: 5120000, benefits: 530000, bonus: 0 },
  { month: 'Jun', cost: 5250000, benefits: 540000, bonus: 500000 },
];

const deptCost = [
  { dept: 'Engineering', cost: 2100000 },
  { dept: 'Product', cost: 720000 },
  { dept: 'Sales', cost: 680000 },
  { dept: 'Design', cost: 550000 },
  { dept: 'Marketing', cost: 480000 },
  { dept: 'Finance', cost: 420000 },
  { dept: 'HR', cost: 300000 },
];

const iv = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };
const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } };

export default function PayrollCostTrendPage() {
  const totalH1 = monthly.reduce((s, d) => s + d.cost, 0);
  const lastMonth = monthly[monthly.length - 1].cost;
  const prevMonth = monthly[monthly.length - 2].cost;
  const momChange = (((lastMonth - prevMonth) / prevMonth) * 100).toFixed(1);

  return (
    <motion.div variants={cv} initial="hidden" animate="visible">
      <motion.div variants={iv} className="page-header">
        <h1 className="page-title">Payroll Cost Analytics</h1>
        <p className="page-subtitle">H1 2025 payroll expense overview</p>
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'H1 Total Payroll', value: formatCurrency(totalH1), icon: DollarSign, color: '#4F46E5', bg: 'rgba(79,70,229,0.12)' },
          { label: 'June Payroll', value: formatCurrency(lastMonth), icon: DollarSign, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
          { label: 'MoM Change', value: `+${momChange}%`, icon: TrendingUp, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
        ].map((s) => (
          <div key={s.label} className="glass-card stat-card">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: s.bg }}>
              <s.icon size={16} style={{ color: s.color }} />
            </div>
            <div className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{s.value}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{s.label}</div>
          </div>
        ))}
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Monthly Payroll Cost Trend</h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={monthly} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000000).toFixed(1)}M`} />
              <Tooltip formatter={(v: any) => formatCurrency(v)} />
              <Area type="monotone" dataKey="cost" stroke="#4F46E5" fill="url(#costGrad)" strokeWidth={2} name="Payroll Cost" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Cost Breakdown (Jun 2025)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthly.slice(-3)} barSize={28} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 1000000).toFixed(1)}M`} />
              <Tooltip formatter={(v: any) => formatCurrency(v)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="cost" fill="#4F46E5" radius={[4, 4, 0, 0]} name="Base Pay" />
              <Bar dataKey="benefits" fill="#8B5CF6" radius={[4, 4, 0, 0]} name="Benefits" />
              <Bar dataKey="bonus" fill="#F59E0B" radius={[4, 4, 0, 0]} name="Bonus" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Payroll Cost by Department (June 2025)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {deptCost.map((d) => (
              <div key={d.dept} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(99,102,241,0.04)', border: '1px solid rgba(99,102,241,0.08)' }}>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(79,70,229,0.1)' }}>
                  <Users size={14} style={{ color: '#4F46E5' }} />
                </div>
                <div>
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{d.dept}</p>
                  <p className="text-sm font-bold" style={{ color: '#4F46E5' }}>{formatCurrency(d.cost)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
