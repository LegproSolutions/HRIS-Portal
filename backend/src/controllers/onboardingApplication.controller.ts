import { Request, Response, NextFunction } from 'express';
import { OnboardingApplicationService } from '../services/onboardingApplication.service';
import { JoiningLetterService } from '../services/joiningLetter.service';
import { successResponse } from '../utils/response';
import { prisma } from '../config/prisma';
import path from 'path';

// Helper to determine if user is restricted to a specific client
async function getEnforcedClientId(user: any): Promise<string | null> {
  if (!user || !user.id) return null;
  // If it's the mock-token payload which has roles
  if (['SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN', 'SUPERADMIN', 'HR'].includes(user.role?.toUpperCase())) return null;

  if (user.id === 'mock-user-id') {
    throw new Error('Forbidden: No assigned client for Supervisor');
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { clientId: true, userRoles: { select: { role: { select: { name: true } } } } }
  });
  
  if (!dbUser) return null;

  const roles = dbUser.userRoles.map(ur => ur.role.name.toUpperCase());
  const isGlobal = roles.some(r => ['SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN', 'SUPERADMIN', 'HR'].includes(r));
  
  if (isGlobal) return null; // No restriction

  if (dbUser.clientId) {
    return dbUser.clientId;
  }
  
  throw new Error('Forbidden: No assigned client for Supervisor');
}

// Helper to check application access
async function verifyApplicationAccess(appId: string, user: any) {
  if (!user) return; // public route
  const enforcedClientId = await getEnforcedClientId(user);
  if (enforcedClientId) {
    const app = await prisma.onboardingApplication.findUnique({ where: { id: appId }, select: { clientId: true } });
    if (app && app.clientId !== enforcedClientId) {
      throw new Error('Forbidden: Cannot access onboarding record for another client');
    }
  }
}

const service = new OnboardingApplicationService();
const joiningLetterService = new JoiningLetterService();


