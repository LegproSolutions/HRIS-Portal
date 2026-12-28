import { prisma } from '../config/prisma';
import { QueryOptions } from '../utils/prismaHelper';
import { AttendanceStatus, LeaveStatus, LeaveType, Prisma } from '@prisma/client';

const db = prisma as any;

export class AttendanceService {
  // Check-In / Check-Out
  async checkIn(employeeId: string) {
    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    const emp = await prisma.employee.findUnique({
      where: { id: employeeId },
    });
    if (!emp) {
      throw new Error('Employee not found');
    }

    const isLocked = await this.checkLockStatus(emp.organizationId, today);
    if (isLocked) {
      throw new Error('Attendance is locked for this period. Cannot check-in.');
    }

    // Check if check-in already exists
    const existing = await prisma.attendance.findUnique({
      where: {
        organizationId_employeeId_date: {
          organizationId: emp.organizationId,
          employeeId,
          date: today,
        },
      },
    });

    if (existing) {
      throw new Error('Already checked in for today');
    }

    return prisma.attendance.create({
      data: {
        organizationId: emp.organizationId,
        employeeId,
        date: today,
        checkIn: new Date(),
        status: AttendanceStatus.PRESENT,
      },
    });
  }

  async checkOut(employeeId: string) {
    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    const emp = await prisma.employee.findUnique({
      where: { id: employeeId },
    });
    if (!emp) {
      throw new Error('Employee not found');
    }

    const isLocked = await this.checkLockStatus(emp.organizationId, today);
    if (isLocked) {
      throw new Error('Attendance is locked for this period. Cannot check-out.');
    }

    const existing = await prisma.attendance.findUnique({
      where: {
        organizationId_employeeId_date: {
          organizationId: emp.organizationId,
          employeeId,
          date: today,
        },
      },
    });

    if (!existing || !existing.checkIn) {
      throw new Error('No check-in record found for today');
    }

    const checkOutTime = new Date();
    const workingHours = existing.checkIn
      ? new Prisma.Decimal((checkOutTime.getTime() - existing.checkIn.getTime()) / (1000 * 60 * 60))
      : new Prisma.Decimal(0);

    return prisma.attendance.update({
      where: {
        organizationId_employeeId_date: {
          organizationId: emp.organizationId,
          employeeId,
          date: today,
        },
      },
      data: {
        checkOut: checkOutTime,
        workingHours,
      },
    });
  }

  async getAttendanceRecords(options: QueryOptions) {
    const [records, total] = await Promise.all([
      prisma.attendance.findMany({
        ...options,
        include: {
          employee: {
            include: {
              client: true,  // Include client so frontend gets excelMapping
              department: true,
              designation: true,
            }
          }
        },
      }),
      prisma.attendance.count({ where: options.where }),
    ]);
    return { records, total };
  }

  // ─── Leave Requests ──────────────────────────────────────────────
  async applyLeave(data: any) {
    const from = new Date(data.fromDate);
    const to = new Date(data.toDate);
    const now = new Date();

    if (to < from) {
      throw new Error('To Date cannot be before From Date.');
    }

    if (from.getMonth() !== now.getMonth() || from.getFullYear() !== now.getFullYear()) {
      throw new Error('Leave must start within the current month. Future-month leave cannot be applied in advance.');
    }

    const emp = await prisma.employee.findUnique({ where: { id: data.employeeId } });
    if (!emp) throw new Error('Employee not found');

    const isFromLocked = await this.checkLockStatus(emp.organizationId, from);
    const isToLocked = await this.checkLockStatus(emp.organizationId, to);
    if (isFromLocked || isToLocked) {
      throw new Error('Attendance is locked for this period. Cannot apply for leaves.');
    }

    return prisma.$transaction(async (tx: any) => {
      const days = Math.ceil((to.getTime() - from.getTime()) / (1000 * 3600 * 24)) + 1;

      // Find LeaveType
      const typeStr = data.leaveType || 'annual';
      const lt = await tx.leaveType.findFirst({
        where: { name: { contains: typeStr, mode: 'insensitive' } }
      });
      if (!lt) throw new Error(`Leave type '${typeStr}' not found in database.`);

      // Check balance
      const balance = await tx.leaveBalance.findFirst({
        where: {
          employeeId: data.employeeId,
          leaveTypeId: lt.id,
        },
      });

      if (!balance || Number(balance.availableDays || balance.totalDays || 0) < days) {
        // We can throw an error here, but for now we'll allow it (or log it)
      }

      return tx.leaveRequest.create({
        data: {
          employeeId: data.employeeId,
          organizationId: emp.organizationId,
          leaveTypeId: lt.id,
          fromDate: from,
          toDate: to,
          totalDays: days,
          reason: data.reason || '',
        },
      });
    });
  }

