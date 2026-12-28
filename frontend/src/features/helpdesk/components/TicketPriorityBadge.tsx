import React from 'react';
import { TicketPriority, PRIORITY_LABELS } from '@/services/helpdeskService';
import { AlertTriangle } from 'lucide-react';

const priorityConfig: Record<TicketPriority, { class: string; icon?: boolean }> = {
  LOW: { class: 'badge-neutral' },
  MEDIUM: { class: 'badge-info' },
  HIGH: { class: 'badge-warning' },
  CRITICAL: { class: 'badge-danger', icon: true },
};

export function TicketPriorityBadge({ priority }: { priority: TicketPriority }) {
  const cfg = priorityConfig[priority] || { class: 'badge-neutral' };
  return (
    <span className={`${cfg.class} inline-flex items-center gap-1`}>
      {cfg.icon && <AlertTriangle size={10} />}
      {PRIORITY_LABELS[priority] || priority}
    </span>
  );
}
