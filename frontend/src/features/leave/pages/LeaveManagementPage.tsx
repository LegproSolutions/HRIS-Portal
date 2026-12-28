import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, CheckCircle2, XCircle, Loader2, AlertCircle, Calendar, ArrowRight, Clock, FileText, MessageSquare } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { getInitials, getAvatarBg } from '@/lib/utils';

const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.07 } } };
const iv = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const leaveTypeColors: Record<string, { color: string, bg: string }> = {
  annual: { color: '#0284C7', bg: 'rgba(2, 132, 199, 0.1)' },    // Ocean Blue
  sick: { color: '#EA580C', bg: 'rgba(234, 88, 12, 0.1)' },       // Bright Orange
  casual: { color: '#16A34A', bg: 'rgba(22, 163, 74, 0.1)' },     // Fresh Green
  maternity: { color: '#E11D48', bg: 'rgba(225, 29, 72, 0.1)' },  // Rose Pink
  paternity: { color: '#4F46E5', bg: 'rgba(79, 70, 229, 0.1)' },  // Indigo
  emergency: { color: '#DC2626', bg: 'rgba(220, 38, 38, 0.1)' },  // Deep Red
  unpaid: { color: '#475569', bg: 'rgba(71, 85, 105, 0.1)' },     // Slate Gray
  earned: { color: '#0284C7', bg: 'rgba(2, 132, 199, 0.1)' },     // Ocean Blue
};

