export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half-day' | 'on-leave' | 'holiday';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: AttendanceStatus;
  workingHours?: number;
  overtime?: number;
  notes?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  avatar?: string;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  appliedOn: string;
  approvedBy?: string;
  approvedOn?: string;
  comments?: string;
}

export type LeaveType = 'annual' | 'sick' | 'casual' | 'maternity' | 'paternity' | 'emergency' | 'unpaid';

export interface LeaveBalance {
  employeeId: string;
  annual: { total: number; used: number; remaining: number };
  sick: { total: number; used: number; remaining: number };
  casual: { total: number; used: number; remaining: number };
  maternity: { total: number; used: number; remaining: number };
  paternity: { total: number; used: number; remaining: number };
}

export interface Timesheet {
  id: string;
  employeeId: string;
  weekStart: string;
  weekEnd: string;
  days: TimesheetDay[];
  totalHours: number;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
}

export interface TimesheetDay {
  date: string;
  checkIn: string;
  checkOut: string;
  hours: number;
  notes?: string;
}
