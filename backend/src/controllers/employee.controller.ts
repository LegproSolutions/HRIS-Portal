import { Request, Response, NextFunction } from 'express';
import { EmployeeService } from '../services/employee.service';
import { successResponse } from '../utils/response';
import { errorResponse } from '../utils/response';
import { parseQueryParams } from '../utils/prismaHelper';
import { validateDirectEditPayload } from '../config/fieldPermissions.config';
import { directEditEmployeeProfile } from '../services/profileUpdate.service';

const employeeService = new EmployeeService();

export class EmployeeController {
  async getMyPersonal(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const role = String(user?.role || '').toUpperCase();
      const isPlatformOwner = ['SUPER_ADMIN', 'SUPERADMIN'].includes(role);
      const isGlobalHr = ['HR', 'HR_ADMIN', 'HR_MANAGER'].includes(role);
      if (!isPlatformOwner && !isGlobalHr) {
        return errorResponse(res, 'This profile endpoint is only available to platform owners and global HR users', 403);
      }
      const result = isPlatformOwner
        ? await employeeService.getPlatformOwnerProfile(user.id)
        : await employeeService.getHrProfile(user.id);
      return successResponse(res, result, 'Personal profile retrieved successfully');
    } catch (err: any) {
      if (err.statusCode) return errorResponse(res, err.message, err.statusCode);
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await employeeService.createEmployee(req.body);
      return successResponse(res, result, 'Employee created successfully', 201);
    } catch (err) {
      next(err);
    }
  }

  async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await employeeService.getEmployeeById(req.params.id);
      return successResponse(res, result, 'Employee retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req, ['firstName', 'lastName', 'fullName', 'email', 'location']);
      const result = await employeeService.getAllEmployees(options);
      return successResponse(res, result, 'Employees retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await employeeService.updateEmployee(req.params.id, req.body);
      const invitationEmailSent = 'invitationEmailSent' in result
        ? result.invitationEmailSent
        : undefined;
      const message = invitationEmailSent === true
        ? 'Employee updated and invitation email sent successfully'
        : invitationEmailSent === false
          ? 'Employee updated, but invitation email was not sent'
          : 'Employee updated successfully';
      return successResponse(res, result, message);
    } catch (err) {
      next(err);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await employeeService.deleteEmployee(req.params.id);
      return successResponse(res, null, 'Employee deleted successfully');
    } catch (err) {
      next(err);
    }
  }

  async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      if (['SUPER_ADMIN', 'SUPERADMIN'].includes(String(user?.role || '').toUpperCase())) {
        return successResponse(res, null, 'Platform owner accounts do not have an employee profile');
      }
      const result = await employeeService.getEmployeeProfileByUserIdOrEmail(user?.id, user?.email);
      return successResponse(res, result, 'Employee profile retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async getDynamicProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const result = await employeeService.getDynamicProfileEngineData(user?.id, user?.email, user?.role);
      return successResponse(res, result, 'Metadata-driven dynamic profile retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  /**
   * PUT /api/employees/me/personal
   *
   * Field-Permission-Aware Update:
   * - Employees may only update DIRECT_EDIT fields.
   * - Platform owners and global HR users may update their own account details.
   * - Any attempt to update READ_ONLY or UPDATE_REQUEST fields returns 403.
   * - Employee direct edits are recorded in the AuditLog.
   *
   * For bank details, use POST /api/profile/update-requests/bank
   * For read-only corrections, raise an HR support ticket.
   */
  async updateMyPersonal(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const role = String(user?.role || '').toUpperCase();
      const isPlatformOwner = ['SUPER_ADMIN', 'SUPERADMIN'].includes(role);
      const isGlobalHr = ['HR', 'HR_ADMIN', 'HR_MANAGER'].includes(role);
      if (isPlatformOwner || isGlobalHr) {
        const { firstName, lastName, email, phone, dateOfBirth } = req.body || {};
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';
        const normalizedDob = typeof dateOfBirth === 'string' ? dateOfBirth.trim() : dateOfBirth;
        const allowedKeys = ['firstName', 'lastName', 'email', 'phone', 'dateOfBirth'];
        const hasUnknownFields = Object.keys(req.body || {}).some((key) => !allowedKeys.includes(key));

        if (hasUnknownFields || typeof firstName !== 'string' || firstName.trim().length < 1 || firstName.trim().length > 100 ||
            typeof lastName !== 'string' || lastName.trim().length > 100) {
          return errorResponse(res, 'Enter a valid first and last name.', 400);
        }
        if (typeof email !== 'string' || normalizedEmail.length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
          return errorResponse(res, 'Enter a valid email address.', 400);
        }
        if (typeof phone !== 'string' ||
            (normalizedPhone && !/^[6-9]\d{9}$/.test(normalizedPhone))) {
          return errorResponse(res, 'Enter a valid 10-digit mobile number starting with 6-9.', 400);
        }

        let parsedDateOfBirth: Date | null = null;
        if (typeof normalizedDob !== 'string') {
          return errorResponse(res, 'Enter a valid date of birth.', 400);
        }
        if (normalizedDob) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDob)) {
            return errorResponse(res, 'Enter a valid date of birth.', 400);
          }
          parsedDateOfBirth = new Date(`${normalizedDob}T00:00:00.000Z`);
          if (Number.isNaN(parsedDateOfBirth.getTime()) || parsedDateOfBirth.toISOString().slice(0, 10) !== normalizedDob ||
              parsedDateOfBirth > new Date()) {
            return errorResponse(res, 'Date of birth must be a valid date that is not in the future.', 400);
          }
        }

        const profileData = {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: normalizedEmail,
          phone: normalizedPhone || null,
          dateOfBirth: parsedDateOfBirth,
        };
        const result = isPlatformOwner
          ? await employeeService.updatePlatformOwnerProfile(user.id, profileData)
          : await employeeService.updateHrProfile(user.id, profileData);
        return successResponse(res, result, 'Personal profile updated successfully');
      }

      const emp = await employeeService.getEmployeeProfileByUserIdOrEmail(user?.id, user?.email);
      if (!emp) return errorResponse(res, 'Employee profile not found', 404);

      // ── Security: field-level permission check ──────────────
      const forbiddenFields = validateDirectEditPayload(req.body);
      if (forbiddenFields.length > 0) {
        return errorResponse(
          res,
          `The following fields cannot be directly edited: ${forbiddenFields.join(', ')}. ` +
            `Use an update request for bank details, or contact HR support for corrections to official information.`,
          403
        );
      }

      if (Object.keys(req.body).length === 0) {
        return errorResponse(res, 'No fields provided for update', 400);
      }

      // ── Address Validation ───────────────────────────────────
      const { currentAddress, city, state, pincode } = req.body;
      if (currentAddress !== undefined && (typeof currentAddress !== 'string' || currentAddress.trim().length < 5)) {
        return errorResponse(res, 'Current address must be at least 5 characters long.', 400);
      }
      if (city !== undefined && (typeof city !== 'string' || !/^[a-zA-Z\s.-]{2,}$/.test(city.trim()))) {
        return errorResponse(res, 'City/District must contain at least 2 letters (no special characters or numbers).', 400);
      }
      if (state !== undefined && (typeof state !== 'string' || !/^[a-zA-Z\s.-]{2,}$/.test(state.trim()))) {
        return errorResponse(res, 'State must contain at least 2 letters (no special characters or numbers).', 400);
      }
      if (pincode !== undefined && (typeof pincode !== 'string' || !/^[1-9][0-9]{5}$/.test(pincode.trim()))) {
        return errorResponse(res, 'Pincode must be a valid 6-digit Indian postal code starting with 1-9.', 400);
      }

      const result = await directEditEmployeeProfile({
        employeeId: emp.id,
        organizationId: emp.organizationId,
        changedByUserId: user.id ?? 'system',
        payload: req.body,
        currentEmployee: emp,
      });

      return successResponse(res, result, 'Personal information updated successfully');
    } catch (err: any) {
      if (err.statusCode === 403) return errorResponse(res, err.message, 403);
      next(err);
    }
  }

  /**
   * POST /api/employees/me/update-request
   * @deprecated — kept for backward compatibility.
   * Clients should use POST /api/profile/update-requests/bank
   */
  async requestUpdate(req: Request, res: Response, next: NextFunction) {
    try {
      return errorResponse(
        res,
        'This endpoint is deprecated. Please use POST /api/profile/update-requests/bank for bank update requests.',
        410
      );
    } catch (err) {
      next(err);
    }
  }
}