export default function LeaveManagementPage() {
  const { user, token } = useAuthStore();
  const { addToast } = useUIStore();

  const isEmployee = user?.role === 'employee';

  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => searchParams.get('status')?.toLowerCase() || 'all');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(searchParams.get('apply') === 'true');
  const [reasonModal, setReasonModal] = useState<{isOpen: boolean; reason: string}>({ isOpen: false, reason: '' });
  const [form, setForm] = useState({ leaveType: 'annual', fromDate: '', toDate: '', reason: '' });

  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const authHeader = { Authorization: `Bearer ${token}` };

  const fetchLeaves = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/attendance/leaves/requests', { headers: authHeader });
      const json = await res.json();
      const requests = json?.data?.requests ?? json?.data ?? [];
      setLeaveRequests(Array.isArray(requests) ? requests : []);
    } catch {
      if (!silent) setError('Failed to load leave requests.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [token]);

  const fetchBalances = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await fetch('/api/attendance/leaves/balances', { headers: authHeader });
      const json = await res.json();
      const balances = json?.data ?? [];
      setLeaveBalances(Array.isArray(balances) ? balances : []);
    } catch {
      // silent — balances are supplementary
    }
  }, [token, user?.id]);

  useEffect(() => {
    fetchLeaves();
    fetchBalances();

    const interval = setInterval(() => {
      fetchLeaves(true);
      fetchBalances();
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchLeaves, fetchBalances]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fromDateObj = new Date(form.fromDate);
    const toDateObj = new Date(form.toDate);
    const now = new Date();

    if (toDateObj < fromDateObj) {
      addToast({ title: 'Invalid Dates', description: 'To Date cannot be before From Date.', variant: 'error' });
      return;
    }

    if (fromDateObj.getMonth() !== now.getMonth() || fromDateObj.getFullYear() !== now.getFullYear()) {
      addToast({ title: 'Invalid Dates', description: 'Leave must start within the current month. Future-month leave cannot be applied in advance.', variant: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/attendance/leaves/apply', {
        method: 'POST',
        headers: { ...authHeader, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leaveType: form.leaveType,
          fromDate: form.fromDate,
          toDate: form.toDate,
          reason: form.reason,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.message || 'Failed to apply leave');
      }
      addToast({ title: 'Leave Applied!', description: 'Your request has been submitted for approval.', variant: 'success' });
      setShowForm(false);
      setForm({ leaveType: 'annual', fromDate: '', toDate: '', reason: '' });
      fetchLeaves();
      fetchBalances();
    } catch (err: any) {
      addToast({ title: 'Error', description: err.message || 'Could not submit leave request.', variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setActionId(id);
    try {
      const res = await fetch(`/api/attendance/leaves/requests/${id}`, {
        method: 'PUT',
        headers: { ...authHeader, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.message || 'Action failed');
      }
      addToast({
        title: `Leave ${status === 'APPROVED' ? 'Approved' : 'Rejected'}`,
        description: `The leave request has been ${status.toLowerCase()}.`,
        variant: 'success',
      });
      fetchLeaves();
      fetchBalances();
    } catch (err: any) {
      addToast({ title: 'Error', description: err.message || 'Could not update leave status.', variant: 'error' });
    } finally {
      setActionId(null);
    }
  };

  const filtered = leaveRequests.filter((l) => {
    const statusMatch = activeTab === 'all' || (l.status || '').toLowerCase() === activeTab;
    const typeMatch = !selectedType || (l.leaveType?.name || l.leaveType || '').toLowerCase().includes(selectedType);
    return statusMatch && typeMatch;
  });

  // Build balance display from API data
  const balanceMap: Record<string, { total: number; used: number; remaining: number }> = {};
  
  // Find the logged in user's employeeId from their balances
  const myEmployeeId = leaveBalances.length > 0 ? leaveBalances[0].employeeId : null;

  leaveBalances.forEach((b: any) => {
    const type = (b.leaveType?.name || b.type || '').toLowerCase();
    let key = '';
    if (type.includes('annual')) key = 'annual';
    else if (type.includes('sick')) key = 'sick';
    else if (type.includes('casual')) key = 'casual';
    else if (type.includes('maternity')) key = 'maternity';
    else if (type.includes('paternity')) key = 'paternity';

    if (key) {
      const total = Number(b.accrued ?? b.totalDays ?? b.total ?? 0);
      const used = Number(b.taken ?? b.usedDays ?? b.used ?? 0);
      const remaining = total - used;

      balanceMap[key] = { total, used, remaining };
    }
  });

  const balanceCards = [
    { label: 'Annual', key: 'annual', color: '#0284C7' },     // Ocean Blue
    { label: 'Sick', key: 'sick', color: '#EA580C' },         // Bright Orange
    { label: 'Casual', key: 'casual', color: '#16A34A' },     // Fresh Green
    { label: 'Maternity', key: 'maternity', color: '#E11D48' }, // Rose Pink
    { label: 'Paternity', key: 'paternity', color: '#4F46E5' }, // Indigo
  ];

  return (
    <motion.div variants={cv} initial="hidden" animate="visible">
      <motion.div variants={iv} className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">{isEmployee ? 'My Leaves' : 'Team Leave Management'}</h1>
          <p className="page-subtitle">{isEmployee ? 'Apply and track your leave requests' : 'Review and approve team leave requests'}</p>
        </div>
        {isEmployee && (
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={14} /> Apply Leave
          </button>
        )}
      </motion.div>

      {/* Leave Balance Cards */}
      {isEmployee && (
        <motion.div variants={iv} className="flex flex-wrap gap-3 mb-6">
          {balanceCards.map((item) => {
          const data = balanceMap[item.key];
          const pct = data ? Math.max(0, Math.min(100, (data.remaining / (data.total || 1)) * 100)) : 0;
          return (
            <div key={item.label} 
                 onClick={() => setSelectedType(selectedType === item.key ? null : item.key)}
                 className={`glass-card p-3 flex-1 min-w-[140px] max-w-[200px] relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-1 cursor-pointer ${selectedType === item.key ? 'ring-2' : ''}`} 
                 style={{ borderTop: `3px solid ${item.color}`, ...(selectedType === item.key ? { borderColor: item.color } : {}) }}>
              
              <div className="flex justify-between items-center mb-1">
                 <p className="text-[10px] uppercase tracking-wider font-bold" style={{ color: 'var(--text-secondary)' }}>{item.label}</p>
                 <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: `${item.color}15`, color: item.color }}>
                   {data ? `${data.remaining} Left` : '-'}
                 </span>
              </div>
              
              <div className="flex items-baseline gap-1 my-1">
                <span className="text-2xl font-black" style={{ color: 'var(--text-primary)' }}>
                  {data ? data.total : '—'}
                </span>
                <span className="text-[10px] font-medium" style={{ color: 'var(--text-secondary)' }}>Total</span>
              </div>
              
              <div className="mt-1">
                <div className="flex justify-between text-[9px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  <span>{data ? `${data.used} used` : 'No data'}</span>
                  <span>{data ? `${pct.toFixed(0)}% avail` : ''}</span>
                </div>
                <div className="h-1 rounded-full w-full overflow-hidden" style={{ background: 'var(--border-color)' }}>
                  {data && (
                    <div className="h-full rounded-full transition-all duration-1000 ease-out" style={{
                      width: `${pct}%`,
                      background: item.color,
                    }} />
                  )}
                </div>
              </div>

            </div>
          );
        })}
      </motion.div>
      )}

      {/* Apply Leave Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="fixed inset-0 z-50 flex items-center justify-center p-4"
                      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                        className="glass-card w-full max-w-md p-6"
                        style={{ background: 'var(--bg-secondary)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <h3 className="text-base font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Apply for Leave</h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Leave Type</label>
                  <select className="input-field capitalize" value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
                    {['annual', 'sick', 'casual', 'maternity', 'paternity', 'emergency', 'unpaid'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>From Date</label>
                    <input 
                      type="date" 
                      className="input-field" 
                      value={form.fromDate} 
                      onChange={(e) => setForm({ ...form, fromDate: e.target.value })} 
                      min={new Date(new Date().getFullYear(), new Date().getMonth(), 1).toLocaleDateString('en-CA')} 
                      max={new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toLocaleDateString('en-CA')} 
                      required 
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>To Date</label>
                    <input 
                      type="date" 
                      className="input-field" 
                      value={form.toDate} 
                      onChange={(e) => setForm({ ...form, toDate: e.target.value })} 
                      min={form.fromDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toLocaleDateString('en-CA')}
                      max={new Date(new Date().getFullYear(), new Date().getMonth() + 2, 0).toLocaleDateString('en-CA')}
                      required 
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Reason</label>
                  <textarea className="input-field resize-none" rows={3} placeholder="Brief reason for leave..." value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="flex-1 py-2.5 rounded-xl text-sm font-medium"
                          style={{ background: 'var(--border-color)', color: 'var(--text-secondary)' }}>Cancel</button>
                  <button type="submit" disabled={submitting} className="flex-1 btn-primary justify-center">
                    {submitting ? <Loader2 size={14} className="animate-spin" /> : 'Submit'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reason Modal */}
      <AnimatePresence>
        {reasonModal.isOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="fixed inset-0 z-50 flex items-center justify-center p-4"
                      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                        className="glass-card w-full max-w-sm p-6"
                        style={{ background: 'var(--bg-secondary)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Leave Reason</h3>
                <button onClick={() => setReasonModal({ isOpen: false, reason: '' })} className="text-slate-400 hover:text-slate-600">
                  <XCircle size={20} />
                </button>
              </div>
              <div className="p-4 rounded-xl text-sm" style={{ background: 'var(--bg-primary)', color: 'var(--text-secondary)' }}>
                {reasonModal.reason}
              </div>
              <div className="mt-4 flex justify-end">
                <button onClick={() => setReasonModal({ isOpen: false, reason: '' })} className="px-4 py-2 rounded-xl text-sm font-medium" style={{ background: 'var(--border-color)', color: 'var(--text-primary)' }}>
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Tabs */}
      <motion.div variants={iv} className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="flex gap-2 overflow-x-auto p-1">
          {['all', 'pending', 'approved', 'rejected'].map((tab) => {
            let color = '#4F46E5';
            if (tab === 'pending') color = '#F59E0B';
            else if (tab === 'approved') color = '#10B981';
            else if (tab === 'rejected') color = '#EF4444';
            
            const isActive = activeTab === tab;
            
            return (
              <button key={tab} onClick={() => setActiveTab(tab)}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize whitespace-nowrap transition-colors duration-300 ${isActive ? 'shadow-md' : 'hover:bg-slate-100/50'}`}
                      style={{
                        background: isActive ? color : `${color}15`,
                        color: isActive ? '#FFFFFF' : color,
                        border: `1px solid ${isActive ? 'transparent' : `${color}30`}`
                      }}>
                {tab}
              </button>
            );
          })}
        </div>
        
        {!isEmployee && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Filter by Type:</span>
            <select
              value={selectedType || ''}
              onChange={(e) => setSelectedType(e.target.value || null)}
              className="px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer"
              style={{
                background: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)'
              }}
            >
              <option value="">All Leave Types</option>
              <option value="annual">Annual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="casual">Casual Leave</option>
              <option value="maternity">Maternity Leave</option>
              <option value="paternity">Paternity Leave</option>
              <option value="emergency">Emergency Leave</option>
              <option value="unpaid">Unpaid Leave</option>
            </select>
          </div>
        )}
      </motion.div>

      {/* Requests Table */}
      <motion.div variants={iv} className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-3" style={{ color: 'var(--text-secondary)' }}>
            <Loader2 size={20} className="animate-spin" />
            <span className="text-sm">Loading leave requests...</span>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-16 gap-3 text-rose-500">
            <AlertCircle size={20} />
            <span className="text-sm">{error}</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex items-center justify-center py-16" style={{ color: 'var(--text-secondary)' }}>
            <span className="text-sm">No leave requests found.</span>
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-3 bg-slate-50 dark:bg-black/20 rounded-b-2xl">
              <AnimatePresence>
              {filtered.map((l) => {
                const empName = l.employee
                  ? (l.employee.displayName || `${l.employee.firstName ?? ''} ${l.employee.lastName ?? ''}`.trim())
                  : (l.employeeName || 'Employee');
                const rawLeaveTypeName = (l.leaveType?.name || l.leaveType || '').toLowerCase();
                let leaveTypeName = 'unpaid';
                if (rawLeaveTypeName.includes('annual')) leaveTypeName = 'annual';
                else if (rawLeaveTypeName.includes('sick')) leaveTypeName = 'sick';
                else if (rawLeaveTypeName.includes('casual')) leaveTypeName = 'casual';
                else if (rawLeaveTypeName.includes('maternity')) leaveTypeName = 'maternity';
                else if (rawLeaveTypeName.includes('paternity')) leaveTypeName = 'paternity';
                else if (rawLeaveTypeName.includes('emergency')) leaveTypeName = 'emergency';
                
                const status = (l.status || '').toLowerCase();
                
                const formatDate = (dStr: string) => {
                  if (!dStr) return '—';
                  const d = new Date(dStr);
                  if (isNaN(d.getTime())) return dStr.split('T')[0];
                  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
                };

                const from = formatDate(l.fromDate);
                const to = formatDate(l.toDate);
                const applied = formatDate(l.appliedAt || l.appliedOn || l.createdAt);
                const days = l.totalDays ?? l.days ?? '—';

                return (
                  <motion.div 
                    key={l.id}
                    layout
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="bg-white dark:bg-[#1E1E2D] p-3 sm:p-4 hover:shadow-md transition-all relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    style={{ 
                      borderRadius: '24px', 
                      border: '1px solid var(--border-color)',
                      borderLeft: `6px solid ${status === 'pending' ? '#F59E0B' : status === 'approved' ? '#10B981' : status === 'rejected' ? '#EF4444' : '#6B7280'}` 
                    }}
                  >
                     <div className="flex items-center gap-4 flex-1 min-w-0 z-10">
                        {!isEmployee && (
                          <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-base font-bold shrink-0 shadow-sm"
                               style={{ background: getAvatarBg(empName) }}>
                            {getInitials(empName)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
                            {!isEmployee && <h3 className="text-[15px] sm:text-base font-bold truncate text-slate-800 dark:text-slate-100">{empName}</h3>}
                            
                            {/* Type Badge */}
                            {(() => {
                              const styleConfig = leaveTypeColors[leaveTypeName] || leaveTypeColors.unpaid;
                              return (
                                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md uppercase tracking-wider" style={{ color: styleConfig.color, backgroundColor: styleConfig.bg }}>
                                   {l.leaveType?.name || l.leaveType || '—'}
                                </span>
                              );
                            })()}
                          </div>
                          
                          {/* Meta details */}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-1">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                               <Calendar size={13} />
                               <span>{from} <ArrowRight size={10} className="inline mx-0.5" /> {to}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                               <Clock size={13} />
                               <span>{days} {Number(days) === 1 ? 'Day' : 'Days'}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                               <FileText size={13} />
                               <span>Applied: {applied}</span>
                            </div>
                          </div>
                        </div>
                     </div>

                     <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 z-10 pt-3 border-t border-slate-100 dark:border-slate-800 sm:pt-0 sm:border-0 ml-16 sm:ml-0">
                         <button onClick={() => setReasonModal({ isOpen: true, reason: l.reason || 'No reason provided' })} 
                                 className="text-[11px] font-semibold px-3 py-1.5 rounded-full transition-all hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center w-full sm:w-auto"
                                 style={{ color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}>
                            <MessageSquare size={13} className="mr-1.5" /> Reason
                         </button>
                         
                         <div className="flex items-center gap-2 justify-between w-full sm:w-auto">
                            <span className="px-3 py-1.5 text-[11px] font-bold rounded-full uppercase tracking-wider"
                                  style={{
                                    backgroundColor: status === 'approved' ? 'rgba(16,185,129,0.1)' : status === 'rejected' ? 'rgba(239,68,68,0.1)' : status === 'pending' ? 'rgba(245,158,11,0.1)' : 'rgba(107,114,128,0.1)',
                                    color: status === 'approved' ? '#10B981' : status === 'rejected' ? '#EF4444' : status === 'pending' ? '#F59E0B' : '#6B7280',
                                  }}>
                              {status || '—'}
                            </span>
                            
                            {!isEmployee && status === 'pending' && (
                               <div className="flex gap-1.5 ml-1">
                                  <button onClick={() => handleAction(l.id, 'APPROVED')} disabled={actionId === l.id} title="Approve"
                                          className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20">
                                     {actionId === l.id ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                                  </button>
                                  <button onClick={() => handleAction(l.id, 'REJECTED')} disabled={actionId === l.id} title="Reject"
                                          className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20">
                                     {actionId === l.id ? <Loader2 size={15} className="animate-spin" /> : <XCircle size={15} />}
                                  </button>
                               </div>
                            )}
                         </div>
                     </div>
                  </motion.div>
                );
              })}
              </AnimatePresence>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
