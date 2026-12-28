// ============================================================
// HELPDESK SERVICE — Frontend API Client
// Enterprise HRMS Ticket Management System
// ============================================================

import { useAuthStore } from '@/stores/authStore';

const API_BASE = '/api/helpdesk';

function getAuthToken(): string {
  let token = useAuthStore.getState().token;
  if (!token) token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
  if (!token) {
    try {
      const p = localStorage.getItem('legpro-auth');
      if (p) token = JSON.parse(p)?.state?.token || null;
    } catch {}
  }
  return token || 'mock-token-employee';
}

function getHeaders(json = true): Record<string, string> {
  const h: Record<string, string> = { 
    Authorization: `Bearer ${getAuthToken()}`,
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache'
  };
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

async function handleRes<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
  return data.data as T;
}

// ─── Types ────────────────────────────────────────────────────

export type TicketStatus =
  | 'NEW' | 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS'
  | 'WAITING_FOR_EMPLOYEE' | 'WAITING_FOR_INFO'
  | 'RESOLVED' | 'CLOSED' | 'REOPENED' | 'ESCALATED' | 'CANCELLED';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type TicketCategory =
  | 'PAYROLL' | 'LEAVE' | 'GENERAL' | 'HR_QUERY'
  | 'PROFILE_CORRECTION' | 'IT_SUPPORT' | 'COMPLIANCE' | 'FACILITY' | 'ASSET';

export interface TicketEmployee {
  id: string;
  displayName: string;
  employeeCode: string;
  hrisEmployeeCode?: string;
  email: string;
  phone?: string;
  profilePicture?: string;
  department?: { name: string };
  designation?: { name: string };
  client?: { clientName: string; clientCode: string };
  manager?: { displayName: string };
}

export interface TicketComment {
  id: string;
  ticketId: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
  updatedAt: string;
  author?: {
    id: string;
    email: string;
    employee?: { displayName: string; profilePicture?: string };
  };
}

export interface TicketAttachment {
  id: string;
  ticketId: string;
  fileName: string;
  fileUrl: string;
  fileSize?: number;
  mimeType?: string;
  createdAt: string;
}

export interface TicketAuditLog {
  id: string;
  ticketId: string;
  userId?: string;
  userName: string;
  action: string;
  oldValue?: string;
  newValue?: string;
  note?: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  ticketNumberYear?: number;
  organizationId: string;
  employeeId: string;
  category: TicketCategory;
  subCategory?: string;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTeam?: string;
  assignedToId?: string;
  assignedTo?: { id: string; email: string; employee?: { displayName: string } };
  resolvedSummary?: string;
  resolvedAt?: string;
  closedAt?: string;
  slaBreached: boolean;
  slaResponseAt?: string;
  slaResolutionAt?: string;
  reopenCount: number;
  feedbackRating?: number;
  feedbackComment?: string;
  feedbackAt?: string;
  escalatedAt?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  employee?: TicketEmployee;
  comments?: TicketComment[];
  attachments?: TicketAttachment[];
}

export interface TicketStats {
  total: number;
  new: number;
  open: number;
  assigned: number;
  inProgress: number;
  waitingForEmployee: number;
  resolved: number;
  closed: number;
  reopened: number;
  escalated: number;
  cancelled: number;
  urgent: number;
  slaBreached: number;
}

export interface TicketListResponse {
  tickets: Ticket[];
  total: number;
}

export interface CreateTicketPayload {
  category: TicketCategory;
  subCategory?: string;
  subject: string;
  description: string;
  priority: TicketPriority;
}

export interface TicketFilters {
  status?: TicketStatus | '';
  priority?: TicketPriority | '';
  category?: TicketCategory | '';
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  PAYROLL: 'Payroll',
  LEAVE: 'Leave',
  GENERAL: 'Attendance',
  HR_QUERY: 'HR Policy',
  PROFILE_CORRECTION: 'Profile / Documents',
  IT_SUPPORT: 'IT Support',
  COMPLIANCE: 'Compliance / Legal',
  FACILITY: 'Facility / Admin',
  ASSET: 'Asset / Equipment',
};

