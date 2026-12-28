import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts';
import { Clock, CheckCircle2, AlertTriangle, TrendingUp } from 'lucide-react';

const monthlyAtt = [
  { month: 'Jan', rate: 94.2, present: 178, absent: 12, late: 8 },
  { month: 'Feb', rate: 95.1, present: 182, absent: 9, late: 6 },
  { month: 'Mar', rate: 92.8, present: 175, absent: 15, late: 10 },
  { month: 'Apr', rate: 96.0, present: 185, absent: 8, late: 7 },
  { month: 'May', rate: 93.5, present: 181, absent: 14, late: 9 },
  { month: 'Jun', rate: 94.8, present: 183, absent: 11, late: 7 },
];

const statusBreakdown = [
  { name: 'Present', value: 83, color: '#10B981' },
  { name: 'Late', value: 7, color: '#F59E0B' },
  { name: 'On Leave', value: 6, color: '#8B5CF6' },
  { name: 'Absent', value: 4, color: '#EF4444' },
];

const iv = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };
const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } };

const RADIAN = Math.PI / 180;
const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight="bold">{`${(percent * 100).toFixed(0)}%`}</text>;
};

export default function AttendanceAnalyticsPage() {
  const avgRate = (monthlyAtt.reduce((s, d) => s + d.rate, 0) / monthlyAtt.length).toFixed(1);

  return (
    <motion.div variants={cv} initial="hidden" animate="visible">
      <motion.div variants={iv} className="page-header">
        <h1 className="page-title">Attendance Analytics</h1>
        <p className="page-subtitle">Workforce attendance insights — H1 2025</p>
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Avg Attendance Rate', value: `${avgRate}%`, icon: TrendingUp, color: '#4F46E5', bg: 'rgba(79,70,229,0.12)' },
          { label: 'Today Present', value: '183', icon: CheckCircle2, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
          { label: 'Today Absent', value: '11', icon: AlertTriangle, color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
          { label: 'Today Late', value: '7', icon: Clock, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
        ].map((s) => (
          <div key={s.label} className="glass-card stat-card">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: s.bg }}>
              <s.icon size={16} style={{ color: s.color }} />
            </div>
            <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{s.value}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{s.label}</div>
          </div>
        ))}
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="glass-card p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Monthly Attendance Rate (%)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={monthlyAtt} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} domain={[88, 100]} unit="%" />
              <Tooltip />
              <Line type="monotone" dataKey="rate" stroke="#4F46E5" strokeWidth={2.5} dot={{ fill: '#4F46E5', r: 4 }} name="Attendance %" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6 flex flex-col">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Today's Status</h2>
          <div className="flex-1 flex items-center justify-center">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={statusBreakdown} cx="50%" cy="50%" innerRadius={45} outerRadius={75}
                     paddingAngle={3} dataKey="value" labelLine={false} label={renderLabel}>
                  {statusBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6 lg:col-span-3">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Monthly Present / Absent / Late Breakdown</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={monthlyAtt} barSize={18} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="present" fill="#10B981" radius={[4, 4, 0, 0]} name="Present" />
              <Bar dataKey="late" fill="#F59E0B" radius={[4, 4, 0, 0]} name="Late" />
              <Bar dataKey="absent" fill="#EF4444" radius={[4, 4, 0, 0]} name="Absent" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    </motion.div>
  );
}
