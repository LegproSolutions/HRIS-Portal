import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart, Bar } from 'recharts';
import { TrendingDown, AlertTriangle } from 'lucide-react';

const attritionData = [
  { month: 'Jan', rate: 3.2, voluntary: 4, involuntary: 1 },
  { month: 'Feb', rate: 2.8, voluntary: 3, involuntary: 0 },
  { month: 'Mar', rate: 4.1, voluntary: 5, involuntary: 2 },
  { month: 'Apr', rate: 3.5, voluntary: 4, involuntary: 1 },
  { month: 'May', rate: 5.2, voluntary: 7, involuntary: 2 },
  { month: 'Jun', rate: 4.9, voluntary: 6, involuntary: 1 },
];

const deptAttrition = [
  { dept: 'Engineering', rate: 7.2 },
  { dept: 'Sales', rate: 12.1 },
  { dept: 'Marketing', rate: 5.8 },
  { dept: 'Product', rate: 3.2 },
  { dept: 'Design', rate: 2.9 },
  { dept: 'HR', rate: 1.5 },
];

const exitReasons = [
  { reason: 'Better Opportunity', count: 14, color: '#4F46E5' },
  { reason: 'Work-Life Balance', count: 7, color: '#8B5CF6' },
  { reason: 'Personal Reasons', count: 6, color: '#06B6D4' },
  { reason: 'Relocation', count: 4, color: '#F59E0B' },
  { reason: 'Higher Studies', count: 3, color: '#10B981' },
];

const iv = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };
const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } };

export default function AttritionTrendPage() {
  const avgRate = (attritionData.reduce((s, d) => s + d.rate, 0) / attritionData.length).toFixed(1);
  const maxDept = deptAttrition.reduce((prev, curr) => curr.rate > prev.rate ? curr : prev);

  return (
    <motion.div variants={cv} initial="hidden" animate="visible">
      <motion.div variants={iv} className="page-header">
        <h1 className="page-title">Attrition Analytics</h1>
        <p className="page-subtitle">Monitor employee turnover and retention</p>
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Avg Attrition Rate', value: `${avgRate}%`, color: '#EF4444', bg: 'rgba(239,68,68,0.12)', icon: TrendingDown },
          { label: 'Total Exits (H1)', value: '27', color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', icon: AlertTriangle },
          { label: 'Highest Risk Dept.', value: maxDept.dept, color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)', icon: AlertTriangle },
        ].map((s) => (
          <div key={s.label} className="glass-card stat-card">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: s.bg }}>
              <s.icon size={16} style={{ color: s.color }} />
            </div>
            <div className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{s.label}</div>
          </div>
        ))}
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Monthly Attrition Rate (%)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={attritionData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} unit="%" />
              <Tooltip />
              <Line type="monotone" dataKey="rate" stroke="#EF4444" strokeWidth={2.5} dot={{ fill: '#EF4444', r: 4 }} name="Attrition %" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Attrition by Department (%)</h2>
          <div className="space-y-3">
            {deptAttrition.sort((a, b) => b.rate - a.rate).map((d) => (
              <div key={d.dept}>
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: 'var(--text-secondary)' }}>{d.dept}</span>
                  <span className="font-bold" style={{ color: d.rate > 8 ? '#EF4444' : d.rate > 5 ? '#F59E0B' : '#10B981' }}>{d.rate}%</span>
                </div>
                <div className="h-2 rounded-full" style={{ background: 'rgba(239,68,68,0.1)' }}>
                  <div className="h-full rounded-full transition-all"
                       style={{ width: `${(d.rate / 15) * 100}%`, background: d.rate > 8 ? '#EF4444' : d.rate > 5 ? '#F59E0B' : '#10B981' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Voluntary vs Involuntary</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={attritionData} barSize={16} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="voluntary" fill="#EF4444" radius={[4, 4, 0, 0]} name="Voluntary" />
              <Bar dataKey="involuntary" fill="#F59E0B" radius={[4, 4, 0, 0]} name="Involuntary" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Top Exit Reasons</h2>
          <div className="space-y-3">
            {exitReasons.map((r) => (
              <div key={r.reason}>
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: 'var(--text-secondary)' }}>{r.reason}</span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{r.count} employees</span>
                </div>
                <div className="h-2 rounded-full" style={{ background: 'rgba(99,102,241,0.1)' }}>
                  <div className="h-full rounded-full" style={{ width: `${(r.count / 15) * 100}%`, background: r.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
