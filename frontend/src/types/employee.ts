import type { Status, OnboardingStatus } from './common';

export interface Employee {
  id: string;
  employeeId: string; // client employee code
  employeeCode?: string;
  hrisEmployeeCode?: string; // system-generated permanent identifier
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  avatar?: string;
  department: string;
  designation: string;
  role: string;
  reportingManagerId?: string;
  reportingManagerName?: string;
  joinDate: string;
  status: Status | OnboardingStatus;
  employmentType: 'full-time' | 'part-time' | 'contract' | 'intern' | 'consultant' | 'freelancer';
  scheme?: string;
  profile?: EmployeeProfile | null;
  emergencyContacts?: EmployeeEmergencyContact[];
  bankAccounts?: EmployeeBankAccount[];
  location: string;
  salary: number;
  gender: 'male' | 'female' | 'other';
  dob: string;
  address?: string;
  skills?: string[];
  education?: Education[];
  documents?: Document[];
  client?: string;
  clientId?: string;
  unit?: string;
  attendanceSource?: 'INTERNAL' | 'CLIENT_UPLOAD';
  invitationEmailSent?: boolean;
  customFields?: Record<string, any>;
  fatherName?: string;
  motherName?: string;
  spouseName?: string;
  maritalStatus?: string;
  bloodGroup?: string;
  panNumber?: string;
  aadhaarNumber?: string;
  uanNumber?: string;
  educationQualification?: string;
  educationBoard?: string;
  educationPassingYear?: string;
  educationPercentage?: string;
  currentAddress?: string;
  permanentAddress?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  emergencyName?: string;
  emergencyRelationship?: string;
  emergencyMobile?: string;
  bankAccountHolderName?: string;
  bankAccountNumber?: string;
  bankName?: string;
  bankIfscCode?: string;
  bankBranch?: string;
  doc_aadhaar?: string;
  doc_pan?: string;
  doc_photo?: string;
  doc_driving_license?: string;
  doc_resume?: string;
  doc_other?: string;
}

export interface EmployeeProfile {
  maritalStatus?: string | null;
  bloodGroup?: string | null;
  panNumber?: string | null;
  aadharNumber?: string | null;
  uanNumber?: string | null;
  currentAddress?: string | null;
  currentAddressLine1?: string | null;
  currentAddressLine2?: string | null;
  currentLandmark?: string | null;
  district?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  permanentAddress?: string | null;
  permanentDistrict?: string | null;
  permanentCity?: string | null;
  permanentState?: string | null;
  sameAsCurrent?: boolean;
}

export interface EmployeeEmergencyContact {
  name?: string | null;
  relationship?: string | null;
  phone?: string | null;
}

export interface EmployeeBankAccount {
  accountHolderName?: string | null;
  accountNumber?: string | null;
  bankName?: string | null;
  ifscCode?: string | null;
  branchName?: string | null;
}

export interface Education {
  id: string;
  degree: string;
  institution: string;
  year: string;
  grade?: string;
}

export interface Document {
  id: string;
  name: string;
  type: string;
  url: string;
  uploadedAt: string;
}

export interface Department {
  id: string;
  name: string;
  headId?: string;
  employeeCount: number;
}

export interface CreateEmployeePayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department?: string;
  designation?: string;
  joinDate: string;
  employmentType: string;
  scheme?: string;
  salary: number;
  gender: string;
  dob: string;
  location: string;
  client?: string;
  clientId?: string;
  unit?: string;
  attendanceSource?: 'INTERNAL' | 'CLIENT_UPLOAD';
  employeeCode?: string;
  departmentId?: string;
  designationId?: string;
  managerId?: string;
  workLocation?: string;
}
