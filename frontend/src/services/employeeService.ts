// ============================================================
// LEGPRO HRIS — Employee Service
// Exposes CRUD and status transition flows for onboarding/staffing.
// ============================================================

import { MockEmployeeAdapter } from './adapters/mockEmployeeAdapter';
import type { Employee, CreateEmployeePayload } from '../types/employee';

const adapter = new MockEmployeeAdapter();

export const employeeService = {
  list: (params?: { clientId?: string; status?: string; search?: string; limit?: number }) => adapter.list(params),
  get: (id: string) => adapter.get(id),
  getMyProfile: () => adapter.getMyProfile(),
  create: (payload: CreateEmployeePayload & { clientId?: string; customFields?: Record<string, any> }) => adapter.create(payload),
  update: (id: string, payload: Partial<Employee>) => adapter.update(id, payload),
  delete: (id: string) => adapter.delete(id),
  submitForApproval: (id: string) => adapter.submitForApproval(id),
  approve: (id: string) => adapter.approve(id),
  reject: (id: string, reason: string) => adapter.reject(id, reason),
};
