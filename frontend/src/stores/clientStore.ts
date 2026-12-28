// ============================================================
// LEGPRO HRIS — Client Store (Zustand)
// Holds the list of clients and the currently selected client context.
// Plant Managers operate within their assigned client scope.
// ============================================================

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Client } from '@/types/client';
import { clientService } from '@/services/clientService';

interface ClientStore {
  clients: Client[];
  selectedClientId: string | null;   // Active client context (for Plant Manager scoping)
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchClients: () => Promise<void>;
  selectClient: (id: string | null) => void;
  getClientById: (id: string) => Client | undefined;
  addClient: (client: Client) => void;
  updateClientInStore: (id: string, updates: Partial<Client>) => void;
  removeClient: (id: string) => void;
  // Called automatically when a client_admin logs in to scope all data
  loginAsClient: (clientId: string) => void;
}

export const useClientStore = create<ClientStore>()(
  persist(
    (set, get) => ({
      clients: [],
      selectedClientId: null,
      isLoading: false,
      error: null,

      fetchClients: async () => {
        set({ isLoading: true, error: null });
        try {
          const clients = await clientService.list();
          set({ clients, isLoading: false });
        } catch (err) {
          set({ error: 'Failed to load clients', isLoading: false });
        }
      },

      selectClient: (id) => set({ selectedClientId: id }),

      getClientById: (id) => get().clients.find((c) => c.id === id),

      addClient: (client) =>
        set((state) => ({ clients: [client, ...state.clients] })),

      updateClientInStore: (id, updates) =>
        set((state) => ({
          clients: state.clients.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        })),

      removeClient: (id) =>
        set((state) => ({
          clients: state.clients.filter((c) => c.id !== id),
          selectedClientId: state.selectedClientId === id ? null : state.selectedClientId,
        })),

      loginAsClient: (clientId) => set({ selectedClientId: clientId }),
    }),
    {
      name: 'legpro-clients',
      partialize: (state) => ({ selectedClientId: state.selectedClientId }),
    }
  )
);
