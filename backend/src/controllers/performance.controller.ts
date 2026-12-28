import { Request, Response, NextFunction } from 'express';
import { PerformanceService } from '../services/performance.service';
import { successResponse } from '../utils/response';
import { parseQueryParams } from '../utils/prismaHelper';
import { ApprovalStatus } from '@prisma/client';

const service = new PerformanceService();

export class PerformanceController {
  // Goals
  async createGoal(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.createGoal(req.body);
      return successResponse(res, result, 'Goal created', 201);
    } catch (err) { next(err); }
  }

  async getGoals(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req);
      const result = await service.getGoals(options);
      return successResponse(res, result, 'Goals retrieved');
    } catch (err) { next(err); }
  }

  async updateGoal(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.updateGoal(req.params.id, req.body);
      return successResponse(res, result, 'Goal updated');
    } catch (err) { next(err); }
  }

  // Reviews
  async createReview(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.createReview(req.body);
      return successResponse(res, result, 'Review submitted', 201);
    } catch (err) { next(err); }
  }

  async getReviews(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req);
      const result = await service.getReviews(options);
      return successResponse(res, result, 'Reviews retrieved');
    } catch (err) { next(err); }
  }

  // Mobility Jobs
  async createJob(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.createJob(req.body);
      return successResponse(res, result, 'Job posted', 201);
    } catch (err) { next(err); }
  }

  async getJobs(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req, ['title', 'location', 'department']);
      const result = await service.getJobs(options);
      return successResponse(res, result, 'Jobs retrieved');
    } catch (err) { next(err); }
  }

  // Promotions
  async createPromotion(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.createPromotion(req.body);
      return successResponse(res, result, 'Promotion request initiated', 201);
    } catch (err) { next(err); }
  }

  async getPromotions(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req);
      const result = await service.getPromotions(options);
      return successResponse(res, result, 'Promotions retrieved');
    } catch (err) { next(err); }
  }

  async approvePromotion(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.body;
      const approvedBy = req.user?.email || 'Admin';
      const result = await service.updatePromotionStatus(req.params.id, status as ApprovalStatus, approvedBy);
      return successResponse(res, result, `Promotion request status updated to ${status}`);
    } catch (err) { next(err); }
  }

  // Transfers
  async createTransfer(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.createTransfer(req.body);
      return successResponse(res, result, 'Transfer request initiated', 201);
    } catch (err) { next(err); }
  }

  async getTransfers(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req);
      const result = await service.getTransfers(options);
      return successResponse(res, result, 'Transfers retrieved');
    } catch (err) { next(err); }
  }

  async approveTransfer(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.body;
      const approvedBy = req.user?.email || 'Admin';
      const result = await service.updateTransferStatus(req.params.id, status as ApprovalStatus, approvedBy);
      return successResponse(res, result, `Transfer request status updated to ${status}`);
    } catch (err) { next(err); }
  }
}
