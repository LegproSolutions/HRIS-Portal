import type { Role } from './common';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  role: Role;
  avatar?: string;
  department?: string;
  title?: string;
  // Client scoping — Plant Managers and Supervisors are scoped to specific clients
  assignedClientId?: string;   // Primary client assignment
  assignedClientIds?: string[]; // Multiple client access (HR Admin gets all)
  // Client portal login context
  loginMode?: 'legpro' | 'client'; // 'client' when logged in via client portal credentials
  clientContext?: {
    clientId: string;
    clientName: string;
    clientCode: string;
  };
  mustChangePassword?: boolean;
  isOnboardingCompleted?: boolean;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
  refreshToken?: string;
}
