import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, AlertTriangle, CheckCircle2, UserCheck, Paperclip, Star,
  RefreshCw, Shield, MessageSquare, CornerDownRight, Lock, ChevronDown, ChevronUp
} from 'lucide-react';
import { getAuditTrail, TicketAuditLog } from '@/services/helpdeskService';
import { formatRelativeTime } from '@/lib/utils';

const ACTION_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  TICKET_CREATED:      { label: 'Ticket Created',      icon: MessageSquare, color: '#4F46E5' },
  TICKET_RESOLVED:     { label: 'Ticket Resolved',     icon: CheckCircle2,  color: '#10B981' },
  TICKET_CLOSED:       { label: 'Ticket Closed',       icon: Shield,        color: '#64748B' },
  TICKET_REOPENED:     { label: 'Ticket Reopened',     icon: RefreshCw,     color: '#F59E0B' },
  TICKET_ASSIGNED:     { label: 'Ticket Assigned',     icon: UserCheck,     color: '#4F46E5' },
  TICKET_ESCALATED:    { label: 'Escalated',           icon: AlertTriangle, color: '#EF4444' },
  STATUS_CHANGED:      { label: 'Status Changed',      icon: CornerDownRight,color: '#6366F1' },
  PRIORITY_CHANGED:    { label: 'Priority Changed',    icon: AlertTriangle, color: '#F59E0B' },
  COMMENT_ADDED:       { label: 'Reply Added',         icon: MessageSquare, color: '#06B6D4' },
  INTERNAL_NOTE_ADDED: { label: 'Internal Note Added', icon: Lock,          color: '#F59E0B' },
  ATTACHMENT_ADDED:    { label: 'Attachment Added',    icon: Paperclip,     color: '#8B5CF6' },
  FEEDBACK_SUBMITTED:  { label: 'Feedback Submitted',  icon: Star,          color: '#F59E0B' },
};

export function AuditTrail({ ticketId }: { ticketId: string }) {
  const [logs, setLogs] = useState<TicketAuditLog[] | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open || logs !== null) return;
    getAuditTrail(ticketId).then(setLogs).catch(console.error);
  }, [open, ticketId]);

  return (
    <div className="glass-card overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-4">
        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Audit Trail</span>
        {open ? <ChevronUp size={14} style={{ color: 'var(--text-secondary)' }} /> : <ChevronDown size={14} style={{ color: 'var(--text-secondary)' }} />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="px-4 pb-4">
              {logs === null ? (
                <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-10 rounded-xl" />)}</div>
              ) : logs.length === 0 ? (
                <p className="text-xs text-center py-4" style={{ color: 'var(--text-muted)' }}>No audit records yet.</p>
              ) : (
                <div className="relative">
                  <div className="absolute left-3.5 top-0 bottom-0 w-px" style={{ background: 'var(--border-color)' }} />
                  <div className="space-y-4">
                    {logs.map((log) => {
                      const cfg = ACTION_CONFIG[log.action] || { label: log.action.replace(/_/g, ' '), icon: Clock, color: '#64748B' };
                      const Icon = cfg.icon;
                      return (
                        <div key={log.id} className="flex items-start gap-3 pl-1">
                          <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 relative z-10" style={{ background: cfg.color + '20', border: `1px solid ${cfg.color}40` }}>
                            <Icon size={10} style={{ color: cfg.color }} />
                          </div>
                          <div className="flex-1 pt-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{cfg.label}</span>
                              {log.oldValue && log.newValue && (
                                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                  <span className="line-through">{log.oldValue}</span> → <span className="font-medium" style={{ color: '#4F46E5' }}>{log.newValue}</span>
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{log.userName}</span>
                              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{formatRelativeTime(log.createdAt)}</span>
                            </div>
                            {log.note && <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{log.note}</p>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
