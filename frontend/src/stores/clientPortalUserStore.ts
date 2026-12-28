import { create } from 'zustand';
import { api } from '../services/api';

export interface PortalUser {
  id: string;
  clientId: string;
  clientName: string;
  clientCode: string;
  name: string;
  email: string;
  password?: string;
  role: 'Plant Manager' | 'Supervisor' | 'HR Coordinator';
  createdAt: string;
}

interface PortalUserStore {
  users: PortalUser[];
  fetchUsers: (clientId: string) => Promise<void>;
  addUser: (user: Omit<PortalUser, 'id' | 'createdAt'>) => Promise<PortalUser>;
  updateUser: (id: string, updates: Partial<Omit<PortalUser, 'id' | 'createdAt'>>) => Promise<void>;
  removeUser: (id: string) => Promise<void>;
  getUsersByClient: (clientId: string) => PortalUser[];
  findByEmail: (email: string) => PortalUser | undefined;
  loadFromStorage: () => void;
}

export const useClientPortalUserStore = create<PortalUserStore>((set, get) => ({
  users: [],

  fetchUsers: async (clientId) => {
    try {
      const res = await api.get(`/clients/${clientId}/portal-users`);
      set({ users: res.data });
    } catch (error) {
      console.error('Error fetching portal users:', error);
    }
  },

  addUser: async (payload) => {
    const res = await api.post(`/clients/${payload.clientId}/portal-users`, payload);
    const newUser = res.data;
    set({ users: [newUser, ...get().users] });
    return newUser;
  },

  updateUser: async (id, updates) => {
    const res = await api.put(`/clients/portal-users/${id}`, updates);
    const updatedUser = res.data;
    set({
      users: get().users.map((u) => (u.id === id ? { ...u, ...updatedUser } : u)),
    });
  },

  removeUser: async (id) => {
    await api.delete(`/clients/portal-users/${id}`);
    set({ users: get().users.filter((u) => u.id !== id) });
  },

  getUsersByClient: (clientId) => get().users.filter((u) => u.clientId === clientId),

  findByEmail: (email) => get().users.find((u) => u.email.toLowerCase() === email.toLowerCase()),

  loadFromStorage: () => {},
}));
