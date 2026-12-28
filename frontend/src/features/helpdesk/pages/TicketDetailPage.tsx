import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Send, User, Tag, Clock, AlertTriangle, CheckCircle2,
  UserCheck, X, Paperclip, FileText, Download, Eye, Star,
  MoreHorizontal, ChevronDown, RefreshCw, Shield, Loader2,
  Lock, MessageSquare, CornerDownRight, Edit3, ChevronUp,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import {
  getTicket, addComment, updateStatus, assignTicket, changePriority,
  resolveTicket, closeTicket, reopenTicket, escalateTicket, submitFeedback,
  getAuditTrail, uploadAttachment,
  Ticket as ITicket, TicketComment, TicketAuditLog, TicketStatus, TicketPriority,
  CATEGORY_LABELS, STATUS_LABELS, PRIORITY_LABELS,
} from '@/services/helpdeskService';
import { TicketStatusBadge } from '../components/TicketStatusBadge';
import { TicketPriorityBadge } from '../components/TicketPriorityBadge';
import { getInitials, getAvatarBg, formatRelativeTime } from '@/lib/utils';
import { SLACountdown } from '../components/SLACountdown';
import { AuditTrail } from '../components/TicketAuditTrail';
import { ConversationThread } from '../components/ConversationThread';

const HR_ROLES = ['superadmin', 'hr', 'payroll', 'plant_manager', 'supervisor', 'manager', 'teamlead', 'client_admin'];
const STATUSES: TicketStatus[] = ['NEW','OPEN','ASSIGNED','IN_PROGRESS','WAITING_FOR_EMPLOYEE','WAITING_FOR_INFO','RESOLVED','CLOSED','REOPENED','ESCALATED','CANCELLED'];
const PRIORITIES: TicketPriority[] = ['LOW','MEDIUM','HIGH','CRITICAL'];
const TEAMS = ['Payroll Team','HR Team','Attendance Team','Recruitment Team','IT Support','Admin Team','Compliance Team','Finance Team'];

// ─── Feedback Modal ───────────────────────────────────────────

