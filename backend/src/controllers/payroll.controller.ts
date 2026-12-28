import { Request, Response, NextFunction } from 'express';
import { PayrollService } from '../services/payroll.service';
import { successResponse } from '../utils/response';
import { parseQueryParams } from '../utils/prismaHelper';
import { ExitStatus, PayrollStatus } from '@prisma/client';

const service = new PayrollService();

export class PayrollController {
  // Components
  async createComponent(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.createComponent(req.body);
      return successResponse(res, result, 'Salary component created', 201);
    } catch (err) { next(err); }
  }

  async getComponents(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.getComponents();
      return successResponse(res, result, 'Salary components retrieved');
    } catch (err) { next(err); }
  }

  async updateComponent(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.updateComponent(req.params.id, req.body);
      return successResponse(res, result, 'Salary component updated');
    } catch (err) { next(err); }
  }

  // Processing
  async process(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.processPayroll(req.body);
      return successResponse(res, result, 'Payroll processed successfully');
    } catch (err) { next(err); }
  }

  async getRecords(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req);
      const result = await service.getPayrollRecords(options);
      return successResponse(res, result, 'Payroll records retrieved');
    } catch (err) { next(err); }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.body;
      const result = await service.updatePayrollStatus(req.params.id, status as PayrollStatus);
      return successResponse(res, result, `Payroll record marked as ${status.toLowerCase()}`);
    } catch (err) { next(err); }
  }

  // Exits
  async initiateExit(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.initiateExit(req.body);
      return successResponse(res, result, 'Exit initiated successfully', 201);
    } catch (err) { next(err); }
  }

  async getExits(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req);
      const result = await service.getExits(options);
      return successResponse(res, result, 'Exit records retrieved');
    } catch (err) { next(err); }
  }

  async updateExit(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, clearanceProgress } = req.body;
      const result = await service.updateExitStatus(req.params.id, status as ExitStatus, clearanceProgress);
      return successResponse(res, result, 'Exit record updated');
    } catch (err) { next(err); }
  }
}