export class OnboardingApplicationController {
  // Candidate Endpoints
  async createOnboarding(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.createApplication(req.body);
      return successResponse(res, result, 'Onboarding application created successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  async updateOnboarding(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.updateApplication(req.params.id, req.body);
      return successResponse(res, result, 'Onboarding application updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async getOnboarding(req: Request, res: Response, next: NextFunction) {
    try {
      await verifyApplicationAccess(req.params.id, (req as any).user);
      const result = await service.getApplication(req.params.id);
      if (!result) {
        return res.status(404).json({ success: false, message: 'Application not found' });
      }
      return successResponse(res, result, 'Onboarding application retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async getOnboardingStatus(req: Request, res: Response, next: NextFunction) {
    try {
      await verifyApplicationAccess(req.params.id, (req as any).user);
      const result = await service.getApplicationStatus(req.params.id);
      if (!result) {
        return res.status(404).json({ success: false, message: 'Application not found' });
      }
      return successResponse(res, result, 'Onboarding status retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async submitOnboarding(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.submitApplication(req.params.id);
      return successResponse(res, result, 'Onboarding application submitted successfully');
    } catch (err) {
      next(err);
    }
  }

  // Verification Queue / Admin Endpoints
  async getVerificationQueue(req: Request, res: Response, next: NextFunction) {
      try {
        const user = (req as any).user;
        const isEmployee = user?.role?.toUpperCase() === 'EMPLOYEE';
        
        let enforcedClientId = null;
        if (!isEmployee) {
          enforcedClientId = await getEnforcedClientId(user);
        }

        const filters = {
          clientId: enforcedClientId || (req.query.clientId as string),
          status: req.query.status as any,
          candidateName: req.query.candidateName as string,
          mobile: req.query.mobile as string,
          email: isEmployee ? user.email : (req.query.email as string),
          employeeId: req.query.employeeId as string,
        };
        const result = await service.getVerificationQueue(filters);
      return successResponse(res, result, 'Verification queue retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async approveSection(req: Request, res: Response, next: NextFunction) {
    try {
      await verifyApplicationAccess(req.params.id, (req as any).user);
      const { sectionType, remarks } = req.body;
      const verifiedBy = (req as any).user?.email || 'HR';
      const result = await service.verifySection(req.params.id, sectionType, 'APPROVED', remarks || '', verifiedBy);
      return successResponse(res, result, `Section ${sectionType} approved`);
    } catch (err) {
      next(err);
    }
  }

  async requestSectionChanges(req: Request, res: Response, next: NextFunction) {
    try {
      await verifyApplicationAccess(req.params.id, (req as any).user);
      const { sectionType, remarks } = req.body;
      const verifiedBy = (req as any).user?.email || 'HR';
      const result = await service.verifySection(req.params.id, sectionType, 'CHANGES_REQUESTED', remarks || '', verifiedBy);
      return successResponse(res, result, `Changes requested for section ${sectionType}`);
    } catch (err) {
      next(err);
    }
  }

  async rejectSection(req: Request, res: Response, next: NextFunction) {
    try {
      await verifyApplicationAccess(req.params.id, (req as any).user);
      const { sectionType, remarks } = req.body;
      const verifiedBy = (req as any).user?.email || 'HR';
      const result = await service.verifySection(req.params.id, sectionType, 'REJECTED', remarks || '', verifiedBy);
      return successResponse(res, result, `Section ${sectionType} rejected`);
    } catch (err) {
      next(err);
    }
  }

  async deleteSectionRemarks(req: Request, res: Response, next: NextFunction) {
    try {
      await verifyApplicationAccess(req.params.id, (req as any).user);
      const { sectionType } = req.params;
      const verifiedBy = (req as any).user?.email || 'HR';
      const result = await service.deleteSectionRemarks(req.params.id, sectionType as any, verifiedBy);
      return successResponse(res, result, `Section ${sectionType} remarks deleted`);
    } catch (err) {
      next(err);
    }
  }

  async approveApplication(req: Request, res: Response, next: NextFunction) {
    try {
      await verifyApplicationAccess(req.params.id, (req as any).user);
      const approvedBy = (req as any).user?.email || 'HR';
      const { uanNumber, esicNumber, pfApplicable, esicApplicable } = req.body;
      const result = await service.approveApplication(req.params.id, approvedBy, {
        uanNumber,
        esicNumber,
        pfApplicable,
        esicApplicable
      });

      // ── Auto-generate Joining Letter (non-blocking) ──────────────────────
      try {
        const app = result as any;
        // Resolve org ID
        const { prisma } = await import('../config/prisma');
        let orgId = app?.organizationId;
        if (!orgId) {
          const org = await prisma.organization.findFirst();
          orgId = org?.id;
        }
        if (orgId) {
          await joiningLetterService.generateForEmployee(orgId, {
            employeeId: app?.employeeId ?? undefined,
            employeeName: app?.firstName
              ? `${app.firstName} ${app.lastName ?? ''}`.trim()
              : (app?.candidateName ?? app?.fullName ?? 'Employee'),
            employeeEmail: app?.email ?? app?.personalEmail ?? '',
            employeeCode: app?.employeeCode ?? app?.employeeId ?? undefined,
            designation: app?.designation ?? app?.jobRole ?? undefined,
            department: app?.department ?? undefined,
            clientName: app?.clientName ?? app?.client ?? undefined,
            employmentType: app?.employmentType ?? undefined,
            reportingManager: app?.reportingManager ?? undefined,
            workLocation: app?.workLocation ?? app?.location ?? undefined,
            joiningDate: app?.joiningDate
              ? new Date(app.joiningDate).toISOString().split('T')[0]
              : undefined,
            companyName: 'LEGPRO Technologies Pvt. Ltd.',
            onboardingId: req.params.id,
            generatedBy: approvedBy,
          });
        }
      } catch (letterErr) {
        // Letter generation failure must not break the approval response
        console.error('[JoiningLetter] Auto-generation failed:', letterErr);
      }

      return successResponse(res, result, 'Application approved successfully');
    } catch (err) {
      next(err);
    }
  }


  async rejectApplication(req: Request, res: Response, next: NextFunction) {
    try {
      await verifyApplicationAccess(req.params.id, (req as any).user);
      const { reason } = req.body;
      const rejectedBy = (req as any).user?.email || 'HR';
      const result = await service.rejectApplication(req.params.id, rejectedBy, reason || '');
      return successResponse(res, result, 'Application rejected successfully');
    } catch (err) {
      next(err);
    }
  }

  // Documents Endpoints
  async uploadDocument(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
      }
      const { applicationId, documentType } = req.body;
      const fileUrl = `/uploads/${req.file.filename}`;
      const result = await service.uploadDocument(applicationId, documentType, req.file.originalname, fileUrl, req.file.mimetype);
      return successResponse(res, result, 'Document uploaded successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  async deleteDocument(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.deleteDocument(req.params.id);
      return successResponse(res, result, 'Document deleted successfully');
    } catch (err) {
      next(err);
    }
  }

  // HR Assistance Endpoints
  async requestHRAssistance(req: Request, res: Response, next: NextFunction) {
    try {
      const { reason, message, requestedBy } = req.body;
      const result = await service.requestHRAssistance(req.params.id, reason, message, requestedBy || 'Candidate');
      return successResponse(res, result, 'HR assistance requested successfully');
    } catch (err) {
      next(err);
    }
  }

  async startHRCompletion(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      await verifyApplicationAccess(req.params.id, user);
      const hrUserId = user?.email || 'HR';
      const roleMode = (user?.role === 'SUPERVISOR' || user?.role === 'CLIENT_ADMIN' || user?.role === 'PLANT_MANAGER') ? 'SUPERVISOR' : 'HR';
      const result = await service.startHRCompletion(req.params.id, hrUserId, roleMode);
      return successResponse(res, result, 'Started HR completion mode');
    } catch (err) {
      next(err);
    }
  }

  async hrSubmitOnBehalf(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      await verifyApplicationAccess(req.params.id, user);
      const hrUserId = user?.email || 'HR';
      const roleMode = (user?.role === 'SUPERVISOR' || user?.role === 'CLIENT_ADMIN' || user?.role === 'PLANT_MANAGER') ? 'SUPERVISOR' : 'HR';
      const result = await service.hrSubmitOnBehalf(req.params.id, hrUserId, roleMode);
      return successResponse(res, result, 'Application submitted by HR successfully');
    } catch (err) {
      next(err);
    }
  }

  async getAssistanceStats(req: Request, res: Response, next: NextFunction) {
    try {
      const clientId = req.query.clientId as string | undefined;
      const result = await service.getAssistanceStats(clientId);
      return successResponse(res, result, 'Assistance stats retrieved');
    } catch (err) {
      next(err);
    }
  }

  async getStalledCandidates(req: Request, res: Response, next: NextFunction) {
    try {
      const clientId = req.query.clientId as string | undefined;
      const days = parseInt(req.query.days as string, 10) || 3;
      const result = await service.getStalledCandidates(clientId, days);
      return successResponse(res, result, 'Stalled candidates retrieved');
    } catch (err) {
      next(err);
    }
  }
}
