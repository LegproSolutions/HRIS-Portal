import React from 'react';
import { TicketStatus, STATUS_LABELS } from '@/services/helpdeskService';

const statusConfig: Record<TicketStatus, { class: string; dot?: string }> = {
  NEW: { class: 'badge-info' },
  OPEN: { class: 'badge-info' },
  ASSIGNED: { class: 'badge-neutral' },
  IN_PROGRESS: { class: 'badge-warning' },
  WAITING_FOR_EMPLOYEE: { class: 'badge-neutral' },
  WAITING_FOR_INFO: { class: 'badge-neutral' },
  RESOLVED: { class: 'badge-success' },
  CLOSED: { class: 'badge-neutral' },
  REOPENED: { class: 'badge-warning' },
  ESCALATED: { class: 'badge-danger' },
  CANCELLED: { class: 'badge-neutral' },
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const cfg = statusConfig[status] || { class: 'badge-neutral' };
  return <span className={cfg.class}>{STATUS_LABELS[status] || status}</span>;
}