export const SUBCATEGORIES: Record<TicketCategory, string[]> = {
  PAYROLL: ['Salary not received', 'Salary discrepancy', 'Deduction issue', 'Payslip issue', 'Bank payment issue', 'Other'],
  LEAVE: ['Leave balance incorrect', 'Leave not approved', 'Leave cancellation', 'Leave policy query', 'Other'],
  GENERAL: ['Incorrect attendance marked', 'Late marking issue', 'Leave not updated in attendance', 'Shift schedule issue', 'Other'],
  HR_QUERY: ['Policy clarification', 'Salary revision', 'Promotion query', 'Transfer request', 'Bank account update', 'Offer letter', 'Joining letter', 'Onboarding issue', 'Other'],
  PROFILE_CORRECTION: ['Name correction', 'Date of birth correction', 'Address update', 'Document upload', 'Profile photo', 'Other'],
  IT_SUPPORT: ['System access issue', 'Password reset', 'Software installation', 'Hardware issue', 'Email issue', 'VPN access', 'Other'],
  COMPLIANCE: ['PF issue', 'ESIC issue', 'TDS query', 'Labour law query', 'Other'],
  FACILITY: ['Stationery request', 'Canteen issue', 'Transport issue', 'Maintenance request', 'Other'],
  ASSET: ['Laptop issue', 'Mobile device', 'Monitor', 'Keyboard / Mouse', 'Accessories', 'Other'],
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  NEW: 'New',
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  WAITING_FOR_EMPLOYEE: 'Waiting for Employee',
  WAITING_FOR_INFO: 'Waiting for Info',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REOPENED: 'Reopened',
  ESCALATED: 'Escalated',
  CANCELLED: 'Cancelled',
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Urgent',
};

// ─── API Functions ────────────────────────────────────────────

export async function createTicket(payload: CreateTicketPayload): Promise<Ticket> {
  const res = await fetch(`${API_BASE}/tickets`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
  return handleRes<Ticket>(res);
}

export async function getTickets(filters: TicketFilters = {}): Promise<TicketListResponse> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params.append(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tickets?${params}`, { headers: getHeaders() });
  return handleRes<TicketListResponse>(res);
}

export async function getTicket(id: string): Promise<Ticket> {
  const res = await fetch(`${API_BASE}/tickets/${id}`, { headers: getHeaders() });
  return handleRes<Ticket>(res);
}

export async function getStats(): Promise<TicketStats> {
  const res = await fetch(`${API_BASE}/stats`, { headers: getHeaders() });
  return handleRes<TicketStats>(res);
}

export async function addComment(ticketId: string, content: string, isInternal = false): Promise<TicketComment> {
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/comments`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ content, isInternal }),
  });
  return handleRes<TicketComment>(res);
}

export async function updateStatus(ticketId: string, status: TicketStatus, note?: string): Promise<Ticket> {
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/status`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify({ status, note }),
  });
  return handleRes<Ticket>(res);
}

export async function assignTicket(ticketId: string, assignedToId: string | null, assignedTeam: string | null): Promise<Ticket> {
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/assign`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify({ assignedToId, assignedTeam }),
  });
  return handleRes<Ticket>(res);
}

export async function changePriority(ticketId: string, priority: TicketPriority): Promise<Ticket> {
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/priority`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify({ priority }),
  });
  return handleRes<Ticket>(res);
}

export async function resolveTicket(ticketId: string, resolvedSummary: string): Promise<Ticket> {
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/resolve`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ resolvedSummary }),
  });
  return handleRes<Ticket>(res);
}

export async function closeTicket(ticketId: string): Promise<Ticket> {
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/close`, {
    method: 'POST',
    headers: getHeaders(),
  });
  return handleRes<Ticket>(res);
}

export async function reopenTicket(ticketId: string, reason: string): Promise<Ticket> {
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/reopen`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ reason }),
  });
  return handleRes<Ticket>(res);
}

export async function escalateTicket(ticketId: string, reason: string): Promise<Ticket> {
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/escalate`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ reason }),
  });
  return handleRes<Ticket>(res);
}

export async function submitFeedback(ticketId: string, rating: number, comment: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/feedback`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ rating, comment }),
  });
  await handleRes(res);
}

export async function getAuditTrail(ticketId: string): Promise<TicketAuditLog[]> {
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/audit`, { headers: getHeaders() });
  return handleRes<TicketAuditLog[]>(res);
}

export async function uploadAttachment(ticketId: string, file: File): Promise<TicketAttachment> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/tickets/${ticketId}/attachments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getAuthToken()}` },
    body: formData,
  });
  return handleRes<TicketAttachment>(res);
}

export async function getSLAConfigs() {
  const res = await fetch(`${API_BASE}/sla-config`, { headers: getHeaders() });
  return handleRes(res);
}

export async function getReports() {
  const res = await fetch(`${API_BASE}/reports`, { headers: getHeaders() });
  return handleRes(res);
}