  async updateLeaveStatus(id: string, status: LeaveStatus) {
    const request = await db.leaveRequest.findUnique({ where: { id } });
    if (!request) {
      throw new Error('Leave request not found');
    }

    const emp = await prisma.employee.findUnique({ where: { id: request.employeeId } });
    if (emp) {
      const isFromLocked = await this.checkLockStatus(emp.organizationId, request.fromDate);
      const isToLocked = await this.checkLockStatus(emp.organizationId, request.toDate);
      if (isFromLocked || isToLocked) {
        throw new Error('Attendance is locked for this period. Cannot approve/reject leaves.');
      }
    }

    return prisma.$transaction(async (tx: any) => {
      const updatedRequest = await tx.leaveRequest.update({
        where: { id },
        data: { status },
      });

      if (status === LeaveStatus.APPROVED) {
        const bal = await tx.leaveBalance.findFirst({ 
          where: { 
            employeeId: request.employeeId,
            leaveTypeId: request.leaveTypeId
          } 
        });
        if (bal) {
          await tx.leaveBalance.update({
            where: { id: bal.id },
            data: {
              taken: { increment: request.totalDays || 1 },
              available: { decrement: request.totalDays || 1 }
            },
          });
        }
      }

      return updatedRequest;
    });
  }

  async getLeaveRequests(options: QueryOptions) {
    const [requests, total] = await Promise.all([
      prisma.leaveRequest.findMany({
        ...options,
        include: { employee: true, leaveType: true },
      }),
      prisma.leaveRequest.count({ where: options.where }),
    ]);
    return { requests, total };
  }

  async getLeaveBalances(employeeId: string) {
    return prisma.leaveBalance.findMany({
      where: { employeeId },
      include: { leaveType: true }
    });
  }

  async getUploadHistory(options: QueryOptions) {
    const { skip, take, orderBy, where } = options as any;
    const [logs, total] = await Promise.all([
      prisma.attendanceUploadLog.findMany({
        skip,
        take,
        orderBy,
        where,
        include: { client: true, uploadedBy: true },
      }),
      prisma.attendanceUploadLog.count({ where }),
    ]);
    return { logs, total };
  }

  async getUploadStats(organizationId: string) {
    const logs = await prisma.attendanceUploadLog.findMany({
      where: { organizationId },
      orderBy: { uploadDate: 'desc' },
      take: 10,
      include: { client: true },
    });
    
    const clientCount = await prisma.client.count({ where: { deletedAt: null } });
    const employeeCount = await prisma.employee.count({ where: { status: 'ACTIVE' } });
    
    return {
      history: logs,
      clientCount,
      employeeCount,
    };
  }

  async importAttendance(
    attendanceType: 'INTERNAL' | 'EXTERNAL',
    clientId: string | null,
    month: number,
    year: number,
    fileBuffer: Buffer,
    fileName: string,
    uploadedById: string
  ) {
    const XLSX = require('xlsx');
    const user = await prisma.user.findUnique({ where: { id: uploadedById } });
    if (!user) {
      throw new Error('Uploaded by user not found');
    }
    const organizationId = user.organizationId;

    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet);

