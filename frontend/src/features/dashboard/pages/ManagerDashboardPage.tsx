import { motion } from 'framer-motion';
import { DollarSign, Percent, ShieldCheck, FileCheck, ArrowUpRight, TrendingUp, HelpCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend, Cell, PieChart, Pie } from 'recharts';
import { Link, useNavigate } from 'react-router-dom';
import { mockEmployees } from '@/services/mockData';
import { formatCurrency } from '@/lib/utils';

const payrollTrend = [
  { month: 'Jan', basic: 1450000, deductions: 250000, net: 1200000 },
  { month: 'Feb', basic: 1480000, deductions: 260000, net: 1220000 },
  { month: 'Mar', basic: 1510000, deductions: 270000, net: 1240000 },
  { month: 'Apr', basic: 1520000, deductions: 275000, net: 1245000 },
  { month: 'May', basic: 1560000, deductions: 290000, net: 1270000 },
  { month: 'Jun', basic: 1680000, deductions: 320000, net: 1360000 },
];

const clientPayrollStatus = [
  { client: 'CNH Industrial', status: 'Completed', amount: 485000, employees: 231 },
  { client: 'Lava International', status: 'Completed', amount: 590000, employees: 298 },
  { client: 'ITC Limited', status: 'Pending Approval', amount: 320000, employees: 175 },
  { client: 'UEL Electronics', status: 'Draft', amount: 185000, employees: 88 },
];

const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.07 } } };
const iv = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

export default function ManagerDashboardPage() {
  const navigate = useNavigate();

  // Dynamic calculations
  const totalAssociatesCount = mockEmployees.filter(e => e.role !== 'superadmin').length;
  
  // Approximate calculations
  const totalJuneGross = mockEmployees.reduce((sum, e) => sum + (e.salary / 12), 0);
  const totalJunePF = mockEmployees.reduce((sum, e) => sum + ((e.salary / 12) * 0.12), 0);
  const totalJuneESIC = mockEmployees.reduce((sum, e) => sum + ((e.salary / 12) * 0.0075), 0);
  
  const payrollStats = [
    { label: 'Jun Gross Payroll', value: formatCurrency(Math.round(totalJuneGross)), icon: DollarSign, color: '#4F46E5', bg: 'rgba(79,70,229,0.12)' },
    { label: 'PF Pool Deposits', value: formatCurrency(Math.round(totalJunePF)), icon: Percent, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
    { label: 'ESIC Contributions', value: formatCurrency(Math.round(totalJuneESIC)), icon: ShieldCheck, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
    { label: 'Processed Accounts', value: `${totalAssociatesCount} Active`, icon: FileCheck, color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
  ];

  // Group payroll costs by client
  const clientCosts = mockEmployees.reduce((acc, emp) => {
    if (emp.role === 'superadmin') return acc;
    const clientName = emp.client || 'Internal';
    acc[clientName] = (acc[clientName] || 0) + (emp.salary / 12);
    return acc;
  }, {} as Record<string, number>);

  const clientCostsData = Object.entries(clientCosts).map(([name, cost], idx) => ({
    name,
    cost: Math.round(cost),
    color: ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#06B6D4', '#8B5CF6'][idx % 6]
  }));

  return (
    <motion.div variants={cv} initial="hidden" animate="visible">
      {/* Header */}
      <motion.div variants={iv} className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Payroll Dashboard</h1>
          <p className="page-subtitle">Salary processing, statutory declarations, and plant disbursements</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/payroll')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 transition-colors"
          >
            Config Components
          </button>
          <button
            onClick={() => navigate('/payroll/processing')}
            className="btn-primary flex items-center gap-2 text-xs font-semibold px-4 py-2"
          >
            Process Pay Cycle
          </button>
        </div>
      </motion.div>

      {/* KPI Stats */}
      <motion.div variants={iv} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {payrollStats.map((s) => (
          <div key={s.label} className="glass-card stat-card">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: s.bg }}>
              <s.icon size={20} style={{ color: s.color }} />
            </div>
            <div className="text-xl font-bold mb-0.5" style={{ color: 'var(--text-primary)' }}>{s.value}</div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{s.label}</div>
          </div>
        ))}
      </motion.div>

      {/* Charts Panel */}
      <motion.div variants={iv} className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Cost Trend Line Chart */}
        <div className="glass-card p-6 lg:col-span-2">
          <h2 className="text-sm font-bold text-slate-200 mb-5">Statutory & Gross Trends</h2>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={payrollTrend} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => [`₹${(Number(value) / 100000).toFixed(2)}L`]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="basic" stroke="#4F46E5" strokeWidth={2} name="Gross Payroll" activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="net" stroke="#10B981" strokeWidth={2} name="Net Disbursements" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Cost per Client */}
        <div className="glass-card p-6">
          <h2 className="text-sm font-bold text-slate-200 mb-5">Client-wise Cost (Jun)</h2>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={clientCostsData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString()}`]} />
              <Bar dataKey="cost" fill="#4F46E5" radius={[4, 4, 0, 0]} name="Salary Cost">
                {clientCostsData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 flex flex-col gap-1.5 max-h-[100px] overflow-y-auto pr-1">
            {clientCostsData.map((c) => (
              <div key={c.name} className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-semibold truncate max-w-[140px]">{c.name}</span>
                <span className="font-bold text-slate-300">₹{c.cost.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Client Payroll Tracker List */}
      <motion.div variants={iv} className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-800 bg-slate-900/10">
          <h2 className="text-sm font-bold text-slate-200">June 2025 Client Plant Statuses</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Client Name</th>
                <th>Employee Count</th>
                <th>Estimated Monthly CTC</th>
                <th>Pay Process Status</th>
              </tr>
            </thead>
            <tbody>
              {clientPayrollStatus.map((c) => (
                <tr key={c.client}>
                  <td className="text-xs font-bold text-slate-300">{c.client}</td>
                  <td className="text-xs font-mono text-slate-400">{c.employees} workers</td>
                  <td className="text-xs font-bold text-slate-300">₹{c.amount.toLocaleString()}</td>
                  <td>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                      c.status === 'Completed' ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/30' :
                      c.status === 'Pending Approval' ? 'bg-indigo-950/40 text-indigo-400 border-indigo-900/30' :
                      'bg-slate-800 text-slate-400 border-slate-700'
                    }`}>
                      {c.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}
