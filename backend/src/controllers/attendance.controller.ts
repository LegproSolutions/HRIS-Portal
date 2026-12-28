import { Request, Response, NextFunction } from 'express';
import { AttendanceService } from '../services/attendance.service';
import { successResponse } from '../utils/response';
import { parseQueryParams } from '../utils/prismaHelper';

const attendanceService = new AttendanceService();

export class AttendanceController {
  // Check-In / Out
  async checkIn(req: Request, res: Response, next: NextFunction) {
    try {
      const employeeId = req.body.employeeId || req.user?.id; // Allow manual override for HR
      const result = await attendanceService.checkIn(employeeId);
      return successResponse(res, result, 'Checked in successfully', 201);
    } catch (err) { next(err); }
  }

  async checkOut(req: Request, res: Response, next: NextFunction) {
    try {
      const employeeId = req.body.employeeId || req.user?.id;
      const result = await attendanceService.checkOut(employeeId);
      return successResponse(res, result, 'Checked out successfully');
    } catch (err) { next(err); }
  }

  async getRecords(req: Request, res: Response, next: NextFunction) {
    try {
      // Extract custom filter params before parseQueryParams processes them
      // (they are not direct fields on the Attendance model)
      const attendanceType = req.query.attendanceType as string | undefined;
      const clientId = req.query.clientId as string | undefined;

      // Remove these from query so parseQueryParams doesn't add them to where
      delete (req.query as any).attendanceType;
      delete (req.query as any).clientId;

      const options = parseQueryParams(req);
      
      const userMail = req.user?.email;
      const userRole = req.user?.role;

      // Build the employee filter for attendanceSource and clientId
      let employeeFilter: any = {};

      if (attendanceType === 'INTERNAL') {
        employeeFilter.attendanceSource = 'INTERNAL';
      } else if (attendanceType === 'EXTERNAL') {
        employeeFilter.attendanceSource = 'CLIENT_UPLOAD';
        if (clientId && clientId !== 'all') {
          employeeFilter.clientId = clientId;
        }
      }
      
      if (userMail && userRole) {
        const { prisma } = await import('../config/prisma');
        const userObj = await prisma.user.findFirst({
          where: { email: userMail }
        });

        if (userRole === 'EMPLOYEE') {
          const employeeId = userObj?.employeeId || 'none';
          options.where = { ...options.where, employeeId };
        } else if (userRole === 'MANAGER' || userRole === 'SUPERVISOR' || userRole === 'TEAMLEAD') {
          const supervisorEmpId = userObj?.employeeId || 'none';
          const supervisorClientId = userObj?.clientId || null;
          
          employeeFilter.managerId = supervisorEmpId;
          
          // Apply client filter: if supervisor has an assigned clientId, only show employees of that client
          // If supervisor has no assigned clientId (internal supervisor), we filter for employees with no clientId
          if (supervisorClientId) {
            employeeFilter.clientId = supervisorClientId;
          } else {
            employeeFilter.clientId = null;
          }
        }
      }

      // Apply employee nested filter if we have any
      if (Object.keys(employeeFilter).length > 0) {
        options.where = {
          ...options.where,
          employee: {
            ...(options.where?.employee || {}),
            ...employeeFilter,
          }
        };
      }

      // Sort by attendance date in ascending order
      options.orderBy = { date: 'asc' };

      const result = await attendanceService.getAttendanceRecords(options);
      return successResponse(res, result, 'Attendance records retrieved');
    } catch (err) { next(err); }
  }

  // Leaves
  async applyLeave(req: Request, res: Response, next: NextFunction) {
    try {
      let employeeId = req.body.employeeId;
      if (req.user?.role === 'EMPLOYEE' || !employeeId) {
        const { prisma } = await import('../config/prisma');
        const userObj = await prisma.user.findUnique({ where: { id: req.user?.id } });
        if (!userObj?.employeeId) {
          throw new Error('Employee profile not found for the logged-in user');
        }
        employeeId = userObj.employeeId;
      }
      
      const data = {
        ...req.body,
        employeeId,
      };
      const result = await attendanceService.applyLeave(data);
      return successResponse(res, result, 'Leave request submitted', 201);
    } catch (err) { next(err); }
  }

