import { Request, Response, NextFunction } from 'express';
import { OrgService } from '../services/org.service';
import { successResponse } from '../utils/response';
import { parseQueryParams } from '../utils/prismaHelper';

const orgService = new OrgService();

export class OrgController {
  // Organizations
  async createOrg(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await orgService.createOrg(req.body);
      return successResponse(res, result, 'Organization created', 201);
    } catch (err) { next(err); }
  }

  async getAllOrgs(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req, ['name', 'subdomain']);
      const result = await orgService.getAllOrgs(options);
      return successResponse(res, result, 'Organizations retrieved');
    } catch (err) { next(err); }
  }

  // Departments
  async createDept(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await orgService.createDept(req.body);
      return successResponse(res, result, 'Department created', 201);
    } catch (err) { next(err); }
  }

  async getDept(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await orgService.getDeptById(req.params.id);
      return successResponse(res, result, 'Department retrieved');
    } catch (err) { next(err); }
  }

  async getAllDepts(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req, ['name']);
      const result = await orgService.getAllDepts(options);
      return successResponse(res, result, 'Departments retrieved');
    } catch (err) { next(err); }
  }

  // Designations
  async createDesignation(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await orgService.createDesignation(req.body);
      return successResponse(res, result, 'Designation created', 201);
    } catch (err) { next(err); }
  }

  async getAllDesignations(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req, ['name']);
      const result = await orgService.getAllDesignations(options);
      return successResponse(res, result, 'Designations retrieved');
    } catch (err) { next(err); }
  }
}
