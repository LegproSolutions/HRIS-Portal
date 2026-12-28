import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { successResponse } from '../utils/response';
import { parseQueryParams } from '../utils/prismaHelper';

export class AnalyticsController {
  async getDashboardStats(req: Request, res: Response, next: NextFunction) {
    try {
      const [totalEmployees, activeEmployees, openTickets, totalAssets] = await Promise.all([
        prisma.employee.count(),
        prisma.employee.count({ where: { status: 'ACTIVE' } }),
        prisma.ticket.count({ where: { status: 'OPEN' } }),
        prisma.asset.count(),
      ]);

      return successResponse(res, {
        totalEmployees,
        activeEmployees,
        openTickets,
        totalAssets,
      }, 'Dashboard analytics retrieved');
    } catch (err) { next(err); }
  }

  async getHeadcountTrend(req: Request, res: Response, next: NextFunction) {
    try {
      // Mock/Simulated monthly trend
      const trend = [
        { month: 'Jan', headcount: 142, newHires: 8, exits: 3 },
        { month: 'Feb', headcount: 147, newHires: 12, exits: 7 },
        { month: 'Mar', headcount: 152, newHires: 10, exits: 5 },
        { month: 'Apr', headcount: 158, newHires: 9, exits: 3 },
        { month: 'May', headcount: 163, newHires: 11, exits: 6 },
        { month: 'Jun', headcount: 169, newHires: 14, exits: 8 },
      ];
      return successResponse(res, trend, 'Headcount trend retrieved');
    } catch (err) { next(err); }
  }

  async getAttritionTrend(req: Request, res: Response, next: NextFunction) {
    try {
      const trend = [
        { month: 'Jan', rate: 2.1, voluntary: 2, involuntary: 1 },
        { month: 'Feb', rate: 4.8, voluntary: 5, involuntary: 2 },
        { month: 'Mar', rate: 3.3, voluntary: 4, involuntary: 1 },
        { month: 'Apr', rate: 1.9, voluntary: 2, involuntary: 1 },
        { month: 'May', rate: 3.7, voluntary: 5, involuntary: 1 },
        { month: 'Jun', rate: 4.9, voluntary: 6, involuntary: 2 },
      ];
      return successResponse(res, trend, 'Attrition trend retrieved');
    } catch (err) { next(err); }
  }

  async getPayrollCost(req: Request, res: Response, next: NextFunction) {
    try {
      const trend = [
        { month: 'Jan', total: 12400000, basic: 8200000, allowances: 2800000, bonus: 1400000 },
        { month: 'Feb', total: 12800000, basic: 8500000, allowances: 2900000, bonus: 1400000 },
        { month: 'Mar', total: 13200000, basic: 8700000, allowances: 3000000, bonus: 1500000 },
        { month: 'Apr', total: 13600000, basic: 9000000, allowances: 3100000, bonus: 1500000 },
        { month: 'May', total: 14100000, basic: 9300000, allowances: 3200000, bonus: 1600000 },
        { month: 'Jun', total: 14800000, basic: 9700000, allowances: 3400000, bonus: 1700000 },
      ];
      return successResponse(res, trend, 'Payroll cost trend retrieved');
    } catch (err) { next(err); }
  }

  async getDeptDistribution(req: Request, res: Response, next: NextFunction) {
    try {
      const distributions = await prisma.employee.groupBy({
        by: ['departmentId'],
        _count: {
          id: true,
        },
      });

      // Map department names
      const result = [];
      for (const dist of distributions) {
        if (!dist.departmentId) continue;
        const dept = await prisma.department.findUnique({
          where: { id: dist.departmentId },
        });
        result.push({
          name: dept?.name || 'Unknown',
          value: dist._count.id,
        });
      }

      return successResponse(res, result, 'Department distributions retrieved');
    } catch (err) { next(err); }
  }

  // Audit Logs
  async getAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req, ['action', 'details']);
      const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
          skip: options.skip,
          take: options.take,
          orderBy: options.orderBy,
          where: options.where,
        }),
        prisma.auditLog.count({ where: options.where }),
      ]);
      return successResponse(res, { logs, total }, 'Audit logs retrieved');
    } catch (err) { next(err); }
  }

  // File Upload
  async uploadFile(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        throw new Error('No file uploaded');
      }
      return successResponse(res, {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path,
      }, 'File uploaded successfully');
    } catch (err) { next(err); }
  }
}
