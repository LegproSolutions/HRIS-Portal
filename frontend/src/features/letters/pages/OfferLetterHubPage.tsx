import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText, Users, Send, AlertCircle, Plus, Upload,
  History, ArrowRight, RefreshCw, Download, Eye
} from 'lucide-react';
import { offerLetterApi } from '@/services/letterService';
import { useUIStore } from '@/stores/uiStore';

const STATUSES = ['ALL', 'DRAFT', 'GENERATED', 'SENT', 'FAILED', 'REVOKED'] as const;

const statusBadge: Record<string, string> = {
  GENERATED: 'badge-info',
  SENT: 'badge-success',
  DRAFT: 'badge-neutral',
  FAILED: 'badge-error',
  REVOKED: 'badge-warning',
};

const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.07 } } };
const iv = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } };

export default function OfferLetterHubPage() {
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const [stats, setStats] = useState({ total: 0, generated: 0, sent: 0, failed: 0, draft: 0 });
  const [records, setRecords] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, r] = await Promise.all([
        offerLetterApi.stats(),
        offerLetterApi.list({ status: statusFilter !== 'ALL' ? statusFilter : undefined, search: search || undefined }),
      ]);
      setStats(s ?? { total: 0, generated: 0, sent: 0, failed: 0, draft: 0 });
      setRecords(Array.isArray(r) ? r : []);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSend = async (rec: any) => {
    try {
      await offerLetterApi.send(rec.id, rec.candidateEmail);
      addToast({ title: `Offer letter marked as sent to ${rec.candidateEmail}`, variant: 'success' });
      loadData();
    } catch {
      addToast({ title: 'Failed to mark as sent', variant: 'error' });
    }
  };

  const handleRevoke = async (id: string) => {
    if (!window.confirm('Revoke this offer letter?')) return;
    try {
      await offerLetterApi.revoke(id);
      addToast({ title: 'Offer letter revoked', variant: 'success' });
      loadData();
    } catch {
      addToast({ title: 'Failed to revoke', variant: 'error' });
    }
  };

  const statCards = [
    { label: 'Total Generated', value: stats.total, color: '#4F46E5', bg: 'rgba(79,70,229,0.1)', icon: FileText },
    { label: 'Sent to Candidates', value: stats.sent, color: '#047857', bg: 'rgba(4,120,87,0.1)', icon: Send },
    { label: 'Pending / Draft', value: stats.generated + stats.draft, color: '#B45309', bg: 'rgba(180,83,9,0.1)', icon: Users },
    { label: 'Failed', value: stats.failed, color: '#DC2626', bg: 'rgba(220,38,38,0.1)', icon: AlertCircle },
  ];

  return (
    <motion.div variants={cv} initial="hidden" animate="visible" className="flex flex-col gap-6">
      {/* Header */}
      <motion.div variants={iv} className="page-header flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm shadow-sm"
              style={{ background: 'linear-gradient(135deg,#4F46E5,#7C3AED)' }}>
              <FileText size={16} />
            </span>
            Offer Letters
          </h1>
          <p className="page-subtitle">Generate, track, and send offer letters to candidates</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/letters/offer-letters/bulk')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition-all shadow-sm"
          >
            <Upload size={14} /> Bulk Generate
          </button>
          <button
            onClick={() => navigate('/payroll/salary-calculator')}
            className="btn-primary flex items-center gap-2 text-xs shadow-sm font-bold"
          >
            <Plus size={14} /> Single Offer Letter
          </button>
        </div>
      </motion.div>

      {/* Stat Cards */}
      <motion.div variants={iv} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((c) => (
          <div key={c.label} className="glass-card stat-card border shadow-sm" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: c.bg }}>
              <c.icon size={20} style={{ color: c.color }} />
            </div>
            <div className="text-2xl font-black mb-0.5" style={{ color: c.color }}>{c.value}</div>
            <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{c.label}</div>
          </div>
        ))}
      </motion.div>

      {/* Quick Actions */}
      <motion.div variants={iv} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            icon: Plus, title: 'Single Offer Letter', desc: 'Generate one offer letter from Salary Calculator',
            cta: 'Generate Now', color: '#4F46E5', path: '/payroll/salary-calculator',
          },
          {
            icon: Upload, title: 'Bulk Generator', desc: 'Upload Excel to generate 100s of letters at once',
            cta: 'Upload Excel', color: '#047857', path: '/letters/offer-letters/bulk',
          },
          {
            icon: History, title: 'Letter History', desc: 'View, re-send, or revoke past offer letters',
            cta: 'View History', color: '#B45309', path: '/letters/offer-letters/history',
          },
        ].map((card) => (
          <button
            key={card.title}
            onClick={() => navigate(card.path)}
            className="glass-card p-5 text-left hover:scale-[1.02] transition-all group border shadow-sm hover:border-indigo-500/30"
            style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
              style={{ background: `${card.color}15` }}>
              <card.icon size={20} style={{ color: card.color }} />
            </div>
            <h3 className="font-bold text-sm mb-1" style={{ color: 'var(--text-primary)' }}>{card.title}</h3>
            <p className="text-xs mb-3 font-medium" style={{ color: 'var(--text-secondary)' }}>{card.desc}</p>
            <div className="flex items-center gap-1 text-xs font-bold" style={{ color: card.color }}>
              {card.cta} <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        ))}
      </motion.div>

      {/* Records Table */}
      <motion.div variants={iv} className="glass-card overflow-hidden border shadow-sm" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="p-4 border-b flex flex-wrap items-center gap-3 justify-between" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)' }}>
          <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Recent Offer Letters</h2>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="text"
              placeholder="Search name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field text-xs px-3 py-2 w-52 font-semibold border rounded-xl"
              style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field text-xs px-3 py-2 font-semibold border rounded-xl"
              style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
            <button onClick={loadData} className="p-2 rounded-xl hover:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 transition-colors border" style={{ borderColor: 'var(--border-color)' }}>
              <RefreshCw size={14} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Loading offer letters…</div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={36} className="mx-auto mb-3 opacity-30 text-indigo-500" />
            <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>No offer letters yet</p>
            <p className="text-xs mt-1 font-medium" style={{ color: 'var(--text-secondary)' }}>Click "Single Offer Letter" or "Bulk Generate" to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr style={{ background: 'var(--bg-primary)', borderBottom: '1px solid var(--border-color)' }}>
                  {['Candidate', 'Email', 'Designation', 'Joining Date', 'CTC', 'Status', 'Generated', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-black/5 transition-colors">
                    <td className="px-4 py-3 font-bold" style={{ color: 'var(--text-primary)' }}>{r.candidateName}</td>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>{r.candidateEmail}</td>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>{r.designation}</td>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>{r.joiningDate ?? '—'}</td>
                    <td className="px-4 py-3 font-mono font-bold text-amber-700 dark:text-amber-400">
                      {r.annualCTC ? `₹${Number(r.annualCTC).toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`${statusBadge[r.status] ?? 'badge-neutral'} font-bold`}>{r.status}</span>
                    </td>
                    <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {r.generatedAt ? new Date(r.generatedAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {r.status !== 'SENT' && r.status !== 'REVOKED' && (
                          <button onClick={() => handleSend(r)}
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors" title="Mark as Sent">
                            <Send size={12} />
                          </button>
                        )}
                        {r.status !== 'REVOKED' && (
                          <button onClick={() => handleRevoke(r.id)}
                            className="p-1.5 rounded-lg bg-red-500/10 text-red-700 dark:text-red-400 hover:bg-red-500/20 border border-red-500/20 transition-colors" title="Revoke">
                            <AlertCircle size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
