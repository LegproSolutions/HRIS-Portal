// ============================================================
// TICKET DASHBOARD PAGE — Enterprise HRMS Helpdesk
// Role-aware: Employee (own tickets) + HR/Admin (all tickets)
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Inbox, AlertTriangle, CheckCircle2, Clock,
  X, Filter, RefreshCw, Ticket, Users, User, Tag, TrendingUp, Shield,
  ChevronDown, Send, Paperclip, FileText, Loader2, Building2, Folder,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import {
  getTickets, getStats, createTicket, uploadAttachment,
  TicketFilters, TicketStats, Ticket as ITicket, TicketListResponse,
  TicketStatus, TicketPriority, TicketCategory,
  CATEGORY_LABELS, SUBCATEGORIES, STATUS_LABELS, PRIORITY_LABELS,
} from '@/services/helpdeskService';
import { TicketStatusBadge } from '../components/TicketStatusBadge';
import { TicketPriorityBadge } from '../components/TicketPriorityBadge';
import { getInitials, getAvatarBg, formatRelativeTime } from '@/lib/utils';

// ─── Constants ────────────────────────────────────────────────

const HR_ROLES = ['superadmin', 'hr', 'payroll', 'plant_manager', 'supervisor', 'manager', 'teamlead', 'client_admin'];

const CATEGORIES = Object.keys(CATEGORY_LABELS) as TicketCategory[];
const PRIORITIES: TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const STATUSES: TicketStatus[] = ['NEW','OPEN','ASSIGNED','IN_PROGRESS','WAITING_FOR_EMPLOYEE','WAITING_FOR_INFO','RESOLVED','CLOSED','REOPENED','ESCALATED','CANCELLED'];

const EMPLOYEE_STATUS_TABS: { label: string; statuses: TicketStatus[] }[] = [
  { label: 'All', statuses: [] },
  { label: 'Open', statuses: ['NEW','OPEN','ASSIGNED','IN_PROGRESS','WAITING_FOR_EMPLOYEE','WAITING_FOR_INFO','ESCALATED','REOPENED'] },
  { label: 'Resolved', statuses: ['RESOLVED'] },
  { label: 'Closed', statuses: ['CLOSED','CANCELLED'] },
];

// ─── Create Ticket Modal ──────────────────────────────────────

interface CreateModalProps { onClose: () => void; onSuccess: (t: ITicket) => void; }

