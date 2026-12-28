import { api } from './api';

// ─── Offer Letters ────────────────────────────────────────────────────────────

export const offerLetterApi = {
  create: (data: any) => api.post('/offer-letters', data).then(r => r.data.data),
  createBulk: (rows: any[], batchId: string) =>
    api.post('/offer-letters/bulk', { rows, batchId }).then(r => r.data.data),
  list: (params?: { status?: string; search?: string }) =>
    api.get('/offer-letters', { params }).then(r => r.data.data),
  getOne: (id: string) => api.get(`/offer-letters/${id}`).then(r => r.data.data),
  stats: () => api.get('/offer-letters/stats').then(r => r.data.data),
  send: (id: string, email: string) => api.put(`/offer-letters/${id}/send`, { email }).then(r => r.data.data),
  revoke: (id: string) => api.delete(`/offer-letters/${id}`).then(r => r.data.data),
  addEmployee: (id: string) => api.post(`/offer-letters/${id}/add-employee`).then(r => r.data.data),
};

// ─── Joining Letters ──────────────────────────────────────────────────────────

export const joiningLetterApi = {
  list: (params?: { status?: string; search?: string }) =>
    api.get('/joining-letters', { params }).then(r => r.data.data),
  getOne: (id: string) => api.get(`/joining-letters/${id}`).then(r => r.data.data),
  getMine: () => api.get('/joining-letters/me').then(r => r.data.data),
  stats: () => api.get('/joining-letters/stats').then(r => r.data.data),
  send: (id: string) => api.put(`/joining-letters/${id}/send`).then(r => r.data.data),
};

// ─── Excel Template Generator (client-side, no xlsx needed for export) ────────

export function generateOfferLetterTemplate(): void {
  const headers = [
    'Candidate Name', 'Email', 'Mobile', 'Gender', 'Date of Birth',
    'Department', 'Designation', 'Client Name', 'Work Location',
    'Employment Type', 'Joining Date', 'Annual CTC', 'Reporting Manager',
    'Employee Code', 'Probation Period', 'Company Name', 'Address',
  ];

  const sampleRow = [
    'Rahul Sharma', 'rahul.sharma@example.com', '+91 98765 43210', 'Male', '1995-06-15',
    'Engineering', 'Software Engineer', 'Google India', 'Bangalore, Karnataka',
    'Full-time, Permanent', '2026-08-01', '600000', 'Priya Sharma',
    'EMP-1001', '6 Months', 'LEGPRO Technologies Pvt. Ltd.', 'Bangalore',
  ];

  // Build CSV content
  const rows = [headers, sampleRow];
  const csvContent = rows.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'offer_letter_template.csv';
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Parse uploaded CSV/Excel rows ────────────────────────────────────────────

export interface BulkCandidateRow {
  candidateName: string;
  candidateEmail: string;
  candidateMobile?: string;
  gender?: string;
  dob?: string;
  department?: string;
  designation: string;
  clientName?: string;
  workLocation?: string;
  employmentType?: string;
  joiningDate?: string;
  annualCTC?: number;
  reportingManager?: string;
  employeeCode?: string;
  probationPeriod?: string;
  companyName?: string;
  address?: string;
  _rowIndex: number;
  _errors: string[];
  _valid: boolean;
}

export function parseCSVRows(text: string): BulkCandidateRow[] {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.replace(/^"|"$/g, '').trim());

  return lines.slice(1).map((line, idx) => {
    const values = line.split(',').map(v => v.replace(/^"|"$/g, '').trim());
    const get = (name: string) => {
      const i = headers.findIndex(h => h.toLowerCase().replace(/\s+/g, ' ') === name.toLowerCase().replace(/\s+/g, ' '));
      return i >= 0 ? values[i] ?? '' : '';
    };

    const row: BulkCandidateRow = {
      candidateName: get('Candidate Name') || get('candidate name'),
      candidateEmail: get('Email') || get('email'),
      candidateMobile: get('Mobile') || get('mobile') || undefined,
      gender: get('Gender') || get('gender') || undefined,
      dob: get('Date of Birth') || get('date of birth') || undefined,
      department: get('Department') || undefined,
      designation: get('Designation'),
      clientName: get('Client Name') || undefined,
      workLocation: get('Work Location') || undefined,
      employmentType: get('Employment Type') || 'Full-time, Permanent',
      joiningDate: get('Joining Date') || undefined,
      annualCTC: parseFloat(get('Annual CTC') || '0') || undefined,
      reportingManager: get('Reporting Manager') || undefined,
      employeeCode: get('Employee Code') || undefined,
      probationPeriod: get('Probation Period') || '6 Months',
      companyName: get('Company Name') || 'LEGPRO Technologies Pvt. Ltd.',
      address: get('Address') || undefined,
      _rowIndex: idx + 2,
      _errors: [],
      _valid: true,
    };

    // Validation
    if (!row.candidateName) row._errors.push('Candidate Name is required');
    if (!row.candidateEmail) row._errors.push('Email is required');
    if (row.candidateEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.candidateEmail)) {
      row._errors.push('Invalid email format');
    }
    if (!row.designation) row._errors.push('Designation is required');
    if (row._errors.length > 0) row._valid = false;

    return row;
  }).filter(r => r.candidateName || r.candidateEmail); // skip completely blank rows
}
