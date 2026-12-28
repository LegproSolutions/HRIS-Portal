import type { Employee } from '@/types/employee';
import type { AttendanceRecord, LeaveRequest, LeaveBalance } from '@/types/attendance';
import type {
  SalaryComponent, PayrollRecord, PerformanceGoal,
  PerformanceReview, Ticket, Asset, AssetAssignment
} from '@/types/payroll';

// Clean empty arrays
// Mock data populated to prevent crashes and enable role-based profiling
export const mockEmployees: Employee[] = [
  {
    id: 'usr-superadmin',
    employeeId: 'EMP-001',
    firstName: 'Super',
    lastName: 'Admin',
    fullName: 'Super Admin',
    email: 'admin@legpro.com',
    phone: '+91 99999 88888',
    department: 'Administration',
    designation: 'Super Admin',
    role: 'superadmin',
    joinDate: '2020-01-01',
    status: 'active',
    employmentType: 'full-time',
    location: 'New Delhi',
    salary: 2400000,
    gender: 'male',
    dob: '1985-05-15',
    skills: ['Leadership', 'System Architecture', 'Security', 'Management'],
  },
  {
    id: 'usr-hr',
    employeeId: 'EMP-002',
    firstName: 'HR',
    lastName: 'Manager',
    fullName: 'HR Manager',
    email: 'hr@legpro.com',
    phone: '+91 99999 77777',
    department: 'Human Resources',
    designation: 'HR Manager',
    role: 'hr',
    joinDate: '2021-06-01',
    status: 'active',
    employmentType: 'full-time',
    location: 'Mumbai',
    salary: 1500000,
    gender: 'female',
    dob: '1990-08-20',
    skills: ['Talent Acquisition', 'Employee Relations', 'HR Compliance', 'Strategic Planning'],
  },
  {
    id: 'usr-manager',
    employeeId: 'EMP-003',
    firstName: 'Team',
    lastName: 'Manager',
    fullName: 'Team Manager',
    email: 'manager@legpro.com',
    phone: '+91 99999 66666',
    department: 'Operations',
    designation: 'Manager',
    role: 'manager',
    joinDate: '2022-03-15',
    status: 'active',
    employmentType: 'full-time',
    location: 'Bengaluru',
    salary: 1800000,
    gender: 'male',
    dob: '1988-11-05',
    skills: ['Agile Methodology', 'Team Leadership', 'Operations Management', 'Customer Success'],
  },
  {
    id: 'usr-employee',
    employeeId: 'EMP-004',
    firstName: 'Employee',
    lastName: 'User',
    fullName: 'Employee User',
    email: 'employee@legpro.com',
    phone: '+91 99999 55555',
    department: 'Operations',
    designation: 'Staff Member',
    role: 'employee',
    joinDate: '2023-10-10',
    status: 'active',
    employmentType: 'full-time',
    location: 'Noida',
    salary: 800000,
    gender: 'male',
    dob: '1995-02-25',
    skills: ['Technical Support', 'Operations Assistance', 'Communication', 'Microsoft Office'],
    client: 'Google',
  },
  {
    id: 'usr-teamlead',
    employeeId: 'EMP-005',
    firstName: 'Team',
    lastName: 'Lead',
    fullName: 'Team Lead',
    email: 'teamlead@legpro.com',
    phone: '+91 99999 44444',
    department: 'Engineering',
    designation: 'Team Lead',
    role: 'teamlead',
    joinDate: '2022-07-01',
    status: 'active',
    employmentType: 'full-time',
    location: 'Bengaluru',
    salary: 1400000,
    gender: 'male',
    dob: '1992-04-10',
    skills: ['React', 'TypeScript', 'Node.js', 'Team Leadership'],
    client: 'Microsoft',
  },
  {
    id: 'usr-payroll',
    employeeId: 'EMP-006',
    firstName: 'Payroll',
    lastName: 'Specialist',
    fullName: 'Payroll Manager',
    email: 'payroll@legpro.com',
    phone: '+91 99999 33333',
    department: 'Finance',
    designation: 'Payroll Specialist',
    role: 'payroll',
    joinDate: '2023-01-15',
    status: 'active',
    employmentType: 'full-time',
    location: 'New Delhi',
    salary: 1100000,
    gender: 'female',
    dob: '1993-09-18',
    skills: ['Payroll Processing', 'Accounting', 'Tax Compliance', 'Excel'],
    client: 'Amazon',
  },
];
export const mockAttendance: AttendanceRecord[] = [];
export const mockLeaveRequests: any[] = [
  {
    id: 'LV-101',
    employeeId: 'EMP-004',
    employeeName: 'Rahul Sharma',
    leaveType: 'Casual Leave',
    fromDate: '2026-08-12',
    toDate: '2026-08-13',
    days: 2,
    reason: 'Family function in hometown',
    status: 'pending',
    appliedOn: '2026-08-09'
  },
  {
    id: 'LV-102',
    employeeId: 'EMP-007',
    employeeName: 'Pooja Verma',
    leaveType: 'Earned Leave',
    fromDate: '2026-08-15',
    toDate: '2026-08-18',
    days: 4,
    reason: 'Personal travel & vacation',
    status: 'pending',
    appliedOn: '2026-08-08'
  },
  {
    id: 'LV-103',
    employeeId: 'EMP-012',
    employeeName: 'Amit Patel',
    leaveType: 'Sick Leave',
    fromDate: '2026-08-10',
    toDate: '2026-08-10',
    days: 1,
    reason: 'Medical appointment',
    status: 'pending',
    appliedOn: '2026-08-10'
  },
  {
    id: 'LV-104',
    employeeId: 'EMP-018',
    employeeName: 'Sneha Kapoor',
    leaveType: 'Casual Leave',
    fromDate: '2026-08-14',
    toDate: '2026-08-14',
    days: 1,
    reason: 'Personal urgent work',
    status: 'approved',
    appliedOn: '2026-08-05'
  }
];