  async updateLeaveStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.body;
      const result = await attendanceService.updateLeaveStatus(req.params.id, status);
      return successResponse(res, result, `Leave request ${status.toLowerCase()}`);
    } catch (err) { next(err); }
  }

  async getLeaveRequests(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req);
      const userRole = req.user?.role;

      // EMPLOYEE: only see their own leave requests
      if (userRole === 'EMPLOYEE') {
        const { prisma } = await import('../config/prisma');
        const userObj = await prisma.user.findUnique({ where: { id: req.user?.id } });
        const employeeId = userObj?.employeeId || 'none';
        options.where = { ...options.where, employeeId };
      }

      const result = await attendanceService.getLeaveRequests(options);
      return successResponse(res, result, 'Leave requests retrieved');
    } catch (err) { next(err); }
  }

  async getLeaveBalances(req: Request, res: Response, next: NextFunction) {
    try {
      let employeeId = req.params.employeeId;
      if (!employeeId && req.user?.id) {
        const { prisma } = await import('../config/prisma');
        const userObj = await prisma.user.findUnique({ where: { id: req.user.id } });
        employeeId = userObj?.employeeId || req.user.id;
      }
      
      if (!employeeId) throw new Error('Employee ID required');
      const result = await attendanceService.getLeaveBalances(employeeId);
      return successResponse(res, result, 'Leave balances retrieved');
    } catch (err) { next(err); }
  }

  async importAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const { clientId, month, year, attendanceType } = req.body;
      if (!attendanceType) {
        throw new Error('attendanceType is a required field');
      }
      if (attendanceType === 'EXTERNAL' && !clientId) {
        throw new Error('clientId is required for external client attendance');
      }
      if (!month || !year) {
        throw new Error('month and year are required fields');
      }
      if (!req.file) {
        throw new Error('No attendance file uploaded');
      }
      const uploadedById = req.user?.id;
      if (!uploadedById) {
        throw new Error('Uploaded by user not found in request context');
      }

      const result = await attendanceService.importAttendance(
        attendanceType,
        clientId || null,
        Number(month),
        Number(year),
        req.file.buffer,
        req.file.originalname,
        uploadedById
      );

      return successResponse(res, result, 'Attendance import process completed');
    } catch (err) { next(err); }
  }

  async getUploadHistory(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req);
      const result = await attendanceService.getUploadHistory(options);
      return successResponse(res, result, 'Upload history retrieved');
    } catch (err) { next(err); }
  }

  async getUploadStats(req: Request, res: Response, next: NextFunction) {
    try {
      const uploadedById = req.user?.id;
      if (!uploadedById) throw new Error('Unauthorized');
      const { prisma } = await import('../config/prisma');
      const user = await prisma.user.findUnique({ where: { id: uploadedById } });
      const orgId = user?.organizationId;
      if (!orgId) throw new Error('Organization not found for user');

      const result = await attendanceService.getUploadStats(orgId);
      return successResponse(res, result, 'Upload stats retrieved');
    } catch (err) { next(err); }
  }

  async submitCorrectionRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const { prisma } = await import('../config/prisma');
      const userObj = await prisma.user.findUnique({ where: { id: req.user?.id } });
      const organizationId = userObj?.organizationId;
      if (!organizationId) throw new Error('Organization not found for user');

      const employeeId = userObj?.employeeId || req.body.employeeId;
      if (!employeeId) throw new Error('Employee profile not found');

      const result = await attendanceService.submitCorrectionRequest({
        organizationId,
        employeeId,
        date: req.body.date,
        issue: req.body.issue,
        correctStatus: req.body.correctStatus,
        remarks: req.body.remarks,
        supportingDoc: req.body.supportingDoc,
      });

      return successResponse(res, result, 'Attendance correction request submitted successfully', 201);
    } catch (err) { next(err); }
  }

  async getCorrectionRequests(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req);
      
      const { prisma } = await import('../config/prisma');
      const userObj = await prisma.user.findUnique({ where: { id: req.user?.id } });
      const organizationId = userObj?.organizationId;
      if (!organizationId) throw new Error('Organization not found for user');

      options.where = { ...options.where, organizationId };

      if (req.user?.role === 'EMPLOYEE') {
        const employeeId = userObj?.employeeId || 'none';
        options.where = { ...options.where, employeeId };
      }

      const result = await attendanceService.getCorrectionRequests(options);
      return successResponse(res, result, 'Correction requests retrieved successfully');
    } catch (err) { next(err); }
  }

  async updateCorrectionStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { prisma } = await import('../config/prisma');
      const userObj = await prisma.user.findUnique({ where: { id: req.user?.id } });
      const organizationId = userObj?.organizationId;
      if (!organizationId) throw new Error('Organization not found for user');

      const { status, hrRemarks } = req.body;
      const approvedBy = userObj?.id || '';

      const result = await attendanceService.updateCorrectionStatus(
        req.params.id,
        organizationId,
        status,
        hrRemarks,
        approvedBy
      );

      return successResponse(res, result, `Correction request ${status.toLowerCase()} successfully`);
    } catch (err) { next(err); }
  }

  async lockAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const { prisma } = await import('../config/prisma');
      const userObj = await prisma.user.findUnique({ where: { id: req.user?.id } });
      const organizationId = userObj?.organizationId;
      if (!organizationId) throw new Error('Organization not found for user');

      const { month, year, payrollCycle } = req.body;
      const lockedById = userObj?.id || '';

      const result = await attendanceService.lockAttendance(
        organizationId,
        Number(month),
        Number(year),
        lockedById,
        payrollCycle
      );

      return successResponse(res, result, 'Attendance locked successfully and payroll process triggered');
    } catch (err) { next(err); }
  }

  async getLockStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { prisma } = await import('../config/prisma');
      const userObj = await prisma.user.findUnique({ where: { id: req.user?.id } });
      const organizationId = userObj?.organizationId;
      if (!organizationId) throw new Error('Organization not found for user');

      const { month, year } = req.query;
      if (!month || !year) throw new Error('Month and year are required parameters');

      const result = await attendanceService.getLockLog(
        organizationId,
        Number(month),
        Number(year)
      );

      return successResponse(res, { locked: !!result, log: result }, 'Lock status retrieved successfully');
    } catch (err) { next(err); }
  }
}
