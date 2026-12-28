import { api } from './api';

export interface HRDashboardFilters {
  type?: 'ALL' | 'INTERNAL' | 'EXTERNAL';
  clientId?: string;
  date?: string;
}

export const hrDashboardService = {
  getDashboardData: async (filters: HRDashboardFilters) => {
    const params = new URLSearchParams();
    if (filters.type) params.append('type', filters.type);
    if (filters.clientId && filters.clientId !== 'all') params.append('clientId', filters.clientId);
    if (filters.date) params.append('date', filters.date);
    
    const response = await api.get(`/dashboard/hr?${params.toString()}`);
    return response.data.data;
  }
};
