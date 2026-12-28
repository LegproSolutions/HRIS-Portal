// ============================================================
// LEGPRO HRIS — API Service Layer Interfaces
// Base adapter interfaces — mock or real (Axios) adapters implement these
// ============================================================

import type { Client, CreateClientPayload, UpdateClientPayload } from '../../types/client';
import type { ClientFormSchema, FormField, ClientDocumentConfig, DocumentRequirement } from '../../types/common';
import type { Employee, CreateEmployeePayload } from '../../types/employee';

export interface EmployeeInvitationResult {
  employee: Employee;
  invitationEmailSent: boolean;
  invitationError?: string;
  invitationTrackingError?: string;
  invitationAlreadySent?: boolean;
}

export interface IClientAdapter {
  list(params?: { status?: string; search?: string }): Promise<Client[]>;
  get(id: string): Promise<Client>;
  create(payload: CreateClientPayload): Promise<Client>;
  update(id: string, payload: UpdateClientPayload): Promise<Client>;
  delete(id: string): Promise<any>;
  uploadAgreement(file: File): Promise<{ filename: string }>;
}

export interface IFormBuilderAdapter {
  getSchema(clientId: string): Promise<ClientFormSchema>;
  saveSchema(clientId: string, fields: FormField[]): Promise<ClientFormSchema>;
  getDocumentConfig(clientId: string): Promise<ClientDocumentConfig>;
  saveDocumentConfig(clientId: string, requirements: DocumentRequirement[]): Promise<ClientDocumentConfig>;
}

export interface IEmployeeAdapter {
  list(params?: { clientId?: string; status?: string; search?: string }): Promise<Employee[]>;
  get(id: string): Promise<Employee>;
  create(payload: CreateEmployeePayload & { clientId?: string; customFields?: Record<string, any> }): Promise<Employee>;
  update(id: string, payload: Partial<Employee>): Promise<Employee>;
  delete(id: string): Promise<void>;
  submitForApproval(id: string): Promise<EmployeeInvitationResult>;
  approve(id: string): Promise<Employee>;
  reject(id: string, reason: string): Promise<Employee>;
}
