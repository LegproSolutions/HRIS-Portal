// ============================================================
// FIELD PERMISSION CONFIGURATION — Frontend
// Mirror of backend config/fieldPermissions.config.ts
// Used by: Profile UI rendering, badge display, edit logic
// ============================================================

export type FieldPermission = 'DIRECT_EDIT' | 'UPDATE_REQUEST' | 'READ_ONLY';

export interface FieldPermissionMeta {
  level: FieldPermission;
  label: string;
  category: string;
  description?: string;
}

export const FIELD_PERMISSIONS: Record<string, FieldPermissionMeta> = {
  // ── DIRECT_EDIT ───────────────────────────────────────────
  phone: { level: 'DIRECT_EDIT', label: 'Personal Phone Number', category: 'contact' },
  alternatePhone: { level: 'DIRECT_EDIT', label: 'Alternate Phone', category: 'contact' },
  personalEmail: { level: 'READ_ONLY', label: 'Personal Email ID', category: 'contact' },
  profilePicture: { level: 'DIRECT_EDIT', label: 'Profile Photo', category: 'personal' },
  currentAddress: { level: 'DIRECT_EDIT', label: 'Current Address Line 1', category: 'address' },
  currentAddressLine2: { level: 'DIRECT_EDIT', label: 'Current Address Line 2', category: 'address' },
  city: { level: 'DIRECT_EDIT', label: 'Current City', category: 'address' },
  state: { level: 'DIRECT_EDIT', label: 'Current State', category: 'address' },
  pincode: { level: 'DIRECT_EDIT', label: 'Current Pincode', category: 'address' },
  emergencyContact: { level: 'DIRECT_EDIT', label: 'Emergency Contact', category: 'emergency' },
  maritalStatus: { level: 'DIRECT_EDIT', label: 'Marital Status', category: 'personal' },
  bloodGroup: { level: 'DIRECT_EDIT', label: 'Blood Group', category: 'personal' },
  bio: { level: 'DIRECT_EDIT', label: 'Bio / About', category: 'personal' },
  linkedinUrl: { level: 'DIRECT_EDIT', label: 'LinkedIn URL', category: 'personal' },

  // ── UPDATE_REQUEST ────────────────────────────────────────
  bankName: { level: 'UPDATE_REQUEST', label: 'Bank Name', category: 'bank', description: 'Requires HR approval + proof document' },
  accountNumber: { level: 'UPDATE_REQUEST', label: 'Account Number', category: 'bank', description: 'Requires HR approval + proof document' },
  ifscCode: { level: 'UPDATE_REQUEST', label: 'IFSC Code', category: 'bank', description: 'Requires HR approval + proof document' },
  accountHolderName: { level: 'UPDATE_REQUEST', label: 'Account Holder Name', category: 'bank' },
  branchName: { level: 'UPDATE_REQUEST', label: 'Branch Name', category: 'bank' },
  accountType: { level: 'UPDATE_REQUEST', label: 'Account Type', category: 'bank' },

  // ── READ_ONLY — Identity ───────────────────────────────────
  firstName: { level: 'READ_ONLY', label: 'Legal First Name', category: 'identity' },
  lastName: { level: 'READ_ONLY', label: 'Legal Last Name', category: 'identity' },
  middleName: { level: 'READ_ONLY', label: 'Middle Name', category: 'identity' },
  displayName: { level: 'READ_ONLY', label: 'Display Name', category: 'identity' },
  gender: { level: 'READ_ONLY', label: 'Gender', category: 'identity' },
  dob: { level: 'READ_ONLY', label: 'Date of Birth', category: 'identity' },

  // ── READ_ONLY — Government IDs ─────────────────────────────
  panNumber: { level: 'READ_ONLY', label: 'PAN Number', category: 'government_id' },
  aadharNumber: { level: 'READ_ONLY', label: 'Aadhaar Number', category: 'government_id' },
  passportNumber: { level: 'READ_ONLY', label: 'Passport Number', category: 'government_id' },
  uanNumber: { level: 'READ_ONLY', label: 'UAN Number', category: 'government_id' },
  pfNumber: { level: 'READ_ONLY', label: 'PF Number', category: 'statutory' },
  esiNumber: { level: 'READ_ONLY', label: 'ESI Number', category: 'statutory' },

  // ── READ_ONLY — Permanent Address ─────────────────────────
  permanentAddress: { level: 'READ_ONLY', label: 'Permanent Address', category: 'address' },
  permanentCity: { level: 'READ_ONLY', label: 'Permanent City', category: 'address' },
  permanentState: { level: 'READ_ONLY', label: 'Permanent State', category: 'address' },
  permanentDistrict: { level: 'READ_ONLY', label: 'Permanent District', category: 'address' },

  // ── READ_ONLY — Education ─────────────────────────────────
  highestQualification: { level: 'READ_ONLY', label: 'Highest Qualification', category: 'education' },
  specialization: { level: 'READ_ONLY', label: 'Specialization', category: 'education' },
  instituteName: { level: 'READ_ONLY', label: 'Institution Name', category: 'education' },
  passoutYear: { level: 'READ_ONLY', label: 'Passing Year', category: 'education' },

  // ── READ_ONLY — Employment ────────────────────────────────
  employeeCode: { level: 'READ_ONLY', label: 'Employee Code', category: 'employment' },
  hrisEmployeeCode: { level: 'READ_ONLY', label: 'HRIS Code', category: 'employment' },
  email: { level: 'READ_ONLY', label: 'Official Email', category: 'employment' },
  joinDate: { level: 'READ_ONLY', label: 'Date of Joining', category: 'employment' },
  currentSalary: { level: 'READ_ONLY', label: 'Salary / CTC', category: 'employment' },
};

