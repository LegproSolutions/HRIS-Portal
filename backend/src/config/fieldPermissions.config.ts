// ============================================================
// FIELD PERMISSION CONFIGURATION
// Single source of truth for all profile field permissions.
// Used by: backend API validation, frontend UI rendering,
//          audit logs, update request processing.
// ============================================================

export type FieldPermissionLevel = 'DIRECT_EDIT' | 'UPDATE_REQUEST' | 'READ_ONLY';

export interface FieldPermissionConfig {
  level: FieldPermissionLevel;
  label: string;
  category: string;
  description?: string;
}

// ─────────────────────────────────────────────────────────────
// FIELD PERMISSION MAP
// key = field name as it appears in DB / API payload
// ─────────────────────────────────────────────────────────────
export const FIELD_PERMISSIONS: Record<string, FieldPermissionConfig> = {
  // ─── DIRECT_EDIT — Personal / Contact ──────────────────────
  phone: {
    level: 'DIRECT_EDIT',
    label: 'Personal Phone Number',
    category: 'contact',
  },
  alternatePhone: {
    level: 'DIRECT_EDIT',
    label: 'Alternate Phone Number',
    category: 'contact',
  },
  personalEmail: {
    level: 'READ_ONLY',
    label: 'Personal Email ID',
    category: 'contact',
  },
  profilePicture: {
    level: 'DIRECT_EDIT',
    label: 'Profile Photo',
    category: 'personal',
  },
  // ─── DIRECT_EDIT — Current Address ─────────────────────────
  currentAddress: {
    level: 'DIRECT_EDIT',
    label: 'Current Address Line 1',
    category: 'address',
  },
  currentAddressLine2: {
    level: 'DIRECT_EDIT',
    label: 'Current Address Line 2',
    category: 'address',
  },
  city: {
    level: 'DIRECT_EDIT',
    label: 'Current City',
    category: 'address',
  },
  state: {
    level: 'DIRECT_EDIT',
    label: 'Current State',
    category: 'address',
  },
  pincode: {
    level: 'DIRECT_EDIT',
    label: 'Current Pincode',
    category: 'address',
  },
  // ─── DIRECT_EDIT — Emergency Contact ───────────────────────
  emergencyContactName: {
    level: 'DIRECT_EDIT',
    label: 'Emergency Contact Name',
    category: 'emergency',
  },
  emergencyContactPhone: {
    level: 'DIRECT_EDIT',
    label: 'Emergency Contact Phone',
    category: 'emergency',
  },
  emergencyRelationship: {
    level: 'DIRECT_EDIT',
    label: 'Emergency Contact Relationship',
    category: 'emergency',
  },
  maritalStatus: {
    level: 'DIRECT_EDIT',
    label: 'Marital Status',
    category: 'personal',
  },
  bloodGroup: {
    level: 'DIRECT_EDIT',
    label: 'Blood Group',
    category: 'personal',
  },
  bio: {
    level: 'DIRECT_EDIT',
    label: 'Bio / About',
    category: 'personal',
  },
  linkedinUrl: {
    level: 'DIRECT_EDIT',
    label: 'LinkedIn URL',
    category: 'personal',
  },

  // ─── UPDATE_REQUEST — Financial / Banking ──────────────────
  bankName: {
    level: 'UPDATE_REQUEST',
    label: 'Bank Name',
    category: 'bank',
    description: 'Requires HR approval and supporting document',
  },
  accountNumber: {
    level: 'UPDATE_REQUEST',
    label: 'Bank Account Number',
    category: 'bank',
    description: 'Requires HR approval and supporting document',
  },
  ifscCode: {
    level: 'UPDATE_REQUEST',
    label: 'IFSC Code',
    category: 'bank',
    description: 'Requires HR approval and supporting document',
  },
  accountHolderName: {
    level: 'UPDATE_REQUEST',
    label: 'Account Holder Name',
    category: 'bank',
    description: 'Requires HR approval and supporting document',
  },
  branchName: {
    level: 'UPDATE_REQUEST',
    label: 'Branch Name',
    category: 'bank',
  },
  accountType: {
    level: 'UPDATE_REQUEST',
    label: 'Account Type',
    category: 'bank',
  },

  // ─── READ_ONLY — Legal / Identity ──────────────────────────
  firstName: {
    level: 'READ_ONLY',
    label: 'Legal First Name',
    category: 'identity',
    description: 'Contact HR Support to correct',
  },
  lastName: {
    level: 'READ_ONLY',
    label: 'Legal Last Name',
    category: 'identity',
  },
  middleName: {
    level: 'READ_ONLY',
    label: 'Middle Name',
    category: 'identity',
  },
  displayName: {
    level: 'READ_ONLY',
    label: 'Display Name',
    category: 'identity',
  },
  gender: {
    level: 'READ_ONLY',
    label: 'Gender',
    category: 'identity',
  },
  dob: {
    level: 'READ_ONLY',
    label: 'Date of Birth',
    category: 'identity',
  },
  // ─── READ_ONLY — Government IDs ────────────────────────────
  panNumber: {
    level: 'READ_ONLY',
    label: 'PAN Number',
    category: 'government_id',
  },
  aadharNumber: {
    level: 'READ_ONLY',
    label: 'Aadhaar Number',
    category: 'government_id',
  },
  passportNumber: {
    level: 'READ_ONLY',
    label: 'Passport Number',
    category: 'government_id',
  },
  uanNumber: {
    level: 'READ_ONLY',
    label: 'UAN Number',
    category: 'government_id',
  },
  pfNumber: {
    level: 'READ_ONLY',
    label: 'PF Number',
    category: 'statutory',
  },
  esiNumber: {
    level: 'READ_ONLY',
    label: 'ESI Number',
    category: 'statutory',
  },
  // ─── READ_ONLY — Address ───────────────────────────────────
  permanentAddress: {
    level: 'READ_ONLY',
    label: 'Permanent Address',
    category: 'address',
  },
  permanentCity: {
    level: 'READ_ONLY',
    label: 'Permanent City',
    category: 'address',
  },
  permanentState: {
    level: 'READ_ONLY',
    label: 'Permanent State',
    category: 'address',
  },
  permanentDistrict: {
    level: 'READ_ONLY',
    label: 'Permanent District',
    category: 'address',
  },
  // ─── READ_ONLY — Education ─────────────────────────────────
  highestQualification: {
    level: 'READ_ONLY',
    label: 'Highest Qualification',
    category: 'education',
  },
  specialization: {
    level: 'READ_ONLY',
    label: 'Specialization',
    category: 'education',
  },
  instituteName: {
    level: 'READ_ONLY',
    label: 'Institution Name',
    category: 'education',
  },
  passoutYear: {
    level: 'READ_ONLY',
    label: 'Passing Year',
    category: 'education',
  },
  // ─── READ_ONLY — Employment (HR-managed) ───────────────────
  employeeCode: {
    level: 'READ_ONLY',
    label: 'Employee Code',
    category: 'employment',
  },
  hrisEmployeeCode: {
    level: 'READ_ONLY',
    label: 'HRIS Code',
    category: 'employment',
  },
  email: {
    level: 'READ_ONLY',
    label: 'Official Email',
    category: 'employment',
  },
  joinDate: {
    level: 'READ_ONLY',
    label: 'Date of Joining',
    category: 'employment',
  },
  currentSalary: {
    level: 'READ_ONLY',
    label: 'Current Salary / CTC',
    category: 'employment',
  },
};

