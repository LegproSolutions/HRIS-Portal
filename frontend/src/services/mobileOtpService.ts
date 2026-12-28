// ============================================================
// MOBILE OTP SERVICE — Frontend API Client
// Handles API calls for requesting OTP, verifying OTP, and mobile status.
// ============================================================

const API_BASE = '/api/employees/me/mobile';

import { useAuthStore } from '@/stores/authStore';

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

export interface MobileStatusResponse {
  canChange: boolean;
  isBlocked?: boolean;
  blockRemainingMinutes?: number;
  daysRemaining?: number;
  message?: string;
  currentPhone?: string | null;
}

export interface RequestOtpResponse {
  success: boolean;
  message: string;
  sessionToken: string;
  expiresAt: number;
  debugOtp?: string;
}

export interface VerifyOtpResponse {
  success: boolean;
  message: string;
  newMobile: string;
}

export async function getMobileChangeStatus(): Promise<MobileStatusResponse> {
  const res = await fetch(`${API_BASE}/status`, {
    headers: getAuthHeaders(),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to fetch mobile status');
  }
  return data.data;
}

export async function requestMobileOtp(newMobile: string): Promise<RequestOtpResponse> {
  const res = await fetch(`${API_BASE}/request-otp`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ newMobile }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to request OTP');
  }
  return data.data;
}

export async function verifyMobileOtp(sessionToken: string, otpCode: string): Promise<VerifyOtpResponse> {
  const res = await fetch(`${API_BASE}/verify-otp`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ sessionToken, otpCode }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to verify OTP');
  }
  return data.data;
}

export async function requestIdentityOtp(phone?: string): Promise<RequestOtpResponse> {
  const res = await fetch(`${API_BASE}/request-identity-otp`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ phone }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to request identity OTP');
  }
  return data.data;
}

export async function verifyIdentityOtp(sessionToken: string, otpCode: string): Promise<VerifyOtpResponse> {
  const res = await fetch(`${API_BASE}/verify-identity-otp`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ sessionToken, otpCode }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to verify identity OTP');
  }
  return data.data;
}