    let mapping: Record<string, string>;
    let clientObj: any = null;

    if (attendanceType === 'INTERNAL') {
      mapping = {
        employeeId: 'Employee ID',
        employeeName: 'Employee Name',
        date: 'Date',
        shift: 'Shift',
        status: 'Status',
        leaveDetails: 'Leave Details',
        overtimeHours: 'Overtime',
        remarks: 'Remarks',
      };
    } else {
      if (!clientId) {
        throw new Error('Client ID is required for External Client Attendance');
      }
      clientObj = await prisma.client.findUnique({ where: { id: clientId } });
      mapping = (clientObj?.excelMapping as Record<string, string>) || {
        employeeId: 'Employee ID',
        employeeCode: 'Employee Code',
        employeeName: 'Employee Name',
        date: 'Date',
        status: 'Status',
        checkIn: 'In Time',
        checkOut: 'Out Time',
        workingHours: 'Working Hours',
        overtimeHours: 'Overtime',
        remarks: 'Remarks',
      };
    }

    const errors: { row: number; employeeCode?: string; employeeName?: string; error: string }[] = [];
    const parsedRecords: any[] = [];
    const seenRecords = new Set<string>();

    const getMonthName = (m: number): string => {
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      return months[m - 1] || '';
    };

    const parseExcelDate = (val: any): Date | null => {
      if (!val) return null;
      if (val instanceof Date) {
        if (isNaN(val.getTime())) return null;
        return new Date(Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate()));
      }
      if (typeof val === 'number') {
        const date = new Date(Math.round((val - 25569) * 86400 * 1000));
        return isNaN(date.getTime()) ? null : date;
      }
      
      const str = String(val).trim();
      
      // 1. YYYY-MM-DD or YYYY/MM/DD
      const ymdRegex = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/;
      let match = str.match(ymdRegex);
      if (match) {
        const yearVal = parseInt(match[1], 10);
        const monthVal = parseInt(match[2], 10);
        const dayVal = parseInt(match[3], 10);
        const date = new Date(Date.UTC(yearVal, monthVal - 1, dayVal));
        if (!isNaN(date.getTime())) return date;
      }

      // 2. Ambiguous formats: 3 parts separated by - or / or .
      const partsRegex = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/;
      match = str.match(partsRegex);
      if (match) {
        const first = parseInt(match[1], 10);
        const second = parseInt(match[2], 10);
        const yearVal = parseInt(match[3], 10);

        // Option A: Day-Month-Year
        let dateA: Date | null = null;
        if (second >= 1 && second <= 12 && first >= 1 && first <= 31) {
          const d = new Date(Date.UTC(yearVal, second - 1, first));
          if (!isNaN(d.getTime())) dateA = d;
        }

        // Option B: Month-Day-Year
        let dateB: Date | null = null;
        if (first >= 1 && first <= 12 && second >= 1 && second <= 31) {
          const d = new Date(Date.UTC(yearVal, first - 1, second));
          if (!isNaN(d.getTime())) dateB = d;
        }

        // Context-aware selection matching the target month & year
        const aMatches = dateA && (dateA.getUTCMonth() + 1 === month) && (dateA.getUTCFullYear() === year);
        const bMatches = dateB && (dateB.getUTCMonth() + 1 === month) && (dateB.getUTCFullYear() === year);

        if (aMatches && !bMatches) {
          return dateA;
        }
        if (bMatches && !aMatches) {
          return dateB;
        }

        if (dateA && dateB) {
          if (str.includes('/') && first === month) {
            return dateB; // E.g., 7/1/2026 -> Month 7, Day 1
          }
          return dateA; // Default fallback to Day-Month-Year
        }

        if (dateA) return dateA;
        if (dateB) return dateB;
      }