export const mockLeaveBalance: LeaveBalance = {
  employeeId: 'usr-employee',
  annual: { total: 18, used: 4, remaining: 14 },
  sick: { total: 12, used: 2, remaining: 10 },
  casual: { total: 12, used: 3, remaining: 9 },
  maternity: { total: 180, used: 0, remaining: 180 },
  paternity: { total: 15, used: 0, remaining: 15 },
};

export const mockSalaryComponents: SalaryComponent[] = [];
export const mockPayroll: PayrollRecord[] = [];
export const mockGoals: PerformanceGoal[] = [];
export const mockReviews: PerformanceReview[] = [];
export const mockTickets: Ticket[] = [];
export const mockAssets: Asset[] = [];

// Rich trends for high-fidelity HR analytics UI
export const mockHeadcountTrend = [
  { month: 'Jan', headcount: 142, newHires: 12, exits: 3 },
  { month: 'Feb', headcount: 151, newHires: 14, exits: 5 },
  { month: 'Mar', headcount: 160, newHires: 11, exits: 2 },
  { month: 'Apr', headcount: 172, newHires: 15, exits: 3 },
  { month: 'May', headcount: 184, newHires: 16, exits: 4 },
  { month: 'Jun', headcount: 195, newHires: 14, exits: 3 },
  { month: 'Jul', headcount: 203, newHires: 11, exits: 3 },
  { month: 'Aug', headcount: 215, newHires: 15, exits: 3 },
  { month: 'Sep', headcount: 224, newHires: 12, exits: 3 },
  { month: 'Oct', headcount: 232, newHires: 10, exits: 2 },
  { month: 'Nov', headcount: 240, newHires: 11, exits: 3 },
  { month: 'Dec', headcount: 248, newHires: 10, exits: 2 },
];

export const mockAttritionTrend = [
  { month: 'Jan', rate: 2.1, voluntary: 2, involuntary: 1 },
  { month: 'Feb', rate: 3.2, voluntary: 4, involuntary: 1 },
  { month: 'Mar', rate: 1.4, voluntary: 2, involuntary: 0 },
  { month: 'Apr', rate: 2.0, voluntary: 2, involuntary: 1 },
  { month: 'May', rate: 2.5, voluntary: 3, involuntary: 1 },
  { month: 'Jun', rate: 1.8, voluntary: 2, involuntary: 1 },
  { month: 'Jul', rate: 1.9, voluntary: 2, involuntary: 1 },
  { month: 'Aug', rate: 1.5, voluntary: 2, involuntary: 1 },
  { month: 'Sep', rate: 1.7, voluntary: 2, involuntary: 1 },
  { month: 'Oct', rate: 1.2, voluntary: 1, involuntary: 1 },
  { month: 'Nov', rate: 1.6, voluntary: 2, involuntary: 1 },
  { month: 'Dec', rate: 1.1, voluntary: 1, involuntary: 1 },
];