// ─────────────────────────────────────────────────────────────
// HELPER UTILITIES
// ─────────────────────────────────────────────────────────────

/**
 * Get all fields for a given permission level.
 */
export function getFieldsByLevel(level: FieldPermissionLevel): string[] {
  return Object.entries(FIELD_PERMISSIONS)
    .filter(([, config]) => config.level === level)
    .map(([field]) => field);
}

/**
 * Get the permission level for a specific field. Defaults to READ_ONLY if unknown.
 */
export function getFieldPermission(field: string): FieldPermissionLevel {
  return FIELD_PERMISSIONS[field]?.level ?? 'READ_ONLY';
}

/**
 * Check whether an employee is allowed to directly edit a field.
 * Only DIRECT_EDIT fields return true.
 */
export function canEmployeeDirectEdit(field: string): boolean {
  return getFieldPermission(field) === 'DIRECT_EDIT';
}

/**
 * Validate that all keys in an update payload are DIRECT_EDIT fields.
 * Returns an array of field names that are NOT allowed.
 */
export function validateDirectEditPayload(payload: Record<string, unknown>): string[] {
  const forbidden: string[] = [];
  for (const field of Object.keys(payload)) {
    if (!canEmployeeDirectEdit(field)) {
      forbidden.push(field);
    }
  }
  return forbidden;
}

export const DIRECT_EDIT_FIELDS = getFieldsByLevel('DIRECT_EDIT');
export const UPDATE_REQUEST_FIELDS = getFieldsByLevel('UPDATE_REQUEST');
export const READ_ONLY_FIELDS = getFieldsByLevel('READ_ONLY');
