// ============================================================
// LEGPRO HRIS — Client Types
// ============================================================

import type { ClientStatus } from './common';

export interface Client {
  id: string;
  clientName: string;
  clientCode: string;
  industry: string;
  address: string;
  contactPerson: string;
  contactNumber: string;
  email?: string;
  gstNumber?: string;
  gstType?: string;
  agreementType?: string;
  attendanceCycle?: string;
  maxSalary?: string;
  copyAgreement?: string;
  contractStartDate?: string;
  contractEndDate?: string;
  status: ClientStatus;
  organizationType: 'INTERNAL' | 'EXTERNAL';
  // Stats (aggregated)
  totalEmployees: number;
  activeEmployees: number;
  pendingApprovals: number;
  // Meta
  createdAt: string;
  updatedAt: string;
  // Hierarchical
  units?: string[];
  attendanceSource?: 'INTERNAL' | 'CLIENT_UPLOAD';
  excelMapping?: Record<string, string>;
  legalCompanyName?: string;
  companyType?: string;
  logo?: string;
  website?: string;
  primaryContactDesignation?: string;
  alternateMobile?: string;
  addressLine1?: string;
  addressLine2?: string;
  country?: string;
  state?: string;
  city?: string;
  pincode?: string;
  pan?: string;
  tan?: string;
  cin?: string;
  services?: string[];
  clientStartDate?: string;
  expectedEmployeeCount?: string | number;
  accountManagerId?: string;
}

export interface CreateClientPayload {
  clientName: string;
  clientCode: string;
  industry: string;
  address: string;
  contactPerson: string;
  contactNumber: string;
  email?: string;
  gstNumber?: string;
  gstType?: string;
  agreementType?: string;
  attendanceCycle?: string;
  maxSalary?: string;
  copyAgreement?: string;
  contractStartDate?: string;
  contractEndDate?: string;
  organizationType?: 'INTERNAL' | 'EXTERNAL';
  units?: string[];
  attendanceSource?: 'INTERNAL' | 'CLIENT_UPLOAD';
  excelMapping?: Record<string, string>;
  legalCompanyName?: string;
  companyType?: string;
  logo?: string;
  website?: string;
  primaryContactDesignation?: string;
  alternateMobile?: string;
  addressLine1?: string;
  addressLine2?: string;
  country?: string;
  state?: string;
  city?: string;
  pincode?: string;
  pan?: string;
  tan?: string;
  cin?: string;
  services?: string[];
  clientStartDate?: string;
  expectedEmployeeCount?: string | number;
  accountManagerId?: string;
  createAdminAccount?: boolean;
  adminName?: string;
  adminEmail?: string;
  adminMobile?: string;
  adminRole?: string;
  status?: string;
}

export type UpdateClientPayload = Partial<CreateClientPayload> & {
  status?: ClientStatus;
};
