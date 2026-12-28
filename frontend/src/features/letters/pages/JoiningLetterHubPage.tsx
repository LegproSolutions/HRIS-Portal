import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText, Users, Send, Clock, RefreshCw, CheckCircle,
  AlertCircle, Eye, Download, Search, ArrowLeft
} from 'lucide-react';
import { joiningLetterApi } from '@/services/letterService';
import { useUIStore } from '@/stores/uiStore';

const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.07 } } };
const iv = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } };

const statusBadge: Record<string, string> = {
  GENERATED: 'badge-info',
  SENT: 'badge-success',
  DRAFT: 'badge-neutral',
  FAILED: 'badge-error',
};

export default function JoiningLetterHubPage() {
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const [stats, setStats] = useState({ total: 0, generated: 0, sent: 0, pending: 0 });
  const [records, setRecords] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, r] = await Promise.all([
        joiningLetterApi.stats(),
        joiningLetterApi.list({
          status: statusFilter !== 'ALL' ? statusFilter : undefined,
          search: search || undefined,
        }),
      ]);
      setStats(s ?? { total: 0, generated: 0, sent: 0, pending: 0 });
      setRecords(Array.isArray(r) ? r : []);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSend = async (rec: any) => {
    try {
      await joiningLetterApi.send(rec.id);
      addToast({ title: `Joining letter marked as sent to ${rec.employeeEmail}`, variant: 'success' });
      loadData();
    } catch {
      addToast({ title: 'Failed to mark as sent', variant: 'error' });
    }
  };

  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');

  const statCards = [
    { label: 'Total Generated', value: stats.total, color: '#4F46E5', bg: 'rgba(79,70,229,0.1)', icon: FileText },
    { label: 'Sent to Employees', value: stats.sent, color: '#047857', bg: 'rgba(4,120,87,0.1)', icon: Send },
    { label: 'Awaiting Send', value: stats.generated, color: '#B45309', bg: 'rgba(180,83,9,0.1)', icon: Clock },
  ];

  return (
    <motion.div variants={cv} initial="hidden" animate="visible" className="flex flex-col gap-6">
      {/* Header */}
      <motion.div variants={iv} className="page-header flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm shadow-sm"
              style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)' }}>
              <Users size={16} />
            </span>
            Joining Letters
          </h1>
          <p className="page-subtitle">
            Auto-generated joining letters for employees who have completed onboarding
          </p>
        </div>
        <button onClick={loadData} className="p-2 rounded-xl hover:bg-amber-500/10 text-amber-600 dark:text-amber-400 transition-colors border" style={{ borderColor: 'var(--border-color)' }}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </motion.div>

      {/* Info Banner */}
      <motion.div variants={iv} className="glass-card p-4 rounded-2xl border-l-4 flex items-start gap-3 shadow-sm border"
        style={{ borderLeftColor: '#4F46E5', background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <CheckCircle size={18} className="mt-0.5 flex-shrink-0 text-indigo-600 dark:text-indigo-400" />
        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Automatic generation — </span>
          Joining letters are automatically generated when HR approves an onboarding application. No manual action required.
        </div>
      </motion.div>

      {/* Stat Cards */}
      <motion.div variants={iv} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statCards.map((c) => (
          <div key={c.label} className="glass-card p-4 rounded-2xl border shadow-sm flex items-center justify-between" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
            <div>
              <div className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>{c.label}</div>
              <div className="text-2xl font-black mt-1" style={{ color: c.color }}>{c.value}</div>
            </div>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: c.bg }}>
              <c.icon size={20} style={{ color: c.color }} />
            </div>
          </div>
        ))}
      </motion.div>

      {/* Filter & View Switcher Bar */}
      <motion.div variants={iv} className="glass-card p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 shadow-sm"
           style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Joining Letter Records</h2>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
            {records.length} {records.length === 1 ? 'Record' : 'Records'}
          </span>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search employee or email…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field text-xs pl-9 pr-3 py-1.5 w-52 font-semibold border rounded-xl"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="input-field text-xs px-3 py-1.5 font-semibold border rounded-xl"
            style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          >
            {['ALL', 'GENERATED', 'SENT', 'DRAFT', 'FAILED'].map(s => <option key={s}>{s}</option>)}
          </select>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-xl border" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
            <button
              onClick={() => setViewMode('card')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                viewMode === 'card'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Small Card Box View"
            >
              Card View
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                viewMode === 'table'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Table View"
            >
              Table View
            </button>
          </div>
        </div>
      </motion.div>

      {/* Main Content Area */}
      {loading ? (
        <div className="py-16 text-center text-xs flex justify-center items-center gap-2 font-medium" style={{ color: 'var(--text-muted)' }}>
          <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-amber-600" />
          Loading joining letters…
        </div>
      ) : records.length === 0 ? (
        <div className="p-12 glass-card rounded-2xl border text-center shadow-sm" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <Users size={36} className="mx-auto mb-3 opacity-30 text-amber-500" />
          <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>No joining letters generated yet</p>
          <p className="text-xs mt-1 font-medium" style={{ color: 'var(--text-secondary)' }}>
            Letters are auto-created when you approve an onboarding application
          </p>
          <button onClick={() => navigate('/onboarding/approvals')}
            className="mt-4 btn-primary text-xs flex items-center gap-2 mx-auto font-bold shadow-sm"
            style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)' }}>
            Go to Onboarding Approvals
          </button>
        </div>
      ) : viewMode === 'card' ? (
        /* Small Card Box Grid View */
        <motion.div variants={iv} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {records.map((r) => (
            <div
              key={r.id}
              className="p-4 rounded-2xl border flex flex-col justify-between gap-3 shadow-sm hover:shadow-md transition-all"
              style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
            >
              {/* Card Box Top */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 font-black text-sm shrink-0">
                    {r.employeeName ? r.employeeName.charAt(0).toUpperCase() : 'E'}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold truncate max-w-[150px]" style={{ color: 'var(--text-primary)' }} title={r.employeeName}>
                      {r.employeeName}
                    </h3>
                    <span className="text-[10px] block truncate max-w-[150px] font-medium" style={{ color: 'var(--text-secondary)' }} title={r.employeeEmail}>
                      {r.employeeEmail}
                    </span>
                  </div>
                </div>

                <span className={`text-[9px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                  r.status === 'SENT' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20' :
                  r.status === 'GENERATED' ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20' :
                  'bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/20'
                }`}>
                  {r.status}
                </span>
              </div>

              {/* Card Box Key Details */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-[9px] font-bold uppercase block" style={{ color: 'var(--text-muted)' }}>Designation</span>
                  <span className="font-semibold block truncate" style={{ color: 'var(--text-primary)' }}>{r.designation ?? '—'}</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold uppercase block" style={{ color: 'var(--text-muted)' }}>Department</span>
                  <span className="font-semibold block truncate" style={{ color: 'var(--text-primary)' }}>{r.department ?? '—'}</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold uppercase block" style={{ color: 'var(--text-muted)' }}>Joining Date</span>
                  <span className="font-semibold block" style={{ color: 'var(--text-primary)' }}>{r.joiningDate ?? '—'}</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold uppercase block" style={{ color: 'var(--text-muted)' }}>Annual CTC</span>
                  <span className="font-mono font-bold block text-amber-700 dark:text-amber-400">
                    {r.annualCTC ? `₹${Number(r.annualCTC).toLocaleString('en-IN')}` : '—'}
                  </span>
                </div>
              </div>

              {/* Card Box Footer */}
              <div className="pt-3 border-t flex items-center justify-between text-[10px]" style={{ borderColor: 'var(--border-color)' }}>
                <span className="font-medium" style={{ color: 'var(--text-muted)' }}>
                  Generated: <span style={{ color: 'var(--text-secondary)' }}>{r.generatedAt ? new Date(r.generatedAt).toLocaleDateString('en-IN') : '—'}</span>
                </span>

                {r.status !== 'SENT' && (
                  <button
                    onClick={() => handleSend(r)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 font-bold transition-all shadow-sm"
                  >
                    <Send size={12} /> Mark as Sent
                  </button>
                )}
              </div>
            </div>
          ))}
        </motion.div>
      ) : (
        /* Table View */
        <motion.div variants={iv} className="glass-card overflow-hidden border shadow-sm rounded-2xl" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr style={{ background: 'var(--bg-primary)', borderBottom: '1px solid var(--border-color)' }}>
                  {['Employee', 'Email', 'Designation', 'Dept.', 'Joining Date', 'CTC', 'Status', 'Generated On', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-black/5 transition-colors">
                    <td className="px-4 py-3 font-bold" style={{ color: 'var(--text-primary)' }}>{r.employeeName}</td>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>{r.employeeEmail}</td>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>{r.designation ?? '—'}</td>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>{r.department ?? '—'}</td>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>{r.joiningDate ?? '—'}</td>
                    <td className="px-4 py-3 font-mono font-bold text-amber-700 dark:text-amber-400">
                      {r.annualCTC ? `₹${Number(r.annualCTC).toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[9px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                        r.status === 'SENT' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20' :
                        r.status === 'GENERATED' ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20' :
                        'bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/20'
                      }`}>{r.status}</span>
                    </td>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {r.generatedAt ? new Date(r.generatedAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {r.status !== 'SENT' && (
                          <button onClick={() => handleSend(r)}
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors" title="Mark as Sent">
                            <Send size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
