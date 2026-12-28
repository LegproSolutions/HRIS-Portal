import { create } from 'zustand';
import axios from 'axios';
import { useAuthStore } from './authStore';

export interface ClientDocument {
  id: string;
  clientId: string;
  name: string;
  category: string;
  description?: string;
  fileUrl: string;
  fileSize?: number;
  mimeType?: string;
  documentDate?: string;
  expiryDate?: string;
  status: string;
  uploadedBy?: { id: string; email: string; employee?: { firstName: string; lastName: string } };
  createdAt: string;
}

interface ClientDocumentState {
  documents: ClientDocument[];
  loading: boolean;
  error: string | null;
  fetchDocuments: (clientId: string) => Promise<void>;
  uploadDocument: (clientId: string, formData: FormData) => Promise<void>;
  updateDocument: (clientId: string, docId: string, data: any) => Promise<void>;
  deleteDocument: (clientId: string, docId: string) => Promise<void>;
}

export const useClientDocumentStore = create<ClientDocumentState>((set, get) => ({
  documents: [],
  loading: false,
  error: null,

  fetchDocuments: async (clientId) => {
    set({ loading: true, error: null });
    try {
      const token = useAuthStore.getState().token;
      const res = await axios.get(`/api/clients/${clientId}/documents`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      set({ documents: res.data, loading: false });
    } catch (error: any) {
      set({ loading: false, error: error.response?.data?.message || 'Failed to fetch documents' });
    }
  },

  uploadDocument: async (clientId, formData) => {
    set({ loading: true, error: null });
    try {
      const token = useAuthStore.getState().token;
      await axios.post(`/api/clients/${clientId}/documents`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      await get().fetchDocuments(clientId);
    } catch (error: any) {
      set({ loading: false, error: error.response?.data?.message || 'Failed to upload document' });
      throw error;
    }
  },

  updateDocument: async (clientId, docId, data) => {
    set({ loading: true, error: null });
    try {
      const token = useAuthStore.getState().token;
      await axios.put(`/api/clients/${clientId}/documents/${docId}`, data, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await get().fetchDocuments(clientId);
    } catch (error: any) {
      set({ loading: false, error: error.response?.data?.message || 'Failed to update document' });
      throw error;
    }
  },

  deleteDocument: async (clientId, docId) => {
    set({ loading: true, error: null });
    try {
      const token = useAuthStore.getState().token;
      await axios.delete(`/api/clients/${clientId}/documents/${docId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await get().fetchDocuments(clientId);
    } catch (error: any) {
      set({ loading: false, error: error.response?.data?.message || 'Failed to delete document' });
      throw error;
    }
  }
}));
