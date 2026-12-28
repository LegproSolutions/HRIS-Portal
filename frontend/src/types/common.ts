// ============================================================
// LEGPRO HRIS — Common Types
// ============================================================

export type Role =
  | 'superadmin'
  | 'hr'
  | 'plant_manager'
  | 'supervisor'
  | 'payroll'
  | 'manager'
  | 'teamlead'
  | 'employee'
  | 'client_admin'; // Plant manager operating via client portal credentials

export type Status = 'active' | 'inactive' | 'pending' | 'terminated';

export type OnboardingStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'active'
  | 'inactive';

export type ClientStatus = 'active' | 'inactive' | 'suspended';

// ---- Generic Utilities ----

export interface PaginationMeta {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  data: T;
  meta?: PaginationMeta;
  message?: string;
}

export interface SelectOption {
  label: string;
  value: string;
}

export interface DateRange {
  from: Date | null;
  to: Date | null;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
}

// ---- Dynamic Form Types ----

export type FieldType =
  | 'text'
  | 'number'
  | 'email'
  | 'phone'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'file'
  | 'textarea';

export interface FieldOption {
  label: string;
  value: string;
}

export interface FormField {
  id: string;
  name: string;          // machine-safe key, e.g. "esic_number"
  label: string;         // displayed label, e.g. "ESIC Number"
  type: FieldType;
  required: boolean;
  placeholder?: string;
  options?: FieldOption[]; // for dropdown / radio / checkbox
  validationHint?: string; // e.g. "12-digit number"
  order: number;
}

export interface ClientFormSchema {
  clientId: string;
  fields: FormField[];
  updatedAt: string;
}

// ---- Document Requirement Types ----

export type DocumentKey =
  | 'aadhaar'
  | 'pan'
  | 'bank_passbook'
  | 'photo'
  | 'signature'
  | 'offer_letter'
  | 'contract'
  | 'experience_letter'
  | 'degree_certificate'
  | 'other';

export interface DocumentRequirement {
  key: DocumentKey | string;
  label: string;
  required: boolean;
  allowedTypes: string[]; // e.g. ['pdf', 'jpg', 'png']
  maxSizeMb: number;
}

export interface ClientDocumentConfig {
  clientId: string;
  requirements: DocumentRequirement[];
  updatedAt: string;
}
