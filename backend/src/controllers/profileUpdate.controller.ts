import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  submitBankUpdateRequest,
  getMyProfileUpdateRequests,
  cancelProfileUpdateRequest,
  getAllProfileUpdateRequests,
  getProfileUpdateRequestById,
  approveProfileUpdateRequest,
  rejectProfileUpdateRequest,
  directEditEmployeeProfile,
  verifyBankDetails,
  updateProfileUpdateRequestStatus,
  getBankAccountHistory,
} from '../services/profileUpdate.service';
import { EmployeeService } from '../services/employee.service';
import { successResponse } from '../utils/response';
import { errorResponse } from '../utils/response';
import { FIELD_PERMISSIONS } from '../config/fieldPermissions.config';

const employeeService = new EmployeeService();

// ─── File Upload Configuration ──────────────────────────────
const uploadDir = path.join(process.cwd(), 'uploads', 'bank-proofs');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const ext = path.extname(file.originalname);
    cb(null, `bank-proof-${unique}${ext}`);
  },
});

const ALLOWED_MIME_TYPES = [
  'image/jpeg', 'image/png', 'image/webp',
  'application/pdf',
];

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, WebP, and PDF files are accepted as proof documents'));
    }
  },
}).single('proofDocument');

// ─── Helper ─────────────────────────────────────────────────
async function resolveEmployee(user: any): Promise<any> {
  const emp = await employeeService.getEmployeeProfileByUserIdOrEmail(user?.id, user?.email);
  if (!emp) {
    const err = new Error('Employee profile not found');
    (err as Error & { statusCode?: number }).statusCode = 404;
    throw err;
  }
  return emp;
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — GET /api/profile/field-permissions
// Returns the field permission configuration for the client.
// ─────────────────────────────────────────────────────────────
export async function getFieldPermissions(_req: Request, res: Response, next: NextFunction) {
  try {
    return successResponse(res, FIELD_PERMISSIONS, 'Field permissions retrieved');
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — PUT /api/profile/direct-edit
// Direct edit of DIRECT_EDIT-level fields only. Rejects others.
// ─────────────────────────────────────────────────────────────
export async function directEdit(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    const emp = await resolveEmployee(user);

    // Block employees who are not ACTIVE
    if (emp.status !== 'ACTIVE') {
      return errorResponse(res, 'Direct profile editing is only available for active employees', 403);
    }

    const result = await directEditEmployeeProfile({
      employeeId: emp.id,
      organizationId: emp.organizationId,
      changedByUserId: user.id,
      payload: req.body,
      currentEmployee: emp,
    });

    return successResponse(res, result, 'Profile updated successfully');
  } catch (err: any) {
    if (err.statusCode === 403) {
      return errorResponse(res, err.message, 403);
    }
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — POST /api/profile/update-requests/bank
// Submit a bank details update request with proof document.
// ─────────────────────────────────────────────────────────────
export async function submitBankRequest(req: Request, res: Response, next: NextFunction) {
  upload(req, res, async (uploadErr) => {
    if (uploadErr) {
      return errorResponse(res, uploadErr.message, 400);
    }

    try {
      const user = (req as any).user;
      const emp = await resolveEmployee(user);

      if (emp.status !== 'ACTIVE') {
        return errorResponse(res, 'Update requests are only available for active employees', 403);
      }

      const { bankName, accountNumber, confirmAccountNumber, ifscCode, accountHolderName, branchName, accountType, reason, reasonOther } = req.body;

      // Validate required fields
      if (!bankName || !accountNumber || !confirmAccountNumber || !ifscCode || !accountHolderName || !branchName) {
        return errorResponse(res, 'Bank Name, Account Holder Name, Account Number, Confirm Account Number, IFSC Code, and Branch Name are required.', 400);
      }

      const finalReason = reason === 'Other' ? (reasonOther || '').trim() : (reason || '').trim();
      if (!finalReason || finalReason.length < 5) {
        return errorResponse(res, 'A clear Reason for Change (minimum 5 characters) is required.', 400);
      }

      // Confirm Account Number match check
      if (accountNumber.trim() !== confirmAccountNumber.trim()) {
        return errorResponse(res, 'Account numbers do not match.', 400);
      }

      // IFSC Code format validation (4 letters, 0, 6 alphanumeric)
      const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
      if (!ifscRegex.test(ifscCode.trim().toUpperCase())) {
        return errorResponse(res, 'Invalid IFSC Code format. Should be 4 letters, 0, followed by 6 characters (e.g. HDFC0001234).', 400);
      }

      // Proof document is mandatory
      if (!req.file) {
        return errorResponse(res, 'A mandatory supporting proof document (Cancelled Cheque, Bank Passbook, or Bank Statement) is required.', 400);
      }

      // Check current active bank account to prevent submitting identical account
      const currentPrimary = await (await import('../config/prisma')).prisma.bankAccount.findFirst({
        where: { employeeId: emp.id, isPrimary: true, deletedAt: null },
      });
      if (currentPrimary && currentPrimary.accountNumber === accountNumber.trim()) {
        return errorResponse(res, 'This account is already registered with your profile.', 400);
      }

      // Build proof URL (relative path served as static)
      const proofDocumentUrl = `/uploads/bank-proofs/${req.file.filename}`;

      const request = await submitBankUpdateRequest({
        employeeId: emp.id,
        organizationId: emp.organizationId,
        requestedValues: {
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          ifscCode: ifscCode.trim().toUpperCase(),
          accountHolderName: accountHolderName.trim(),
          branchName: branchName.trim(),
          accountType: accountType || 'Savings',
          reason: finalReason,
        },
        proofDocumentUrl,
        proofDocumentName: req.file.originalname,
        proofDocumentSize: req.file.size,
      });

      return successResponse(res, request, 'Bank account change request submitted successfully. Pending HR approval.', 201);
    } catch (err: any) {
      if (err.statusCode) return errorResponse(res, err.message, err.statusCode);
      return errorResponse(res, err.message || 'Failed to submit bank update request', 500);
    }
  });
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — GET /api/profile/update-requests/my
// Get all requests for the currently logged-in employee.
// ─────────────────────────────────────────────────────────────
export async function getMyRequests(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    const emp = await resolveEmployee(user);
    const requests = await getMyProfileUpdateRequests(emp.id);
    return successResponse(res, requests, 'My profile update requests retrieved');
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — DELETE /api/profile/update-requests/:id/cancel
// ─────────────────────────────────────────────────────────────
export async function cancelRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    const emp = await resolveEmployee(user);
    const result = await cancelProfileUpdateRequest(req.params.id, emp.id);
    return successResponse(res, result, 'Request cancelled successfully');
  } catch (err: any) {
    if (err.statusCode) return errorResponse(res, err.message, err.statusCode);
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// HR — GET /api/profile/update-requests
// List all requests with filters. HR/SuperAdmin only.
// ─────────────────────────────────────────────────────────────
export async function getAllRequests(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;

    // We need the org from the user's context
    // Resolve org via any employee or org lookup
    const org = await (await import('../config/prisma')).prisma.organization.findFirst();
    if (!org) return errorResponse(res, 'Organization not found', 404);

    const { status, requestType, employeeName, employeeCode, requestNo, fromDate, toDate, clientId, departmentId, page, pageSize } = req.query as any;

    const result = await getAllProfileUpdateRequests({
      organizationId: org.id,
      status,
      requestType,
      employeeName,
      employeeCode,
      requestNo,
      fromDate,
      toDate,
      clientId,
      departmentId,
      page: page ? parseInt(page) : 1,
      pageSize: pageSize ? parseInt(pageSize) : 100,
    });

    return successResponse(res, result, 'Profile update requests retrieved');
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// HR — GET /api/profile/update-requests/:id
// Get single request details.
// ─────────────────────────────────────────────────────────────
export async function getRequestById(req: Request, res: Response, next: NextFunction) {
  try {
    const request = await getProfileUpdateRequestById(req.params.id);
    return successResponse(res, request, 'Profile update request retrieved');
  } catch (err: any) {
    if (err.statusCode) return errorResponse(res, err.message, err.statusCode);
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// HR — POST /api/profile/update-requests/:id/approve
// ─────────────────────────────────────────────────────────────
export async function approveRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    const org = await (await import('../config/prisma')).prisma.organization.findFirst();
    if (!org) return errorResponse(res, 'Organization not found', 404);

    const result = await approveProfileUpdateRequest({
      requestId: req.params.id,
      reviewerUserId: user.id,
      hrRemarks: req.body.hrRemarks,
      organizationId: org.id,
    });

    return successResponse(res, result, 'Request approved. Employee profile has been updated.');
  } catch (err: any) {
    if (err.statusCode) return errorResponse(res, err.message, err.statusCode);
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// HR — POST /api/profile/update-requests/:id/reject
// ─────────────────────────────────────────────────────────────
export async function rejectRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    const org = await (await import('../config/prisma')).prisma.organization.findFirst();
    if (!org) return errorResponse(res, 'Organization not found', 404);

    const { hrRemarks } = req.body;
    if (!hrRemarks || hrRemarks.trim().length < 5) {
      return errorResponse(res, 'A rejection reason (minimum 5 characters) is required', 400);
    }

    const result = await rejectProfileUpdateRequest({
      requestId: req.params.id,
      reviewerUserId: user.id,
      hrRemarks: hrRemarks.trim(),
      organizationId: org.id,
    });

    return successResponse(res, result, 'Request rejected. Employee has been notified.');
  } catch (err: any) {
    if (err.statusCode) return errorResponse(res, err.message, err.statusCode);
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// HR — POST /api/profile/update-requests/:id/verify
// Performs bank details verification API check
// ─────────────────────────────────────────────────────────────
export async function verifyBank(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    const result = await verifyBankDetails(req.params.id, user?.id);
    return successResponse(res, result, result.message);
  } catch (err: any) {
    if (err.statusCode) return errorResponse(res, err.message, err.statusCode);
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// HR — PUT /api/profile/update-requests/:id/status
// Update request status (e.g. UNDER_REVIEW, VERIFICATION_FAILED)
// ─────────────────────────────────────────────────────────────
export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    const { status, hrRemarks } = req.body;
    if (!status) return errorResponse(res, 'Status parameter is required', 400);

    const result = await updateProfileUpdateRequestStatus({
      requestId: req.params.id,
      status,
      hrRemarks,
      reviewerUserId: user?.id,
    });
    return successResponse(res, result, `Request status updated to ${status}`);
  } catch (err: any) {
    if (err.statusCode) return errorResponse(res, err.message, err.statusCode);
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE / HR — GET /api/profile/bank-history/:employeeId
// Retrieve full bank account history & request history for an employee
// ─────────────────────────────────────────────────────────────
export async function getBankHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    let employeeId = req.params.employeeId;
    const isHr = ['HR_ADMIN', 'SUPER_ADMIN'].includes(String(user?.role || '').toUpperCase());

    if (!employeeId || employeeId === 'me') {
      const emp = await resolveEmployee(user);
      employeeId = emp.id;
    } else if (!isHr) {
      const emp = await resolveEmployee(user);
      if (emp.id !== employeeId) {
        return errorResponse(res, 'You can only view your own bank account history', 403);
      }
    }

    const history = await getBankAccountHistory(employeeId);
    return successResponse(res, history, 'Bank account history retrieved successfully');
  } catch (err: any) {
    if (err.statusCode) return errorResponse(res, err.message, err.statusCode);
    next(err);
  }
}