      return null;
    };

    const parseTime = (baseDate: Date, timeVal: any): Date | null => {
      if (!timeVal) return null;
      if (timeVal instanceof Date) return timeVal;
      
      const dateStr = baseDate.toISOString().split('T')[0];
      if (typeof timeVal === 'number') {
        const totalMs = Math.round(timeVal * 24 * 60 * 60 * 1000);
        const date = new Date(baseDate.getTime() + totalMs);
        return date;
      }
      
      const str = String(timeVal).trim();
      const timeRegex = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i;
      const match = str.match(timeRegex);
      if (match) {
        let hours = parseInt(match[1]);
        const minutes = parseInt(match[2]);
        const seconds = match[3] ? parseInt(match[3]) : 0;
        const ampm = match[4];
        
        if (ampm) {
          if (ampm.toUpperCase() === 'PM' && hours < 12) hours += 12;
          if (ampm.toUpperCase() === 'AM' && hours === 12) hours = 0;
        }
        
        const resDate = new Date(baseDate);
        resDate.setHours(hours, minutes, seconds, 0);
        return resDate;
      }
      
      const parsed = new Date(`${dateStr} ${str}`);
      if (!isNaN(parsed.getTime())) return parsed;
      
      return null;
    };

    const normalizeStatus = (val: any): AttendanceStatus | null => {
      if (!val) return null;
      const str = String(val).trim().toUpperCase().replace(/[\s_-]+/g, '_');
      
      if (Object.values(AttendanceStatus).includes(str as any)) {
        return str as AttendanceStatus;
      }
      
      if (str === 'PRESENT') return AttendanceStatus.PRESENT;
      if (str === 'ABSENT') return AttendanceStatus.ABSENT;
      if (str === 'LATE') return AttendanceStatus.LATE;
      if (str === 'HALF_DAY') return AttendanceStatus.HALF_DAY;
      if (str === 'ON_LEAVE' || str.includes('LEAVE')) {
        if (str.includes('PAID')) return AttendanceStatus.PAID_LEAVE;
        if (str.includes('UNPAID')) return AttendanceStatus.UNPAID_LEAVE;
        if (str.includes('SICK')) return AttendanceStatus.SICK_LEAVE;
        if (str.includes('CASUAL')) return AttendanceStatus.CASUAL_LEAVE;
        return AttendanceStatus.ON_LEAVE;
      }
      if (str === 'HOLIDAY') return AttendanceStatus.HOLIDAY;
      if (str === 'WEEKEND' || str === 'WEEKLY_OFF') return AttendanceStatus.WEEKLY_OFF;
      if (str === 'WORK_FROM_HOME' || str === 'WFH') return AttendanceStatus.WORK_FROM_HOME;
      if (str === 'ON_DUTY') return AttendanceStatus.ON_DUTY;
      
      return null;
    };

    for (let i = 0; i < rows.length; i++) {
      const row: any = rows[i];
      const rowNum = i + 2;
      
      try {
        const rowEmpId = row[mapping.employeeId];
        const rowEmpCode = row[mapping.employeeCode];
        const rowEmpName = row[mapping.employeeName];
        const dateVal = row[mapping.date];
        const statusVal = row[mapping.status];
        const shiftVal = attendanceType === 'INTERNAL' ? row[mapping.shift] : 'General Shift';

        // Validation 1: Mandatory fields
        if (attendanceType === 'INTERNAL') {
          if (!rowEmpId) throw new Error('Employee ID is a mandatory field');
          if (!rowEmpName) throw new Error('Employee Name is a mandatory field');
          if (!dateVal) throw new Error('Date is a mandatory field');
          if (!shiftVal) throw new Error('Shift is a mandatory field');
          if (!statusVal) throw new Error('Status is a mandatory field');
        } else {
          if (!rowEmpId) throw new Error('Employee ID is a mandatory field for client attendance');
          if (!dateVal) throw new Error('Date is a mandatory field');
          if (!statusVal) throw new Error('Status is a mandatory field');
        }

        // Validation 2: Employee ID check
        const empIdStr = String(rowEmpId).trim();
        const isUUID = (val: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
        let employee = null;

        if (isUUID(empIdStr)) {
          employee = await prisma.employee.findUnique({ where: { id: empIdStr } });
        } else {
          employee = await prisma.employee.findFirst({ where: { employeeCode: empIdStr, deletedAt: null } });
        }

        if (!employee) {
          throw new Error(`Invalid employee record: Employee ID "${empIdStr}" not found in system`);
        }

        // Validation 3: Client Mapping Validation (if External)
        if (attendanceType === 'EXTERNAL') {
          if (employee.clientId !== clientId) {
            throw new Error(`Client Mapping Failure: Employee belongs to a different client, not matching selected Client Partner`);
          }
        }

        // Validation 4: Employee Name check (if present)
        const expectedNameVal = rowEmpName || (attendanceType === 'EXTERNAL' ? row[mapping.employeeName] : null);
        if (expectedNameVal && employee.displayName) {
          const excelName = String(expectedNameVal).trim().toLowerCase();
          const dbName = employee.displayName.trim().toLowerCase();
          if (excelName !== dbName) {
            throw new Error(`Employee Name mismatch: Excel Name "${expectedNameVal}" does not match DB Name "${employee.displayName}"`);
          }
        }

        // Validation 5: Attendance Date check
        const parsedDate = parseExcelDate(dateVal);
        if (!parsedDate) {
          throw new Error(`Invalid date format: ${dateVal}`);
        }
        if (parsedDate.getUTCMonth() + 1 !== month || parsedDate.getUTCFullYear() !== year) {
          throw new Error(`Date ${parsedDate.toLocaleDateString()} does not match the selected month (${month}) and year (${year})`);
        }

        const attendanceDate = new Date(parsedDate);
        attendanceDate.setUTCHours(0, 0, 0, 0);

        // Validation 6: Duplicate records check in current upload file
        const dupKey = `${employee.id}_${attendanceDate.getTime()}`;
        if (seenRecords.has(dupKey)) {
          throw new Error(`Duplicate record found in Excel sheet for employee ${employee.displayName || empIdStr} on date ${attendanceDate.toLocaleDateString()}`);
        }
        seenRecords.add(dupKey);

        // Validation 7: Status check
        const normalizedStatus = normalizeStatus(statusVal);
        if (!normalizedStatus) {
          throw new Error(`Invalid status: ${statusVal}`);
        }

        // Validation 8: Leave Details validation (for Internal status checks)
        const leaveDetailsVal = attendanceType === 'INTERNAL' ? row[mapping.leaveDetails] : null;
        if (normalizedStatus === 'ON_LEAVE' && attendanceType === 'INTERNAL' && !leaveDetailsVal) {
          throw new Error('Leave Details are required when Status is set to ON_LEAVE');
        }

        const checkInTime = parseTime(parsedDate, row[mapping.checkIn]);
        const checkOutTime = parseTime(parsedDate, row[mapping.checkOut]);
        const workingHours = row[mapping.workingHours] ? new Prisma.Decimal(Number(row[mapping.workingHours])) : null;
        const overtimeHours = row[mapping.overtimeHours] ? new Prisma.Decimal(Number(row[mapping.overtimeHours])) : null;
        const remarks = row[mapping.remarks] ? String(row[mapping.remarks]) : (leaveDetailsVal ? String(leaveDetailsVal) : null);

        parsedRecords.push({
          employee,
          attendanceDate,
          checkInTime,
          checkOutTime,
          normalizedStatus,
          workingHours,
          overtimeHours,
          remarks
        });

      } catch (err: any) {
        errors.push({
          row: rowNum,
          employeeCode: row[mapping.employeeCode] ? String(row[mapping.employeeCode]) : undefined,
          employeeName: row[mapping.employeeName] ? String(row[mapping.employeeName]) : undefined,
          error: err.message || 'Validation error',
        });
      }
    }

    const totalRecords = rows.length;
    const failedRecords = errors.length;
    const validationStatus = failedRecords === 0;

    let successRecords = 0;
    let updatedRecords = 0;

    if (validationStatus && parsedRecords.length > 0) {
      await prisma.$transaction(async (tx) => {
        for (const record of parsedRecords) {
          const existing = await tx.attendance.findUnique({
            where: {
              organizationId_employeeId_date: {
                organizationId: record.employee.organizationId,
                employeeId: record.employee.id,
                date: record.attendanceDate,
              },
            },
          });

          if (existing) {
            await tx.attendance.update({
              where: { id: existing.id },
              data: {
                checkIn: record.checkInTime,
                checkOut: record.checkOutTime,
                status: record.normalizedStatus,
                workingHours: record.workingHours,
                overtimeHours: record.overtimeHours,
                remarks: record.remarks,
                isManualEntry: true,
              },
            });
            updatedRecords++;
          } else {
            await tx.attendance.create({
              data: {
                organizationId: record.employee.organizationId,
                employeeId: record.employee.id,
                date: record.attendanceDate,
                checkIn: record.checkInTime,
                checkOut: record.checkOutTime,
                status: record.normalizedStatus,
                workingHours: record.workingHours,
                overtimeHours: record.overtimeHours,
                remarks: record.remarks,
                isManualEntry: true,
              },
            });
          }
          successRecords++;

          const empUser = await tx.user.findFirst({ where: { employeeId: record.employee.id } });
          if (empUser) {
            await tx.notification.create({
              data: {
                organizationId: record.employee.organizationId,
                userId: empUser.id,
                type: 'GENERAL',
                title: 'Attendance Updated',
                message: `Your attendance for ${getMonthName(month)} ${year} has been updated.`,
              },
            });
          }
        }
      });
    }

    const uploadLog = await prisma.attendanceUploadLog.create({
      data: {
        organizationId,
        uploadedById,
        clientId: attendanceType === 'EXTERNAL' ? clientId : null,
        month,
        year,
        fileName,
        totalRecords,
        successRecords,
        failedRecords,
        updatedRecords,
        attendanceType,
        validationStatus,
      },
    });

    await prisma.notification.create({
      data: {
        organizationId,
        userId: uploadedById,
        type: 'GENERAL',
        title: validationStatus ? 'Attendance Import Success' : 'Attendance Import Failed',
        message: validationStatus
          ? `Attendance successfully imported for ${getMonthName(month)} ${year}. Saved ${successRecords} records.`
          : `Attendance import failed validation for ${getMonthName(month)} ${year}. ${failedRecords} rows have errors. No data was saved.`,
      },
    });

    return {
      log: uploadLog,
      errors,
      total: totalRecords,
      success: successRecords,
      failed: failedRecords,
      updated: updatedRecords,
      validationStatus,
    };
  }

  // Check if attendance is locked for a given date
  async checkLockStatus(organizationId: string, date: Date | string) {
    const d = new Date(date);
    const month = d.getUTCMonth() + 1;
    const year = d.getUTCFullYear();
    const lock = await prisma.attendanceLockLog.findFirst({
      where: { organizationId, month, year }
    });
    return !!lock;
  }

  // Get lock log record
  async getLockLog(organizationId: string, month: number, year: number) {
    return prisma.attendanceLockLog.findFirst({
      where: { organizationId, month, year },
      include: { lockedBy: true }
    });
  }

  // Lock attendance
  async lockAttendance(organizationId: string, month: number, year: number, lockedById: string, payrollCycle: string) {
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0, 23, 59, 59);

    // Check for pending correction requests
    const pendingCount = await prisma.attendanceCorrection.count({
      where: {
        organizationId,
        date: { gte: monthStart, lte: monthEnd },
        status: 'PENDING'
      }
    });

    if (pendingCount > 0) {
      throw new Error(`Cannot lock attendance. There are ${pendingCount} pending correction requests that must be resolved first.`);
    }

    const lock = await prisma.attendanceLockLog.create({
      data: {
        organizationId,
        month,
        year,
        lockedById,
        payrollCycle
      }
    });

    // Automatically trigger payroll process
    const { PayrollService } = await import('./payroll.service');
    const payrollService = new PayrollService();
    await payrollService.processPayroll({ organizationId, month, year });

    return lock;
  }

  // Unlock attendance (optional override)
  async unlockAttendance(organizationId: string, month: number, year: number) {
    return prisma.attendanceLockLog.deleteMany({
      where: { organizationId, month, year }
    });
  }

  // Submit attendance correction request
  async submitCorrectionRequest(data: {
    organizationId: string;
    employeeId: string;
    date: string | Date;
    issue: string;
    correctStatus: string;
    remarks: string;
    supportingDoc?: string;
  }) {
    // Check if locked
    const isLocked = await this.checkLockStatus(data.organizationId, data.date);
    if (isLocked) {
      throw new Error('Attendance is locked for this period. Cannot submit correction requests.');
    }

    // Try to find matching Attendance record
    const parsedDate = new Date(data.date);
    let year = parsedDate.getFullYear();
    let month = parsedDate.getMonth();
    let dateVal = parsedDate.getDate();

    if (typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date.trim())) {
      year = parsedDate.getUTCFullYear();
      month = parsedDate.getUTCMonth();
      dateVal = parsedDate.getUTCDate();
    }
    const attendanceDate = new Date(Date.UTC(year, month, dateVal));
    const attendance = await prisma.attendance.findUnique({
      where: {
        organizationId_employeeId_date: {
          organizationId: data.organizationId,
          employeeId: data.employeeId,
          date: attendanceDate
        }
      }
    });

    return prisma.attendanceCorrection.create({
      data: {
        organizationId: data.organizationId,
        employeeId: data.employeeId,
        attendanceId: attendance?.id || null,
        date: attendanceDate,
        issue: data.issue,
        correctStatus: data.correctStatus,
        remarks: data.remarks,
        supportingDoc: data.supportingDoc || null,
        status: 'PENDING'
      }
    });
  }

  // Get correction requests
  async getCorrectionRequests(options: QueryOptions) {
    const [requests, total] = await Promise.all([
      prisma.attendanceCorrection.findMany({
        ...options,
        include: { employee: true },
      }),
      prisma.attendanceCorrection.count({ where: options.where })
    ]);
    return { requests, total };
  }

  // Update correction request status (Approve / Reject)
  async updateCorrectionStatus(id: string, organizationId: string, status: 'APPROVED' | 'REJECTED', hrRemarks: string, approvedBy: string) {
    const req = await prisma.attendanceCorrection.findUnique({
      where: { id },
      include: { employee: true }
    });

    if (!req) {
      throw new Error('Correction request not found');
    }

    const isLocked = await this.checkLockStatus(organizationId, req.date);
    if (isLocked) {
      throw new Error('Attendance is locked for this period. Cannot approve/reject correction requests.');
    }

    if (status === 'APPROVED') {
      const attendanceDate = new Date(req.date);
      attendanceDate.setUTCHours(0, 0, 0, 0);

      // Upsert the Attendance record
      await prisma.attendance.upsert({
        where: {
          organizationId_employeeId_date: {
            organizationId,
            employeeId: req.employeeId,
            date: attendanceDate
          }
        },
        update: {
          status: req.correctStatus as AttendanceStatus,
          remarks: `Correction Approved: ${req.remarks}`,
          approvedBy
        },
        create: {
          organizationId,
          employeeId: req.employeeId,
          date: attendanceDate,
          status: req.correctStatus as AttendanceStatus,
          remarks: `Correction Approved: ${req.remarks}`,
          approvedBy
        }
      });
    }

    return prisma.attendanceCorrection.update({
      where: { id },
      data: {
        status,
        hrRemarks,
        approvedBy
      }
    });
  }
}
