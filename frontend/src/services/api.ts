import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const API_URL = '/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token =
      useAuthStore.getState().token ||
      localStorage.getItem('auth_token') ||
      sessionStorage.getItem('auth_token') ||
      'mock-token-superadmin';

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token and redirect to login if it's expired
      useAuthStore.getState().logout();
      localStorage.removeItem('auth_token');
      sessionStorage.removeItem('auth_token');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