export const mockPayrollCost = [
  { month: 'Jan', total: 4500000, basic: 2700000, allowances: 1350000, bonus: 450000 },
  { month: 'Feb', total: 4800000, basic: 2880000, allowances: 1440000, bonus: 480000 },
  { month: 'Mar', total: 5100000, basic: 3060000, allowances: 1530000, bonus: 510000 },
  { month: 'Apr', total: 5400000, basic: 3240000, allowances: 1620000, bonus: 540000 },
  { month: 'May', total: 5800000, basic: 3480000, allowances: 1740000, bonus: 580000 },
  { month: 'Jun', total: 6200000, basic: 3720000, allowances: 1860000, bonus: 620000 },
];

export const mockDeptDistribution = [
  { name: 'Engineering', value: 85, color: '#4F46E5' },
  { name: 'Product', value: 35, color: '#10B981' },
  { name: 'Sales & Mktg', value: 42, color: '#F59E0B' },
  { name: 'Operations', value: 28, color: '#EF4444' },
  { name: 'HR & Admin', value: 13, color: '#8B5CF6' },
];

export const mockAttendanceStats = [
  { day: 'Mon', present: 188, absent: 8, late: 7 },
  { day: 'Tue', present: 192, absent: 6, late: 5 },
  { day: 'Wed', present: 190, absent: 7, late: 6 },
  { day: 'Thu', present: 195, absent: 5, late: 3 },
  { day: 'Fri', present: 182, absent: 12, late: 9 },
];

const defaultCandidates = [
  {
    id: 'cand-1',
    name: 'Ananya Sharma',
    email: 'ananya.sharma@example.com',
    role: 'Software Engineer',
    department: 'Engineering',
    joiningDate: '2026-07-01',
    offerDate: '2026-06-25',
    status: 'offer-accepted',
    progress: 75,
  },
  {
    id: 'cand-2',
    name: 'Kabir Malhotra',
    email: 'kabir.malhotra@example.com',
    role: 'Product Manager',
    department: 'Product',
    joiningDate: '2026-07-15',
    offerDate: '2026-06-30',
    status: 'documents-pending',
    progress: 40,
  },
  {
    id: 'cand-3',
    name: 'Meera Nair',
    email: 'meera.nair@example.com',
    role: 'HR Specialist',
    department: 'Human Resources',
    joiningDate: '2026-08-01',
    offerDate: '2026-07-10',
    status: 'offer-sent',
    progress: 10,
  }
];

const defaultChecklist = [
  { id: 'chk-1', category: 'Documents', title: 'Submit Signed Offer Letter', completed: true },
  { id: 'chk-2', category: 'Documents', title: 'Verify Bank Account Details', completed: true },
  { id: 'chk-3', category: 'Documents', title: 'Upload PAN and Aadhaar Card', completed: false },
  { id: 'chk-4', category: 'IT Setup', title: 'Request Work Laptop (MacBook Pro)', completed: true },
  { id: 'chk-5', category: 'IT Setup', title: 'Configure Corporate Email Account', completed: false },
  { id: 'chk-6', category: 'IT Setup', title: 'Assign Slack & GitHub Access', completed: false },
  { id: 'chk-7', category: 'HR Operations', title: 'Issue Welcome Kit & ID Card', completed: false },
  { id: 'chk-8', category: 'HR Operations', title: 'Schedule Day 1 Induction Session', completed: false },
];

const getLocalStorage = (key: string, fallback: any) => {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch (e) {
    return fallback;
  }
};

export const mockCandidates: any[] = typeof window !== 'undefined' ? getLocalStorage('legpro-candidates', defaultCandidates) : defaultCandidates;
export const mockOnboardingChecklist: any[] = typeof window !== 'undefined' ? getLocalStorage('legpro-checklist', defaultChecklist) : defaultChecklist;
export const mockPromotions: any[] = [];
export const mockInternalJobs: any[] = [];
export const mockExits: any[] = [];
export const generateAttendance = (days: number = 30): AttendanceRecord[] => [];