// ── Permission UI metadata ─────────────────────────────────
export const PERMISSION_UI = {
  DIRECT_EDIT: {
    icon: '🟢',
    label: 'Direct Edit',
    badgeClass: 'permission-badge-direct',
    color: '#22c55e',
    description: 'You can edit this directly and it will save immediately.',
  },
  UPDATE_REQUEST: {
    icon: '🟡',
    label: 'HR Approval Required',
    badgeClass: 'permission-badge-request',
    color: '#eab308',
    description: 'Changes require an update request with supporting document and HR approval.',
  },
  READ_ONLY: {
    icon: '🔒',
    label: 'Verified / Read Only',
    badgeClass: 'permission-badge-readonly',
    color: '#94a3b8',
    description: 'This field is locked. Contact HR Support to report an error.',
  },
} as const;

// ── Helper utilities ───────────────────────────────────────

export function getFieldPermission(field: string): FieldPermission {
  return FIELD_PERMISSIONS[field]?.level ?? 'READ_ONLY';
}

export function isDirectEdit(field: string): boolean {
  return getFieldPermission(field) === 'DIRECT_EDIT';
}

export function isUpdateRequest(field: string): boolean {
  return getFieldPermission(field) === 'UPDATE_REQUEST';
}

export function isReadOnly(field: string): boolean {
  return getFieldPermission(field) === 'READ_ONLY';
}

export function getFieldsByCategory(category: string): string[] {
  return Object.entries(FIELD_PERMISSIONS)
    .filter(([, meta]) => meta.category === category)
    .map(([field]) => field);
}

export type ProfileUpdateRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export const REQUEST_STATUS_UI: Record<ProfileUpdateRequestStatus, { label: string; color: string; bg: string }> = {
  PENDING: { label: 'Pending HR Review', color: '#d97706', bg: 'rgba(251,191,36,0.12)' },
  APPROVED: { label: 'Approved', color: '#16a34a', bg: 'rgba(34,197,94,0.12)' },
  REJECTED: { label: 'Rejected', color: '#dc2626', bg: 'rgba(239,68,68,0.12)' },
  CANCELLED: { label: 'Cancelled', color: '#64748b', bg: 'rgba(100,116,139,0.12)' },
};
