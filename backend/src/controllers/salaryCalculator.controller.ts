import { Request, Response, NextFunction } from 'express';
import { SalaryCalculatorService } from '../services/salaryCalculator.service';
import { successResponse, errorResponse } from '../utils/response';
import { prisma } from '../config/prisma';
import type {
  SalaryBasis,
  EmploymentScheme,
  DeductionType,
} from '../services/salaryCalculator.service';

const service = new SalaryCalculatorService();

// ─── Helper: resolve organizationId from req.user ────────────────────────────

async function getOrgId(req: Request): Promise<string> {
  if (!req.user) throw new Error('Unauthorized');
  if (req.user.id === 'mock-user-id') {
    const org = await prisma.organization.findFirst();
    if (!org) throw new Error('No organization found');
    return org.id;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { organizationId: true },
  });
  if (!user) throw new Error('User not found');
  return user.organizationId;
}

// ─── Controller ──────────────────────────────────────────────────────────────

export class SalaryCalculatorController {
  // ── Config ──────────────────────────────────────────────────────────────────

  async getConfig(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await getOrgId(req);
      const config = await service.getConfig(orgId);
      return successResponse(res, config, 'Salary calculator config retrieved');
    } catch (err) {
      next(err);
    }
  }

  async updateConfig(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await getOrgId(req);
      const config = await service.updateConfig(orgId, req.body);
      return successResponse(res, config, 'Salary calculator config updated');
    } catch (err) {
      next(err);
    }
  }

  // ── Calculate ────────────────────────────────────────────────────────────────

  async calculate(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        salaryBasis,
        inputAmount,
        employmentScheme,
        deductionType,
        tdsPercent,
        overrides,
      } = req.body;

      if (!salaryBasis || !inputAmount || !employmentScheme || !deductionType) {
        return errorResponse(res, 'salaryBasis, inputAmount, employmentScheme, and deductionType are required', 400);
      }

      if (Number(inputAmount) <= 0) {
        return errorResponse(res, 'Salary amount must be greater than zero', 400);
      }

      if (deductionType === 'TDS' && tdsPercent !== undefined) {
        if (Number(tdsPercent) < 0 || Number(tdsPercent) > 100) {
          return errorResponse(res, 'TDS percentage must be between 0 and 100', 400);
        }
      }

      const orgId = await getOrgId(req);
      const result = await service.calculate({
        salaryBasis: salaryBasis as SalaryBasis,
        inputAmount: Number(inputAmount),
        employmentScheme: employmentScheme as EmploymentScheme,
        deductionType: deductionType as DeductionType,
        tdsPercent: tdsPercent ? Number(tdsPercent) : 0,
        overrides,
        organizationId: orgId,
      });

      return successResponse(res, result, 'Salary calculated successfully');
    } catch (err) {
      next(err);
    }
  }

  // ── Drafts ───────────────────────────────────────────────────────────────────

  async saveDraft(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await getOrgId(req);
      const draft = await service.saveDraft(orgId, {
        ...req.body,
        createdBy: req.user?.id,
      });
      return successResponse(res, draft, 'Salary structure saved as draft', 201);
    } catch (err) {
      next(err);
    }
  }

  async getDrafts(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await getOrgId(req);
      const drafts = await service.getDrafts(orgId);
      return successResponse(res, drafts, 'Drafts retrieved');
    } catch (err) {
      next(err);
    }
  }

  async getDraft(req: Request, res: Response, next: NextFunction) {
    try {
      const draft = await service.getDraft(req.params.id);
      if (!draft) return errorResponse(res, 'Draft not found', 404);
      return successResponse(res, draft, 'Draft retrieved');
    } catch (err) {
      next(err);
    }
  }
}
