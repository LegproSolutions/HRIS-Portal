import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types/auth';
import type { Role } from '@/types/common';

interface AuthStore {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  switchRole: (role: Role) => void;
  updateUser: (partialUser: Partial<User>) => void;
}

// ─── LEGPRO Internal Users (login via LEGPRO tab) ───────────────────────────
export const mockUsers: Record<string, User> = {
  superadmin: {
    id: 'usr-superadmin',
    name: 'Arvind Mehta',
    email: 'arvind.mehta@legpro.com',
    role: 'superadmin',
    department: 'LEGPRO Management',
    title: 'Super Administrator',
    loginMode: 'legpro',
  },
  hr: {
    id: 'usr-hr',
    name: 'Sunita Joshi',
    email: 'sunita.joshi@legpro.com',
    role: 'hr',
    department: 'Human Resources',
    title: 'HR Manager',
    loginMode: 'legpro',
  },
  plant_manager: {
    id: 'usr-plant-mgr',
    name: 'Ravi Kumar',
    email: 'ravi.kumar@legpro.com',
    role: 'plant_manager',
    department: 'Client Operations',
    title: 'Plant Manager — UEL Electronics',
    assignedClientId: 'client-uel',
    assignedClientIds: ['client-uel'],
    loginMode: 'legpro',
  },
  supervisor: {
    id: 'usr-supervisor',
    name: 'Deepa Nair',
    email: 'deepa.nair@legpro.com',
    role: 'supervisor',
    department: 'Client Operations',
    title: 'Supervisor — CNH Industrial',
    assignedClientId: 'client-cnh',
    assignedClientIds: ['client-cnh'],
    loginMode: 'legpro',
  },
  payroll: {
    id: 'usr-payroll',
    name: 'Vikram Chaudhary',
    email: 'vikram.chaudhary@legpro.com',
    role: 'payroll',
    department: 'Finance & Payroll',
    title: 'Payroll Manager',
    loginMode: 'legpro',
  },
  manager: {
    id: 'usr-manager',
    name: 'Team Manager',
    email: 'manager@legpro.com',
    role: 'manager',
    department: 'Operations',
    title: 'Manager',
    loginMode: 'legpro',
  },
  teamlead: {
    id: 'usr-teamlead',
    name: 'Team Lead',
    email: 'teamlead@legpro.com',
    role: 'teamlead',
    department: 'Engineering',
    title: 'Team Lead',
    loginMode: 'legpro',
  },
  employee: {
    id: 'usr-employee',
    name: 'Employee User',
    email: 'employee@legpro.com',
    role: 'employee',
    department: 'Operations',
    title: 'Staff Member',
    loginMode: 'legpro',
  },
};

// ─── Client Portal Users (unique credentials per plant manager, scoped to a client) ─
// Format: email → { password, user profile }
export interface ClientPortalUser {
  password: string;
  user: User;
}

export const clientPortalUsers: Record<string, ClientPortalUser> = {
  // ── CNH Industrial ─────────────────────────────────────────────────────────
  'arvinder.singh@cnh-portal.com': {
    password: 'Arvinder@CNH',
    user: {
      id: 'cp-arvinder-cnh',
      name: 'Arvinder Singh',
      email: 'arvinder.singh@cnh-portal.com',
      role: 'client_admin',
      department: 'Site Operations',
      title: 'Plant Manager',
      loginMode: 'client',
      assignedClientId: 'client-cnh',
      clientContext: {
        clientId: 'client-cnh',
        clientName: 'CNH Industrial',
        clientCode: 'CNH001',
      },
    },
  },
  'deepa.nair@cnh-portal.com': {
    password: 'Deepa@CNH',
    user: {
      id: 'cp-deepa-cnh',
      name: 'Deepa Nair',
      email: 'deepa.nair@cnh-portal.com',
      role: 'client_admin',
      department: 'Site Operations',
      title: 'Supervisor',
      loginMode: 'client',
      assignedClientId: 'client-cnh',
      clientContext: {
        clientId: 'client-cnh',
        clientName: 'CNH Industrial',
        clientCode: 'CNH001',
      },
    },
  },

  // ── UEL Electronics ────────────────────────────────────────────────────────
  'ravi.kumar@uel-portal.com': {
    password: 'Ravi@UEL',
    user: {
      id: 'cp-ravi-uel',
      name: 'Ravi Kumar',
      email: 'ravi.kumar@uel-portal.com',
      role: 'client_admin',
      department: 'Site Operations',
      title: 'Plant Manager',
      loginMode: 'client',
      assignedClientId: 'client-uel',
      clientContext: {
        clientId: 'client-uel',
        clientName: 'UEL Electronics',
        clientCode: 'UEL004',
      },
    },
  },

  // ── Lava International ─────────────────────────────────────────────────────
  'priya.patel@lava-portal.com': {
    password: 'Priya@Lava',
    user: {
      id: 'cp-priya-lava',
      name: 'Priya Patel',
      email: 'priya.patel@lava-portal.com',
      role: 'client_admin',
      department: 'Site Operations',
      title: 'Plant Manager',
      loginMode: 'client',
      assignedClientId: 'client-lava',
      clientContext: {
        clientId: 'client-lava',
        clientName: 'Lava International',
        clientCode: 'LAVA002',
      },
    },
  },

  // ── ITC Limited ────────────────────────────────────────────────────────────
  'rahul.sharma@itc-portal.com': {
    password: 'Rahul@ITC',
    user: {
      id: 'cp-rahul-itc',
      name: 'Rahul Sharma',
      email: 'rahul.sharma@itc-portal.com',
      role: 'client_admin',
      department: 'Site Operations',
      title: 'Plant Manager',
      loginMode: 'client',
      assignedClientId: 'client-itc',
      clientContext: {
        clientId: 'client-itc',
        clientName: 'ITC Limited',
        clientCode: 'ITC003',
      },
    },
  },

  // ── Motherson Sumi ─────────────────────────────────────────────────────────
  'sandeep.gupta@mss-portal.com': {
    password: 'Sandeep@MSS',
    user: {
      id: 'cp-sandeep-mss',
      name: 'Sandeep Gupta',
      email: 'sandeep.gupta@mss-portal.com',
      role: 'client_admin',
      department: 'Site Operations',
      title: 'Plant Manager',
      loginMode: 'client',
      assignedClientId: 'client-motherson',
      clientContext: {
        clientId: 'client-motherson',
        clientName: 'Motherson Sumi Systems',
        clientCode: 'MSS005',
      },
    },
  },
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (user, token) => set({ user, token, isAuthenticated: true }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
      switchRole: (role) => {
        const user = mockUsers[role];
        if (user) set({ user, token: `mock-token-${role}`, isAuthenticated: true });
      },
      updateUser: (partialUser) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...partialUser } : null,
        })),
    }),
    {
      name: 'legpro-auth',
    }
  )
);
