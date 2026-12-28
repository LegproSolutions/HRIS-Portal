// ============================================================
// PROFILE UPDATE SERVICE — Frontend API Client
// Handles all API calls for profile update requests,
// bank change requests, HR actions, and my requests tracking.
// ============================================================

const API_BASE = '/api/profile';

import { useAuthStore } from '@/stores/authStore';

function getAuthToken(): string {
  let token = useAuthStore.getState().token;
  if (!token) {
    token = localStorage.getItem('token') || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
  }
  if (!token) {
    try {
      const persisted = localStorage.getItem('legpro-auth');
      if (persisted) {
        const parsed = JSON.parse(persisted);
        token = parsed?.state?.token || null;
      }
    } catch {}
  }
  if (!token) {
    throw new Error('You must be signed in to access profile update requests.');
  }
  return token;
}

function getAuthHeaders(includeContentType = true): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function handleResponse(res: Response) {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || `Request failed with status ${res.status}`);
  }
  return data;
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — My Requests
// ─────────────────────────────────────────────────────────────

/**
 * Fetch all profile update requests for the logged-in employee.
 */
export async function getMyProfileUpdateRequests(): Promise<ProfileUpdateRequest[]> {
  const res = await fetch(`${API_BASE}/update-requests/my`, {
    headers: getAuthHeaders(),
  });
  const data = await handleResponse(res);
  return data.data ?? [];
}

/**
 * Cancel a pending profile update request.
 */
export async function cancelProfileUpdateRequest(requestId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/update-requests/${requestId}/cancel`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
  });
  await handleResponse(res);
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — Direct Edit
// ─────────────────────────────────────────────────────────────

/**
 * Directly update DIRECT_EDIT-level fields.
 * The backend will reject any READ_ONLY or UPDATE_REQUEST fields.
 */
export async function directEditProfile(fields: Record<string, unknown>): Promise<{ success: boolean; updatedFields: string[] }> {
  const res = await fetch(`${API_BASE}/direct-edit`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(fields),
  });
  const data = await handleResponse(res);
  return data.data;
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — Bank Update Request
// ─────────────────────────────────────────────────────────────

export interface BankUpdatePayload {
  bankName: string;
  accountNumber: string;
  confirmAccountNumber?: string;
  ifscCode: string;
  accountHolderName: string;
  branchName?: string;
  accountType?: string;
  reason?: string;
  reasonOther?: string;
}

/**
 * Submit a bank update request with a mandatory proof document.
 * Uses multipart/form-data (no Content-Type header — browser sets boundary).
 */
export async function submitBankUpdateRequest(
  data: BankUpdatePayload,
  proofFile: File
): Promise<ProfileUpdateRequest> {
  const token = getAuthToken();
  const formData = new FormData();
  formData.append('proofDocument', proofFile);
  Object.entries(data).forEach(([key, val]) => {
    if (val !== undefined && val !== null) formData.append(key, String(val));
  });

  const res = await fetch(`${API_BASE}/update-requests/bank`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const json = await handleResponse(res);
  return json.data;
}

// ─────────────────────────────────────────────────────────────
// HR — All Requests
// ─────────────────────────────────────────────────────────────

export interface RequestFilters {
  status?: string;
  requestType?: string;
  employeeName?: string;
  employeeCode?: string;
  requestNo?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedRequests {
  data: ProfileUpdateRequest[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * HR: Get all profile update requests with filters and pagination.
 */
export async function getAllProfileUpdateRequests(filters: RequestFilters = {}): Promise<PaginatedRequests> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params.append(k, String(v));
  });

  const res = await fetch(`${API_BASE}/update-requests?${params.toString()}`, {
    headers: getAuthHeaders(),
  });
  const data = await handleResponse(res);
  return data.data;
}

/**
 * HR: Get single request by ID.
 */
export async function getProfileUpdateRequestById(requestId: string): Promise<ProfileUpdateRequest> {
  const res = await fetch(`${API_BASE}/update-requests/${requestId}`, {
    headers: getAuthHeaders(),
  });
  const data = await handleResponse(res);
  return data.data;
}

/**
 * HR: Approve a profile update request.
 */
export async function approveProfileUpdateRequest(requestId: string, hrRemarks?: string): Promise<ProfileUpdateRequest> {
  const res = await fetch(`${API_BASE}/update-requests/${requestId}/approve`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ hrRemarks }),
  });
  const data = await handleResponse(res);
  return data.data;
}

/**
 * HR: Reject a profile update request. hrRemarks is mandatory.
 */
export async function rejectProfileUpdateRequest(requestId: string, hrRemarks: string): Promise<ProfileUpdateRequest> {
  const res = await fetch(`${API_BASE}/update-requests/${requestId}/reject`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ hrRemarks }),
  });
  const data = await handleResponse(res);
  return data.data;
}

/**
 * HR: Perform bank verification check on a request.
 */
export async function verifyBankRequest(requestId: string): Promise<{ success: boolean; verificationStatus: string; message: string; request: ProfileUpdateRequest }> {
  const res = await fetch(`${API_BASE}/update-requests/${requestId}/verify`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  const data = await handleResponse(res);
  return data.data;
}

/**
 * HR: Update status of a request (e.g. UNDER_REVIEW, VERIFICATION_FAILED).
 */
export async function updateRequestStatus(requestId: string, status: string, hrRemarks?: string): Promise<ProfileUpdateRequest> {
  const res = await fetch(`${API_BASE}/update-requests/${requestId}/status`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ status, hrRemarks }),
  });
  const data = await handleResponse(res);
  return data.data;
}

/**
 * EMPLOYEE / HR: Get full bank account history & request history for an employee.
 */
export async function getBankHistory(employeeId: string = 'me'): Promise<{ bankAccounts: any[]; requests: ProfileUpdateRequest[] }> {
  const res = await fetch(`${API_BASE}/bank-history/${employeeId}`, {
    headers: getAuthHeaders(),
  });
  const data = await handleResponse(res);
  return data.data;
}

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

export interface ProfileUpdateRequest {
  id: string;
  requestNo: string;
  employeeId: string;
  requestType: 'BANK_DETAILS' | 'CONTACT_INFO' | 'EMERGENCY_CONTACT' | 'ADDRESS';
  oldValues: Record<string, unknown>;
  requestedValues: Record<string, unknown>;
  proofDocumentUrl?: string;
  proofDocumentName?: string;
  proofDocumentSize?: number;
  status: 'PENDING' | 'UNDER_REVIEW' | 'VERIFICATION_FAILED' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  hrRemarks?: string;
  createdAt: string;
  updatedAt: string;
  // Populated when fetched by HR
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    displayName: string;
    employeeCode: string;
    hrisEmployeeCode?: string;
    email: string;
    profilePicture?: string;
    department?: { name: string };
    designation?: { name: string };
    client?: { clientName: string };
  };
}
