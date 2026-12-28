import { api } from './api';

export const authService = {
  login: async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    return res.data.data;
  },
  logout: async () => {
    const res = await api.post('/auth/logout');
    return res.data;
  },
  changePassword: async (password: string) => {
    const res = await api.post('/auth/change-password', { password });
    return res.data;
  },
};