function CreateTicketModal({ onClose, onSuccess }: CreateModalProps) {
  const { addToast } = useUIStore();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    category: '' as TicketCategory | '',
    subCategory: '',
    subject: '',
    description: '',
    priority: 'MEDIUM' as TicketPriority,
  });
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const subcats = form.category ? SUBCATEGORIES[form.category as TicketCategory] || [] : [];

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.category) e.category = 'Category is required';
    if (!form.subject.trim()) e.subject = 'Subject is required';
    if (!form.description.trim()) e.description = 'Description is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (evt: React.FormEvent) => {
    evt.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const ticket = await createTicket({
        category: form.category as TicketCategory,
        subCategory: form.subCategory || undefined,
        subject: form.subject.trim(),
        description: form.description.trim(),
        priority: form.priority,
      });
      
      // Upload any attached files
      if (files.length > 0) {
        await Promise.all(files.map(f => uploadAttachment(ticket.id, f)));
      }
      
      addToast({ title: `Ticket ${ticket.ticketNumber} created!`, description: 'Your ticket has been submitted to the support team.', variant: 'success' });
      onSuccess(ticket);
    } catch (err: any) {
      addToast({ title: 'Failed to create ticket', description: err.message, variant: 'error' });
    } finally { setLoading(false); }
  };

  const removeFile = (i: number) => setFiles((f) => f.filter((_, idx) => idx !== i));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
        className="glass-card w-full max-w-2xl max-h-[90vh] overflow-y-auto" style={{ background: 'var(--bg-secondary)', border: '1px solid rgba(99,102,241,0.25)' }}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Create Support Ticket</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Describe your issue and we'll get back to you</p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/10 transition-colors" style={{ color: 'var(--text-secondary)' }}>
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Category + SubCategory */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Category *</label>
                <select className={`input-field ${errors.category ? 'border-red-400' : ''}`}
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as TicketCategory, subCategory: '' })}>
                  <option value="">Select category...</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                </select>
                {errors.category && <p className="text-xs text-red-400 mt-1">{errors.category}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Sub-Category</label>
                <select className="input-field" value={form.subCategory} onChange={(e) => setForm({ ...form, subCategory: e.target.value })} disabled={!form.category}>
                  <option value="">Select sub-category...</option>
                  {subcats.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Priority</label>
              <div className="flex gap-2 flex-wrap">
                {PRIORITIES.map((p) => (
                  <button key={p} type="button" onClick={() => setForm({ ...form, priority: p })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${form.priority === p ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : ''}`}
                    style={form.priority !== p ? { borderColor: 'var(--border-color)', color: 'var(--text-secondary)', background: 'transparent' } : {}}>
                    {PRIORITY_LABELS[p]}
                  </button>
                ))}
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Subject *</label>
              <input className={`input-field ${errors.subject ? 'border-red-400' : ''}`}
                placeholder="Brief summary of your issue..."
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              {errors.subject && <p className="text-xs text-red-400 mt-1">{errors.subject}</p>}
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Description *</label>
              <textarea className={`input-field resize-none ${errors.description ? 'border-red-400' : ''}`}
                rows={5}
                placeholder="Describe the issue in detail. Include dates, amounts, or any other relevant information..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
              {errors.description && <p className="text-xs text-red-400 mt-1">{errors.description}</p>}
            </div>

            {/* Attachments */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Attachments</label>
              <div className="border-2 border-dashed rounded-xl p-4 text-center cursor-pointer hover:border-indigo-400 transition-colors"
                style={{ borderColor: 'var(--border-color)' }}
                onClick={() => document.getElementById('ticket-files')?.click()}>
                <Paperclip size={20} className="mx-auto mb-1" style={{ color: 'var(--text-muted)' }} />
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Click to attach files (PDF, PNG, JPG — max 10MB each)</p>
                <input id="ticket-files" type="file" multiple className="hidden" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xlsx"
                  onChange={(e) => setFiles((f) => [...f, ...Array.from(e.target.files || [])])} />
              </div>
              {files.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-lg text-xs" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)' }}>
                      <div className="flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                        <FileText size={12} style={{ color: '#4F46E5' }} />
                        <span className="font-medium">{f.name}</span>
                        <span style={{ color: 'var(--text-muted)' }}>({(f.size / 1024).toFixed(0)} KB)</span>
                      </div>
                      <button type="button" onClick={() => removeFile(i)} style={{ color: 'var(--text-muted)' }}><X size={12} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-medium transition-all"
                style={{ background: 'var(--border-color)', color: 'var(--text-secondary)' }}>Cancel</button>
              <button type="submit" disabled={loading} className="flex-1 btn-primary justify-center">
                {loading ? <><Loader2 size={14} className="animate-spin" /> Submitting...</> : <><Send size={14} /> Submit Ticket</>}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, color, bg, onClick, active }: any) {
  return (
    <motion.div whileHover={{ y: -3, boxShadow: `0 8px 16px ${bg}` }} onClick={onClick}
      className={`rounded-2xl p-4 cursor-pointer transition-all ${active ? 'ring-2' : ''}`}
      style={{ 
        background: bg,
        border: `1px solid ${color}30`,
        borderTop: `4px solid ${color}`,
        ...(active ? { borderColor: color } : {})
      }}>
      <div className="flex items-start justify-between">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-sm" style={{ background: color }}>
          <Icon size={18} style={{ color: '#ffffff' }} />
        </div>
        {value !== undefined && (
          <span className="text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{value}</span>
        )}
      </div>
      <div className="mt-3 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>{label}</div>
    </motion.div>
  );
}

// ─── Ticket Row ───────────────────────────────────────────────

function TicketRow({ ticket, isHR }: { ticket: ITicket; isHR: boolean }) {
  const slaDeadline = ticket.slaResolutionAt ? new Date(ticket.slaResolutionAt) : null;
  const now = new Date();
  const slaRemaining = slaDeadline && !['CLOSED','RESOLVED','CANCELLED'].includes(ticket.status)
    ? Math.max(0, slaDeadline.getTime() - now.getTime())
    : null;
  const slaHours = slaRemaining !== null ? Math.floor(slaRemaining / 3_600_000) : null;
  const slaMins = slaRemaining !== null ? Math.floor((slaRemaining % 3_600_000) / 60_000) : null;

  return (
    <Link to={`/helpdesk/${ticket.id}`} className="block mb-3">
      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-[#1E1E2D] p-3 sm:p-4 hover:shadow-md transition-all cursor-pointer relative overflow-hidden flex items-center justify-between gap-4"
        style={{ 
          borderRadius: '24px', 
          border: '1px solid var(--border-color)',
          borderLeft: `6px solid ${ticket.slaBreached ? '#EF4444' : ticket.priority === 'CRITICAL' ? '#F59E0B' : '#A78BFA'}` 
        }}>
        
        {/* Subtle background glow for urgent/breached */}
        {ticket.slaBreached && <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 blur-3xl rounded-full pointer-events-none" />}

        {/* Left section: Avatar & Basic Info */}
        <div className="flex items-center gap-4 flex-1 min-w-0 z-10">
          <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-base font-bold shrink-0"
            style={{ background: getAvatarBg(ticket.employee?.displayName || 'U') }}>
            {getInitials(ticket.employee?.displayName || 'U')}
          </div>
          
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
              <span className="text-[11px] font-bold tracking-wider px-2 py-0.5 rounded-md" style={{ background: 'rgba(99,102,241,0.08)', color: '#4F46E5' }}>
                {ticket.ticketNumber}
              </span>
              <h3 className="text-[15px] sm:text-base font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {ticket.subject}
              </h3>
            </div>
            
            {/* Meta details */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-1">
              {isHR && ticket.employee && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <User size={13} />
                  <span className="text-gray-700 dark:text-gray-300 font-semibold truncate max-w-[120px]">{ticket.employee.displayName}</span>
                </div>
              )}
              {isHR && ticket.employee?.client && (
                <div className="flex items-center">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400">
                    {ticket.employee.client.clientName}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                <Tag size={13} />
                <span>{CATEGORY_LABELS[ticket.category]}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                <Clock size={13} />
                <span>{formatRelativeTime(ticket.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right section: Badges & Status */}
        <div className="flex flex-col items-end gap-1.5 shrink-0 z-10">
          <TicketStatusBadge status={ticket.status} />
          <TicketPriorityBadge priority={ticket.priority} />
          
          {/* SLA indicator */}
          {slaRemaining !== null && !ticket.slaBreached && slaHours !== null && slaHours < 4 && (
            <div className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1" style={{ background: 'rgba(245,158,11,0.1)', color: '#F59E0B' }}>
              <Clock size={10} />
              <span>{slaHours}h {slaMins}m left</span>
            </div>
          )}
          {ticket.slaBreached && !['CLOSED','RESOLVED','CANCELLED'].includes(ticket.status) && (
            <div className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1" style={{ background: 'rgba(239,68,68,0.1)', color: '#EF4444' }}>
              <AlertTriangle size={10} />
              <span>Breached</span>
            </div>
          )}
        </div>
      </motion.div>
    </Link>
  );
}

// ─── Main Page ────────────────────────────────────────────────

export default function TicketDashboardPage() {
  const { user } = useAuthStore();
  const { addToast } = useUIStore();
  const isHR = HR_ROLES.filter((r) => r !== 'employee').includes(user?.role || '');

  const [stats, setStats] = useState<TicketStats | null>(null);
  const [tickets, setTickets] = useState<ITicket[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState<TicketFilters>({
    search: '', status: '', priority: '', category: '',
    sortBy: 'createdAt', sortOrder: 'desc',
  });

  // Load stats
  const loadStats = useCallback(async (showLoader = true) => {
    if (showLoader) setStatsLoading(true);
    try {
      const s = await getStats();
      setStats(s);
    } catch (err: any) {
      console.error('Stats error:', err);
    } finally { if (showLoader) setStatsLoading(false); }
  }, []);

  // Load tickets
  const loadTickets = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const result: TicketListResponse = await getTickets({
        ...filters,
        page,
        limit: 20,
      });
      setTickets(result.tickets || []);
      setTotal(result.total || 0);
    } catch (err: any) {
      if (showLoader) addToast({ title: 'Failed to load tickets', description: err.message, variant: 'error' });
    } finally { if (showLoader) setLoading(false); }
  }, [filters, page, isHR]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadTickets(); setPage(1); }, [filters]);
  useEffect(() => { loadTickets(); }, [page]);

  // Real-time polling
  useEffect(() => {
    const interval = setInterval(() => {
      loadStats(false);
      loadTickets(false);
    }, 3000);
    
    const handleFocus = () => {
      loadStats(false);
      loadTickets(false);
    };
    
    window.addEventListener('focus', handleFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadStats, loadTickets]);

  const handleCreateSuccess = (ticket: ITicket) => {
    setShowCreate(false);
    loadStats();
    loadTickets();
  };

  // ─── HR Stats Cards ──────────────────────────────────────────
  const hrStatCards = stats ? [
    { label: 'Total Tickets', value: stats.total, icon: Ticket, color: '#4F46E5', bg: 'rgba(79,70,229,0.12)', onClick: () => setFilters({ ...filters, status: '', priority: '' }) },
    { label: 'New', value: stats.new, icon: Plus, color: '#06B6D4', bg: 'rgba(6,182,212,0.12)', onClick: () => setFilters({ ...filters, status: 'NEW' }) },
    { label: 'In Progress', value: stats.inProgress, icon: Clock, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', onClick: () => setFilters({ ...filters, status: 'IN_PROGRESS' }) },
    { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, color: '#10B981', bg: 'rgba(16,185,129,0.12)', onClick: () => setFilters({ ...filters, status: 'RESOLVED' }) },
    { label: 'Closed', value: stats.closed, icon: Shield, color: '#64748B', bg: 'rgba(100,116,139,0.12)', onClick: () => setFilters({ ...filters, status: 'CLOSED' }) },
    { label: 'Urgent', value: stats.urgent, icon: AlertTriangle, color: '#EF4444', bg: 'rgba(239,68,68,0.12)', onClick: () => setFilters({ ...filters, priority: 'CRITICAL', status: '' }) },
    { label: 'SLA Breached', value: stats.slaBreached, icon: TrendingUp, color: '#DC2626', bg: 'rgba(220,38,38,0.12)' },
    { label: 'Reopened', value: stats.reopened, icon: RefreshCw, color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)', onClick: () => setFilters({ ...filters, status: 'REOPENED' }) },
  ] : [];

  // ─── Employee Stats Cards ─────────────────────────────────────
  const empStatCards = stats ? [
    { label: 'Open', value: stats.new + stats.open + stats.assigned + stats.inProgress, icon: Inbox, color: '#4F46E5', bg: 'rgba(79,70,229,0.12)', onClick: () => setFilters({ ...filters, status: 'OPEN_TICKETS' as any }) },
    { label: 'Waiting for Action', value: stats.waitingForEmployee, icon: Clock, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', onClick: () => setFilters({ ...filters, status: 'WAITING_FOR_EMPLOYEE' }) },
    { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, color: '#10B981', bg: 'rgba(16,185,129,0.12)', onClick: () => setFilters({ ...filters, status: 'RESOLVED' }) },
    { label: 'Closed', value: stats.closed, icon: Shield, color: '#64748B', bg: 'rgba(100,116,139,0.12)', onClick: () => setFilters({ ...filters, status: 'CLOSED' }) },
  ] : [];

  const statCards = isHR ? hrStatCards : empStatCards;

  return (
    <div>
      {/* Header */}
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">HR Helpdesk</h1>
          <p className="page-subtitle">{isHR ? 'Manage and resolve employee support tickets' : 'Raise and track your support requests'}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { loadStats(); loadTickets(); }} className="p-2 rounded-xl transition-all hover:bg-black/5" style={{ color: 'var(--text-secondary)' }}>
            <RefreshCw size={15} />
          </button>
          {!isHR && (
            <button onClick={() => setShowCreate(true)} className="btn-primary"><Plus size={14} /> New Ticket</button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className={`grid gap-4 mb-6 ${isHR ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-8' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {statsLoading
          ? Array.from({ length: isHR ? 8 : 4 }).map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)
          : statCards.map((s) => {
              let active = false;
              if (s.label === 'Total Tickets') active = filters.status === '' && filters.priority === '';
              else if (s.label === 'Open') active = (filters.status as string) === 'OPEN_TICKETS';
              else if (s.label === 'Urgent') active = filters.priority === 'CRITICAL';
              else if (s.label === 'New') active = filters.status === 'NEW';
              else if (s.label === 'In Progress') active = filters.status === 'IN_PROGRESS';
              else if (s.label === 'Resolved') active = filters.status === 'RESOLVED';
              else if (s.label === 'Closed') active = filters.status === 'CLOSED';
              else if (s.label === 'Reopened') active = filters.status === 'REOPENED';
              else if (s.label === 'Waiting for Action') active = filters.status === 'WAITING_FOR_EMPLOYEE';
              
              return <StatCard key={s.label} {...s} active={active} />;
            })
        }
      </div>



      {/* Filters bar */}
      <div className="mb-6 p-1.5 rounded-2xl flex flex-col md:flex-row gap-2 items-center shadow-sm" 
           style={{ background: 'var(--glass-bg)', border: '1px solid var(--border-color)' }}>
        <div className="relative flex-1 w-full">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input placeholder="Search by ticket ID, subject, employee..." 
            className="w-full bg-transparent border-none focus:outline-none focus:ring-0 pl-11 py-2 text-sm font-medium"
            style={{ color: 'var(--text-primary)' }}
            value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        </div>
        
        {isHR && (
          <div className="flex gap-2 w-full md:w-auto px-2 md:px-0 pb-2 md:pb-0">
            {/* Status Dropdown */}
            <select className="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer outline-none transition-all hover:opacity-80"
              style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
              value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value as TicketStatus | '' })}>
              <option value="">All Status</option>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
            
            <select className="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer outline-none transition-all hover:opacity-80"
              style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
              value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value as TicketPriority | '' })}>
              <option value="">All Priority</option>
              {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
            </select>
            
            <select className="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer outline-none transition-all hover:opacity-80"
              style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
              value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value as TicketCategory | '' })}>
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Ticket list */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-20 rounded-2xl" />)}
        </div>
      ) : tickets.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Inbox size={40} className="mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
          <h3 className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>No tickets found</h3>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {isHR ? 'No support tickets match your current filters.' : "You haven't raised any support requests yet."}
          </p>
          {!isHR && (
            <button onClick={() => setShowCreate(true)} className="btn-primary mt-4"><Plus size={14} /> Create Your First Ticket</button>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {tickets.map((t) => <TicketRow key={t.id} ticket={t} isHR={isHR} />)}
          </div>

          {/* Pagination */}
          {total > 20 && (
            <div className="flex items-center justify-between mt-4 pt-4" style={{ borderTop: '1px solid var(--border-color)' }}>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Showing {Math.min((page - 1) * 20 + 1, total)}–{Math.min(page * 20, total)} of {total} tickets
              </p>
              <div className="flex gap-2">
                <button disabled={page === 1} onClick={() => setPage(page - 1)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-40"
                  style={{ background: 'rgba(99,102,241,0.08)', color: '#4F46E5' }}>Previous</button>
                <button disabled={page * 20 >= total} onClick={() => setPage(page + 1)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-40"
                  style={{ background: 'rgba(99,102,241,0.08)', color: '#4F46E5' }}>Next</button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Modal */}
      <AnimatePresence>
        {showCreate && <CreateTicketModal onClose={() => setShowCreate(false)} onSuccess={handleCreateSuccess} />}
      </AnimatePresence>
    </div>
  );
}
