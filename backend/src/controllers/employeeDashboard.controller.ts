import { Request, Response, NextFunction } from 'express';
import { EmployeeDashboardService } from '../services/employeeDashboard.service';
import { successResponse } from '../utils/response';

export class EmployeeDashboardController {
  private dashboardService = new EmployeeDashboardService();

  public getDashboard = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const data = await this.dashboardService.getDashboardData(userId);
      return successResponse(res, data, 'Dashboard data retrieved successfully');
    } catch (error) {
      next(error);
    }
  };
}
