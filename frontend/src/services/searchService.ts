import { api } from './api';

export interface SearchResults {
  employees: {
    id: string;
    employeeId: string;
    firstName: string;
    lastName: string;
    department?: { name: string };
    designation?: { title: string };
  }[];
  clients: {
    id: string;
    clientId: string;
    clientName: string;
    status: string;
  }[];
  tickets: {
    id: string;
    ticketNumber: string;
    subject: string;
    status: string;
    priority: string;
  }[];
}

export const globalSearch = async (query: string): Promise<SearchResults> => {
  const res = await api.get('/search', { params: { q: query } });
  return res.data;
};
