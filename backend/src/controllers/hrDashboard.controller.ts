import { Request, Response, NextFunction } from 'express';
import { HRDashboardService } from '../services/hrDashboard.service';
import { successResponse } from '../utils/response';

export class HRDashboardController {
  private dashboardService = new HRDashboardService();

  public getDashboard = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const organizationId = req.user!.organizationId;
      const { type, clientId, date } = req.query;

      const filters = {
        organizationId,
        employeeType: (type as 'ALL' | 'INTERNAL' | 'EXTERNAL') || 'ALL',
        clientId: clientId as string | undefined,
        date: date as string | undefined
      };

      const data = await this.dashboardService.getDashboardData(filters);
      return successResponse(res, data, 'HR Dashboard data retrieved successfully');
    } catch (error) {
      next(error);
    }
  };
}
