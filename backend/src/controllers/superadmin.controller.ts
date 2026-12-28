import { Request, Response, NextFunction } from 'express';
import { SuperAdminService } from '../services/superadmin.service';
import { successResponse, errorResponse } from '../utils/response';
import { parseQueryParams } from '../utils/prismaHelper';
import { prisma } from '../config/prisma';

const superAdminService = new SuperAdminService();

export class SuperAdminController {
  private async getOrgId(req: Request): Promise<string> {
    if (!req.user || !req.user.id) {
      throw new Error('Unauthorized');
    }
    // Support mock-token-superadmin fallback
    if (req.user.id === 'mock-user-id') {
      const org = await prisma.organization.findFirst();
      if (!org) throw new Error('No organization exists');
      return org.id;
    }
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { organizationId: true },
    });
    if (!user) throw new Error('User not found');
    return user.organizationId;
  }

  // ─── User & Credential Management ────────────────────────────────
  async listUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await this.getOrgId(req);
      const options = parseQueryParams(req);
      options.where = {
        ...options.where,
        organizationId: orgId,
      };
      const result = await superAdminService.listUsers(options);
      return successResponse(res, result, 'Users list retrieved');
    } catch (err) { next(err); }
  }

  async listRoles(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await this.getOrgId(req);
      const result = await superAdminService.listRoles(orgId);
      return successResponse(res, result, 'Roles list retrieved');
    } catch (err) { next(err); }
  }

  async createUser(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await this.getOrgId(req);
      const result = await superAdminService.createUser(req.body, orgId);
      return successResponse(res, result, 'User created successfully', 201);
    } catch (err) { next(err); }
  }

  async updateUserStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { status, locked } = req.body;
      const result = await superAdminService.updateUserStatus(id, status, !!locked);
      return successResponse(res, result, 'User status updated successfully');
    } catch (err) { next(err); }
  }

  async resetUserPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { newPassword } = req.body;
      const tempPassword = await superAdminService.resetUserPassword(id, newPassword);
      return successResponse(res, { tempPassword }, 'Password reset successfully');
    } catch (err) { next(err); }
  }

  async forcePasswordChange(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { mustChange } = req.body;
      const result = await superAdminService.forcePasswordChange(id, !!mustChange);
      return successResponse(res, result, 'Force password change status updated');
    } catch (err) { next(err); }
  }

  async assignRoles(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await this.getOrgId(req);
      const { id } = req.params;
      const { roleIds } = req.body;
      await superAdminService.assignRoles(id, roleIds || [], orgId);
      return successResponse(res, null, 'User roles updated successfully');
    } catch (err) { next(err); }
  }

  async deleteUser(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await superAdminService.deleteUser(id);
      return successResponse(res, null, 'User deleted permanently');
    } catch (err) { next(err); }
  }

  // ─── Employee Database & Lifecycle ─────────────────────────
  async listEmployees(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await this.getOrgId(req);
      const options = parseQueryParams(req);
      options.where = {
        ...options.where,
        organizationId: orgId,
      };
      
      // Parse exitStatus or status mappings if present in query
      if (req.query.status) {
        options.where.status = req.query.status;
      }
      
      const result = await superAdminService.listEmployees(options);
      return successResponse(res, result, 'Employees database list retrieved');
    } catch (err) { next(err); }
  }

  async archiveEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const result = await superAdminService.archiveEmployee(id);
      return successResponse(res, result, 'Employee archived successfully');
    } catch (err) { next(err); }
  }

  async getRetentionSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await this.getOrgId(req);
      const result = await superAdminService.getRetentionSettings(orgId);
      return successResponse(res, result, 'Retention settings retrieved');
    } catch (err) { next(err); }
  }

  async updateRetentionSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await this.getOrgId(req);
      const { years } = req.body;
      if (years === undefined || isNaN(Number(years))) {
        return errorResponse(res, 'Valid years parameter is required', 400);
      }
      const result = await superAdminService.updateRetentionSettings(orgId, Number(years));
      return successResponse(res, result, 'Retention settings updated successfully');
    } catch (err) { next(err); }
  }

  async getRetentionEligibleEmployees(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await this.getOrgId(req);
      const { years } = req.query;
      
      // Load current policy years if not provided in query
      let retentionYears = years ? Number(years) : null;
      if (retentionYears === null) {
        const policy = await superAdminService.getRetentionSettings(orgId);
        retentionYears = policy.retentionPeriodYears;
      }
      
      const result = await superAdminService.getRetentionEligibleEmployees(orgId, retentionYears);
      return successResponse(res, result, 'Retention eligible employees list retrieved');
    } catch (err) { next(err); }
  }

  async backupEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const backup = await superAdminService.generateEmployeeBackup(id);
      
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${backup.fileName}"`);
      return res.send(backup.buffer);
    } catch (err) { next(err); }
  }

  async permanentlyDeleteEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await this.getOrgId(req);
      const { id } = req.params;
      const { reason, retentionPolicyApplied, backupFileName } = req.body;
      
      if (!reason || !backupFileName) {
        return errorResponse(res, 'Reason and verified backup file name are required for deletion', 400);
      }
      
      const deletedByEmail = req.user?.email || 'admin@legpro.com';
      const result = await superAdminService.permanentlyDeleteEmployee(
        id,
        reason,
        deletedByEmail,
        retentionPolicyApplied || '7 Years Default Policy',
        backupFileName,
        orgId
      );
      return successResponse(res, result, 'Employee permanently deleted from active HRMS database');
    } catch (err) { next(err); }
  }

  async listDeletedAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await this.getOrgId(req);
      const logs = await prisma.deletedEmployeeAuditLog.findMany({
        where: { organizationId: orgId },
        orderBy: { deletionDate: 'desc' },
      });
      return successResponse(res, logs, 'Deleted employee audit logs retrieved');
    } catch (err) { next(err); }
  }
}