function FeedbackModal({ ticketId, onClose, onSuccess }: { ticketId: string; onClose: () => void; onSuccess: () => void }) {
  const { addToast } = useUIStore();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!rating) { addToast({ title: 'Please select a rating', variant: 'error' }); return; }
    setLoading(true);
    try {
      await submitFeedback(ticketId, rating, comment);
      addToast({ title: 'Thank you for your feedback!', variant: 'success' });
      onSuccess();
    } catch (err: any) {
      addToast({ title: 'Failed to submit feedback', description: err.message, variant: 'error' });
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="glass-card w-full max-w-md p-6" style={{ background: 'var(--bg-secondary)', border: '1px solid rgba(99,102,241,0.2)' }}>
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.12)' }}>
            <Star size={20} style={{ color: '#F59E0B' }} />
          </div>
          <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>Rate Your Experience</h3>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>How satisfied are you with the resolution?</p>
        </div>
        <div className="flex justify-center gap-2 mb-4">
          {[1, 2, 3, 4, 5].map((s) => (
            <button key={s} onClick={() => setRating(s)}
              className="w-10 h-10 rounded-xl transition-all hover:scale-110"
              style={{ background: s <= rating ? '#F59E0B' : 'rgba(245,158,11,0.1)', color: s <= rating ? 'white' : '#F59E0B' }}>
              <Star size={18} fill={s <= rating ? 'currentColor' : 'none'} className="mx-auto" />
            </button>
          ))}
        </div>
        <div className="text-center text-xs mb-4" style={{ color: 'var(--text-secondary)' }}>
          {rating === 1 && 'Very Dissatisfied'}{rating === 2 && 'Dissatisfied'}{rating === 3 && 'Neutral'}{rating === 4 && 'Satisfied'}{rating === 5 && 'Very Satisfied'}
        </div>
        <textarea className="input-field resize-none mb-4" rows={3} placeholder="Additional comments (optional)..."
          value={comment} onChange={(e) => setComment(e.target.value)} />
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ background: 'var(--border-color)', color: 'var(--text-secondary)' }}>Skip</button>
          <button onClick={handleSubmit} disabled={loading} className="flex-1 btn-primary justify-center">
            {loading ? <Loader2 size={14} className="animate-spin" /> : 'Submit Feedback'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Resolve Modal ────────────────────────────────────────────

function ResolveModal({ ticketId, onClose, onSuccess }: { ticketId: string; onClose: () => void; onSuccess: () => void }) {
  const { addToast } = useUIStore();
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);

  const handleResolve = async () => {
    if (!summary.trim()) { addToast({ title: 'Resolution summary is required', variant: 'error' }); return; }
    setLoading(true);
    try {
      await resolveTicket(ticketId, summary);
      addToast({ title: 'Ticket marked as Resolved', variant: 'success' });
      onSuccess();
    } catch (err: any) {
      addToast({ title: 'Failed to resolve ticket', description: err.message, variant: 'error' });
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)' }}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="glass-card w-full max-w-md p-6" style={{ background: 'var(--bg-secondary)', border: '1px solid rgba(16,185,129,0.3)' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>Mark as Resolved</h3>
          <button onClick={onClose} style={{ color: 'var(--text-secondary)' }}><X size={16} /></button>
        </div>
        <p className="text-xs mb-3" style={{ color: 'var(--text-secondary)' }}>Provide a resolution summary that will be shared with the employee.</p>
        <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Resolution Summary *</label>
        <textarea className="input-field resize-none mb-4" rows={4}
          placeholder="Describe how the issue was resolved..."
          value={summary} onChange={(e) => setSummary(e.target.value)} />
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ background: 'var(--border-color)', color: 'var(--text-secondary)' }}>Cancel</button>
          <button onClick={handleResolve} disabled={loading} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
            style={{ background: '#10B981' }}>
            {loading ? <Loader2 size={14} className="animate-spin mx-auto" /> : 'Mark as Resolved'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { addToast } = useUIStore();
  const isHR = HR_ROLES.filter((r) => r !== 'employee').includes(user?.role || '');

  const [ticket, setTicket] = useState<ITicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const [attachFile, setAttachFile] = useState<File | null>(null);

  // Modals
  const [showResolve, setShowResolve] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [assignTeam, setAssignTeam] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const loadTicket = async (showLoader = true) => {
    if (!id) return;
    if (showLoader) setLoading(true);
    try {
      const t = await getTicket(id);
      setTicket(t);
    } catch (err: any) {
      addToast({ title: 'Failed to load ticket', description: err.message, variant: 'error' });
    } finally { if (showLoader) setLoading(false); }
  };

  useEffect(() => { 
    loadTicket(true); 
    
    // Auto-refresh ticket data every 3 seconds silently
    const interval = setInterval(() => {
      loadTicket(false);
    }, 3000);

    // Fetch immediately when user switches back to this tab
    const handleFocus = () => loadTicket(false);
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [id]);

  const handleSendReply = async () => {
    if (!reply.trim() || !id) return;
    setSending(true);
    try {
      await addComment(id, reply.trim(), isInternal);
      if (attachFile) { await uploadAttachment(id, attachFile); setAttachFile(null); }
      setReply('');
      setIsInternal(false);
      addToast({ title: 'Reply sent', variant: 'success' });
      loadTicket(false);
    } catch (err: any) {
      addToast({ title: 'Failed to send reply', description: err.message, variant: 'error' });
    } finally { setSending(false); }
  };

  const handleStatusChange = async (s: TicketStatus) => {
    if (!id) return;
    try {
      await updateStatus(id, s);
      addToast({ title: `Status updated to ${STATUS_LABELS[s]}`, variant: 'success' });
      loadTicket(false);
    } catch (err: any) {
      addToast({ title: err.message, variant: 'error' });
    }
  };

  const handlePriorityChange = async (p: TicketPriority) => {
    if (!id) return;
    try {
      await changePriority(id, p);
      addToast({ title: `Priority changed to ${PRIORITY_LABELS[p]}`, variant: 'success' });
      loadTicket(false);
    } catch (err: any) {
      addToast({ title: err.message, variant: 'error' });
    }
  };

  const handleAssign = async () => {
    if (!id || !assignTeam) return;
    setAssignLoading(true);
    try {
      await assignTicket(id, null, assignTeam);
      addToast({ title: `Assigned to ${assignTeam}`, variant: 'success' });
      setAssignTeam('');
      loadTicket(false);
    } catch (err: any) {
      addToast({ title: err.message, variant: 'error' });
    } finally { setAssignLoading(false); }
  };

  const handleClose = async () => {
    if (!id) return;
    try {
      await closeTicket(id);
      addToast({ title: 'Ticket closed', variant: 'success' });
      loadTicket(false);
      setTimeout(() => setShowFeedback(true), 800);
    } catch (err: any) {
      addToast({ title: err.message, variant: 'error' });
    }
  };

  const handleReopen = async () => {
    if (!id) return;
    try {
      await reopenTicket(id, 'Issue not resolved');
      addToast({ title: 'Ticket reopened', variant: 'success' });
      loadTicket(false);
    } catch (err: any) {
      addToast({ title: err.message, variant: 'error' });
    }
  };

  const handleEscalate = async () => {
    if (!id) return;
    try {
      await escalateTicket(id, 'Requires higher-level intervention');
      addToast({ title: 'Ticket escalated', variant: 'success' });
      loadTicket(false);
    } catch (err: any) {
      addToast({ title: err.message, variant: 'error' });
    }
  };

  if (loading) {
    return (
      <div>
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft size={14} /> Back
        </button>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <div className="skeleton h-40 rounded-2xl" />
            <div className="skeleton h-64 rounded-2xl" />
          </div>
          <div className="space-y-4">
            <div className="skeleton h-48 rounded-2xl" />
            <div className="skeleton h-32 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="glass-card p-12 text-center">
        <p style={{ color: 'var(--text-secondary)' }}>Ticket not found.</p>
        <button onClick={() => navigate('/helpdesk')} className="btn-primary mt-4">Back to Helpdesk</button>
      </div>
    );
  }

  const emp = ticket.employee;
  const isClosed = ['CLOSED', 'CANCELLED'].includes(ticket.status);
  const isResolved = ticket.status === 'RESOLVED';
  const canReply = !isClosed;
  const showConfirmResolution = !isHR && isResolved;
  const showFeedbackPrompt = !isHR && isClosed && !ticket.feedbackRating;

  return (
    <div>
      {/* Back button */}
      <button onClick={() => navigate('/helpdesk')} className="flex items-center gap-2 text-sm mb-4 hover:underline" style={{ color: 'var(--text-secondary)' }}>
        <ArrowLeft size={14} /> Back to Helpdesk
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* ─── LEFT: Main Content ─────────────────────────────── */}
        <div className="lg:col-span-2 space-y-4">

          {/* Ticket Header */}
          <div className="glass-card p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="text-xs font-mono px-2 py-1 rounded-lg font-semibold" style={{ background: 'rgba(99,102,241,0.1)', color: '#4F46E5' }}>
                    {ticket.ticketNumber}
                  </span>
                  <TicketStatusBadge status={ticket.status} />
                  <TicketPriorityBadge priority={ticket.priority} />
                  {ticket.slaBreached && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{ background: 'rgba(239,68,68,0.1)', color: '#EF4444' }}>
                      SLA Breached
                    </span>
                  )}
                </div>
                <h1 className="text-lg font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>{ticket.subject}</h1>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {CATEGORY_LABELS[ticket.category]}{ticket.subCategory ? ` · ${ticket.subCategory}` : ''}
                  {' · '}{formatRelativeTime(ticket.createdAt)}
                </p>
              </div>
            </div>

            {/* Description */}
            <div className="p-4 rounded-xl text-sm leading-relaxed whitespace-pre-wrap" style={{ background: 'rgba(99,102,241,0.04)', border: '1px solid rgba(99,102,241,0.1)', color: 'var(--text-primary)' }}>
              {ticket.description}
            </div>

            {/* Attachments on initial description */}
            {ticket.attachments && ticket.attachments.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {ticket.attachments.filter(att => {
                  const aTime = new Date(att.createdAt).getTime();
                  // Hide attachments if they belong to a chat comment
                  return !(ticket.comments || []).some(c => Math.abs(new Date(c.createdAt).getTime() - aTime) < 30000);
                }).map((att) => (
                  <a key={att.id} href={att.fileUrl} target="_blank" rel="noreferrer"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs hover:shadow transition-all"
                    style={{ background: 'rgba(99,102,241,0.08)', color: '#4F46E5', border: '1px solid rgba(99,102,241,0.15)' }}>
                    <FileText size={11} />
                    <span>{att.fileName}</span>
                    {att.fileSize && <span className="opacity-60">({(att.fileSize / 1024).toFixed(0)}KB)</span>}
                    <Download size={10} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Resolution Summary (if resolved) */}
          {(isResolved || isClosed) && ticket.resolvedSummary && (
            <div className="glass-card p-4" style={{ border: '1px solid rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.04)' }}>
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 size={14} style={{ color: '#10B981' }} />
                <span className="text-xs font-semibold" style={{ color: '#10B981' }}>Resolution Summary</span>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>{ticket.resolvedSummary}</p>
            </div>
          )}

          {/* Employee resolution confirmation */}
          {showConfirmResolution && (
            <div className="glass-card p-5" style={{ border: '1px solid rgba(99,102,241,0.3)' }}>
              <p className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Was your issue resolved?</p>
              <div className="flex gap-3">
                <button onClick={handleClose} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all" style={{ background: '#10B981' }}>
                  ✓ Yes, Close Ticket
                </button>
                <button onClick={handleReopen} className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all" style={{ background: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)' }}>
                  ✗ No, Reopen Ticket
                </button>
              </div>
            </div>
          )}

          {/* Feedback prompt */}
          {showFeedbackPrompt && (
            <div className="glass-card p-5 text-center cursor-pointer" style={{ border: '1px solid rgba(245,158,11,0.3)' }} onClick={() => setShowFeedback(true)}>
              <Star size={20} className="mx-auto mb-2" style={{ color: '#F59E0B' }} />
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Rate your support experience</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Tap to leave feedback for this ticket</p>
            </div>
          )}

          {/* Conversation */}
          <div className="glass-card p-6">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Conversation
              {ticket.comments && ticket.comments.length > 0 && (
                <span className="ml-2 text-xs font-normal px-1.5 py-0.5 rounded" style={{ background: 'rgba(99,102,241,0.1)', color: '#4F46E5' }}>
                  {ticket.comments.length}
                </span>
              )}
            </h3>

            <ConversationThread comments={ticket.comments || []} attachments={ticket.attachments || []} isHR={isHR} />

            {/* Reply box */}
            {canReply && (
              <div className="mt-6 pt-4" style={{ borderTop: '1px solid var(--border-color)' }}>
                {isHR && (
                  <div className="flex gap-2 mb-3">
                    <button onClick={() => setIsInternal(false)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${!isInternal ? 'text-white' : ''}`}
                      style={!isInternal ? { background: '#4F46E5', color: 'white' } : { background: 'rgba(99,102,241,0.08)', color: 'var(--text-secondary)' }}>
                      <MessageSquare size={10} className="inline mr-1" />Public Reply
                    </button>
                    <button onClick={() => setIsInternal(true)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${isInternal ? 'text-white' : ''}`}
                      style={isInternal ? { background: '#F59E0B', color: 'white' } : { background: 'rgba(245,158,11,0.08)', color: 'var(--text-secondary)' }}>
                      <Lock size={10} className="inline mr-1" />Internal Note
                    </button>
                  </div>
                )}
                {attachFile && (
                  <div className="flex items-center gap-2 mb-2 p-2 rounded-lg text-xs" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)' }}>
                    <FileText size={11} style={{ color: '#4F46E5' }} />
                    <span style={{ color: 'var(--text-primary)' }}>{attachFile.name}</span>
                    <button onClick={() => setAttachFile(null)} style={{ color: 'var(--text-muted)', marginLeft: 'auto' }}><X size={11} /></button>
                  </div>
                )}
                <textarea ref={textareaRef} className="input-field resize-none" rows={3}
                  placeholder={isInternal ? 'Add an internal note (not visible to employee)...' : 'Write your reply...'}
                  value={reply} onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => { if (e.ctrlKey && e.key === 'Enter') handleSendReply(); }} />
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-2">
                    <button onClick={() => fileRef.current?.click()} className="p-1.5 rounded-lg hover:bg-black/5 transition-colors" style={{ color: 'var(--text-secondary)' }}>
                      <Paperclip size={14} />
                    </button>
                    <input ref={fileRef} type="file" className="hidden"
                      onChange={(e) => setAttachFile(e.target.files?.[0] || null)} />
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Ctrl+Enter to send</span>
                  </div>
                  <button onClick={handleSendReply} disabled={!reply.trim() || sending} className="btn-primary">
                    {sending ? <Loader2 size={13} className="animate-spin" /> : <><Send size={13} /> Send</>}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Audit Trail */}
          {id && <AuditTrail ticketId={id} />}
        </div>

        {/* ─── RIGHT: Sidebar ──────────────────────────────────── */}
        <div className="space-y-4">

          {/* Ticket Details */}
          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Ticket Details</h3>
            <div className="space-y-3">
              {[
                { label: 'Status', value: <TicketStatusBadge status={ticket.status} /> },
                { label: 'Priority', value: <TicketPriorityBadge priority={ticket.priority} /> },
                { label: 'Category', value: CATEGORY_LABELS[ticket.category] },
                ...(ticket.subCategory ? [{ label: 'Sub-category', value: ticket.subCategory }] : []),
                { label: 'Created', value: new Date(ticket.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) },
                { label: 'Last Updated', value: formatRelativeTime(ticket.updatedAt) },
                ...(ticket.assignedTeam ? [{ label: 'Assigned To', value: ticket.assignedTeam }] : []),
                ...(ticket.reopenCount > 0 ? [{ label: 'Reopened', value: `${ticket.reopenCount}×` }] : []),
              ].map((item: any) => (
                <div key={item.label} className="flex items-center justify-between py-1.5 text-xs" style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                  <span className="font-medium text-right" style={{ color: 'var(--text-primary)' }}>{item.value}</span>
                </div>
              ))}
            </div>
            {/* SLA */}
            <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--border-color)' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>SLA</span>
                <SLACountdown ticket={ticket} />
              </div>
            </div>
          </div>

          {/* Employee Info */}
          {emp && (
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Raised By</h3>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
                  style={{ background: getAvatarBg(emp.displayName) }}>
                  {getInitials(emp.displayName)}
                </div>
                <div>
                  <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{emp.displayName}</div>
                  <div className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>{emp.hrisEmployeeCode || emp.employeeCode}</div>
                </div>
              </div>
              <div className="space-y-2 text-xs">
                {emp.client && (
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>Client</span>
                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{emp.client.clientName}</span>
                  </div>
                )}
                {emp.department && (
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>Department</span>
                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{emp.department.name}</span>
                  </div>
                )}
                {emp.designation && (
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>Designation</span>
                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{emp.designation.name}</span>
                  </div>
                )}
                {emp.email && (
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>Email</span>
                    <a href={`mailto:${emp.email}`} className="font-medium truncate max-w-32" style={{ color: '#4F46E5' }}>{emp.email}</a>
                  </div>
                )}
                {emp.phone && (
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--text-secondary)' }}>Phone</span>
                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{emp.phone}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* HR Actions */}
          {isHR && !isClosed && !['CANCELLED'].includes(ticket.status) && (
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Actions</h3>
              <div className="space-y-2">

                {/* Status change */}
                <div>
                  <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Change Status</label>
                  <select className="input-field text-xs" value={ticket.status}
                    onChange={(e) => handleStatusChange(e.target.value as TicketStatus)}>
                    {STATUSES.filter((s) => !['CLOSED','CANCELLED'].includes(s)).map((s) => (
                      <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                </div>

                {/* Priority change */}
                <div>
                  <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Change Priority</label>
                  <select className="input-field text-xs" value={ticket.priority}
                    onChange={(e) => handlePriorityChange(e.target.value as TicketPriority)}>
                    {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
                  </select>
                </div>

                {/* Assign team */}
                <div>
                  <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Assign To Team</label>
                  <div className="flex gap-2">
                    <select className="input-field text-xs flex-1" value={assignTeam} onChange={(e) => setAssignTeam(e.target.value)}>
                      <option value="">Select team...</option>
                      {TEAMS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <button onClick={handleAssign} disabled={!assignTeam || assignLoading} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-40" style={{ background: '#4F46E5' }}>
                      {assignLoading ? <Loader2 size={11} className="animate-spin" /> : 'Assign'}
                    </button>
                  </div>
                </div>

                {/* Resolve */}
                {!['RESOLVED'].includes(ticket.status) && (
                  <button onClick={() => setShowResolve(true)} className="w-full py-2.5 rounded-xl text-sm font-semibold text-white transition-all mt-1" style={{ background: '#10B981' }}>
                    <CheckCircle2 size={14} className="inline mr-1.5" />Mark as Resolved
                  </button>
                )}

                {/* Escalate */}
                {!['ESCALATED'].includes(ticket.status) && (
                  <button onClick={handleEscalate} className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all" style={{ background: 'rgba(239,68,68,0.08)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)' }}>
                    <AlertTriangle size={14} className="inline mr-1.5" />Escalate
                  </button>
                )}

                {/* Close */}
                <button onClick={handleClose} className="w-full py-2 rounded-xl text-xs font-medium transition-all" style={{ background: 'rgba(100,116,139,0.08)', color: '#64748B', border: '1px solid rgba(100,116,139,0.2)' }}>
                  Close Ticket
                </button>
              </div>
            </div>
          )}

          {/* Feedback display (if already given) */}
          {ticket.feedbackRating && (
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Employee Feedback</h3>
              <div className="flex gap-1 mb-2">
                {[1,2,3,4,5].map((s) => (
                  <Star key={s} size={16} fill={s <= ticket.feedbackRating! ? '#F59E0B' : 'none'} style={{ color: '#F59E0B' }} />
                ))}
              </div>
              {ticket.feedbackComment && <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{ticket.feedbackComment}</p>}
              <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>{ticket.feedbackAt ? formatRelativeTime(ticket.feedbackAt) : ''}</p>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showResolve && id && (
          <ResolveModal ticketId={id} onClose={() => setShowResolve(false)} onSuccess={() => { setShowResolve(false); loadTicket(); }} />
        )}
        {showFeedback && id && (
          <FeedbackModal ticketId={id} onClose={() => setShowFeedback(false)} onSuccess={() => { setShowFeedback(false); loadTicket(); }} />
        )}
      </AnimatePresence>
    </div>
  );
}
