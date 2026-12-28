import { Request, Response, NextFunction } from 'express';
import { OnboardingService } from '../services/onboarding.service';
import { successResponse } from '../utils/response';
import { parseQueryParams } from '../utils/prismaHelper';

const onboardingService = new OnboardingService();

export class OnboardingController {
  // Preboarding
  async createCandidate(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await onboardingService.createCandidate(req.body);
      return successResponse(res, result, 'Candidate offer created', 201);
    } catch (err) { next(err); }
  }

  async getAllCandidates(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req, ['candidateName', 'email', 'role']);
      const result = await onboardingService.getAllCandidates(options);
      return successResponse(res, result, 'Candidates retrieved');
    } catch (err) { next(err); }
  }

  async updateCandidate(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await onboardingService.updateCandidate(req.params.id, req.body);
      return successResponse(res, result, 'Candidate updated');
    } catch (err) { next(err); }
  }

  // Onboarding
  async createChecklistItem(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await onboardingService.createChecklistItem(req.body);
      return successResponse(res, result, 'Checklist item added', 201);
    } catch (err) { next(err); }
  }

  async getChecklist(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await onboardingService.getChecklistForEmployee(req.params.employeeId);
      return successResponse(res, result, 'Employee checklist retrieved');
    } catch (err) { next(err); }
  }

  async updateChecklist(req: Request, res: Response, next: NextFunction) {
    try {
      const { completed } = req.body;
      const result = await onboardingService.updateChecklistItem(req.params.id, completed);
      return successResponse(res, result, 'Checklist item updated');
    } catch (err) { next(err); }
  }
}
