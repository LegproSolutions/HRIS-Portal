import { api } from './api';

export const attendanceService = {
  import: async (attendanceType: 'INTERNAL' | 'EXTERNAL', clientId: string | null, month: number, year: number, file: File) => {
    const formData = new FormData();
    formData.append('attendanceType', attendanceType);
    if (clientId) {
      formData.append('clientId', clientId);
    }
    formData.append('month', String(month));
    formData.append('year', String(year));
    formData.append('file', file);

    const res = await api.post('/attendance/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.data;
  },

  getUploadHistory: async (params?: any) => {
    const res = await api.get('/attendance/upload-history', { params });
    return res.data.data;
  },

  getUploadStats: async () => {
    const res = await api.get('/attendance/upload-stats');
    return res.data.data;
  },
};
