// ============================================================
// ADDRESS WORKFLOW SERVICE — Frontend API Client
// Handles API calls for address change frequency status & HR update request.
// ============================================================

import { useAuthStore } from '@/stores/authStore';

const API_BASE = '/api/employees/me/address';

function getAuthHeaders(): Record<string, string> {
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
    token = 'mock-token-employee';
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export interface AddressStatusResponse {
  limitAvailable: boolean;
  daysRemaining?: number;
  lastUpdatedAt?: string | null;
  message?: string;
}

export async function getAddressChangeStatus(): Promise<AddressStatusResponse> {
  const res = await fetch(`${API_BASE}/status`, {
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to fetch address status');
  }
  return data.data;
}

export async function submitAddressUpdateRequest(payload: {
  requestedValues: {
    currentAddress: string;
    city: string;
    state: string;
    pincode: string;
  };
  reason: string;
}): Promise<any> {
  const res = await fetch(`${API_BASE}/update-request`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to submit HR address update request');
  }
  return data.data;
}
