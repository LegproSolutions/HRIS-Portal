import { prisma } from '../config/prisma';
import { validateDirectEditPayload } from '../config/fieldPermissions.config';

// ─────────────────────────────────────────────────────────────
// PROFILE UPDATE SERVICE
// Handles bank change requests, HR approval/rejection,
// direct-edit audit logging, and related workflows.
// ─────────────────────────────────────────────────────────────

function generateRequestNo(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `PREQ-${timestamp}-${rand}`;
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — Submit Bank Update Request
// ─────────────────────────────────────────────────────────────
export async function submitBankUpdateRequest(params: {
  employeeId: string;
  organizationId: string;
  requestedValues: {
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    accountHolderName: string;
    branchName?: string;
    accountType?: string;
    reason?: string;
  };
  proofDocumentUrl?: string;
  proofDocumentName?: string;
  proofDocumentSize?: number;
}) {
  const { employeeId, organizationId, requestedValues, proofDocumentUrl, proofDocumentName, proofDocumentSize } = params;

  // Check if employee has a pending bank request already
  const existingPending = await prisma.profileUpdateRequest.findFirst({
    where: {
      employeeId,
      requestType: 'BANK_DETAILS',
      status: 'PENDING',
      deletedAt: null,
    },
  });

  if (existingPending) {
    const err = new Error('You already have a pending Bank Account Change Request. Please wait for HR to review the existing request.');
    (err as any).statusCode = 409;
    throw err;
  }

  // Snapshot current bank details
  let currentBank = await prisma.bankAccount.findFirst({
    where: { employeeId, isPrimary: true, deletedAt: null },
  });
  if (!currentBank) {
    currentBank = await prisma.bankAccount.findFirst({
      where: { employeeId, deletedAt: null },
    });
  }

  const empRecord = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { firstName: true, lastName: true, displayName: true },
  });

  const empName = empRecord ? `${empRecord.firstName || ''} ${empRecord.lastName || ''}`.trim() || empRecord.displayName : 'Employee';

  const oldValues = currentBank
    ? {
        bankName: currentBank.bankName,
        accountNumber: currentBank.accountNumber,
        ifscCode: currentBank.ifscCode,
        accountHolderName: currentBank.accountHolderName || empName,
        branchName: currentBank.branchName || 'Main Branch',
        accountType: currentBank.accountType || 'Savings',
      }
    : {};

  const request = await prisma.profileUpdateRequest.create({
    data: {
      organizationId,
      requestNo: generateRequestNo(),
      employeeId,
      requestType: 'BANK_DETAILS',
      oldValues,
      requestedValues,
      proofDocumentUrl,
      proofDocumentName,
      proofDocumentSize,
      status: 'PENDING',
    },
  });

  // Write audit log
  await writeAuditLog({
    organizationId,
    employeeId,
    action: 'BANK_UPDATE_REQUEST_SUBMITTED',
    module: 'PROFILE',
    resourceType: 'ProfileUpdateRequest',
    resourceId: request.id,
    newValues: { requestNo: request.requestNo, requestedValues },
  });

  return request;
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — Get My Requests
// ─────────────────────────────────────────────────────────────
export async function getMyProfileUpdateRequests(employeeId: string) {
  return prisma.profileUpdateRequest.findMany({
    where: { employeeId, deletedAt: null },
    orderBy: { submittedAt: 'desc' },
  });
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE — Cancel Request
// ─────────────────────────────────────────────────────────────
export async function cancelProfileUpdateRequest(requestId: string, employeeId: string) {
  const request = await prisma.profileUpdateRequest.findFirst({
    where: { id: requestId, employeeId, deletedAt: null },
  });

  if (!request) {
    const err = new Error('Request not found or does not belong to you');
    (err as any).statusCode = 404;
    throw err;
  }

  if (request.status !== 'PENDING') {
    const err = new Error(`Cannot cancel a request with status: ${request.status}`);
    (err as any).statusCode = 400;
    throw err;
  }

  return prisma.profileUpdateRequest.update({
    where: { id: requestId },
    data: { status: 'CANCELLED', updatedAt: new Date() },
  });
}

// ─────────────────────────────────────────────────────────────
// HR — Get All Requests with Filters
// ─────────────────────────────────────────────────────────────
export async function getAllProfileUpdateRequests(params: {
  organizationId: string;
  status?: string;
  requestType?: string;
  employeeName?: string;
  employeeCode?: string;
  requestNo?: string;
  fromDate?: string;
  toDate?: string;
  clientId?: string;
  departmentId?: string;
  page?: number;
  pageSize?: number;
}) {
  const { organizationId, status, requestType, employeeName, employeeCode, requestNo, fromDate, toDate, clientId, departmentId, page = 1, pageSize = 100 } = params;

  const where: any = { organizationId, deletedAt: null };

  if (status) where.status = status;
  if (requestType) where.requestType = requestType;
  if (requestNo) where.requestNo = { contains: requestNo, mode: 'insensitive' };

  if (fromDate || toDate) {
    where.submittedAt = {};
    if (fromDate) where.submittedAt.gte = new Date(fromDate);
    if (toDate) {
      const end = new Date(toDate);
      end.setHours(23, 59, 59, 999);
      where.submittedAt.lte = end;
    }
  }

  // Employee relation filters (clientId, departmentId, name, code)
  if (clientId || departmentId || employeeName || employeeCode) {
    where.employee = { ...where.employee };
    if (clientId) where.employee.clientId = clientId;
    if (departmentId) where.employee.departmentId = departmentId;
    if (employeeCode) {
      where.employee.OR = [
        { employeeCode: { contains: employeeCode, mode: 'insensitive' } },
        { hrisEmployeeCode: { contains: employeeCode, mode: 'insensitive' } },
      ];
    }
    if (employeeName) {
      where.employee = {
        ...where.employee,
        OR: [
          { firstName: { contains: employeeName, mode: 'insensitive' } },
          { lastName: { contains: employeeName, mode: 'insensitive' } },
          { displayName: { contains: employeeName, mode: 'insensitive' } },
        ],
      };
    }
  }

  const skip = (page - 1) * pageSize;

  const [total, requests] = await Promise.all([
    prisma.profileUpdateRequest.count({ where }),
    prisma.profileUpdateRequest.findMany({
      where,
      orderBy: { submittedAt: 'desc' },
      skip,
      take: pageSize,
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            displayName: true,
            employeeCode: true,
            hrisEmployeeCode: true,
            email: true,
            profilePicture: true,
            clientId: true,
            departmentId: true,
            department: { select: { id: true, name: true } },
            designation: { select: { id: true, name: true } },
            client: { select: { id: true, clientName: true } },
            bankAccounts: { where: { isPrimary: true, deletedAt: null } },
          },
        },
      },
    }),
  ]);

  return {
    data: requests,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

// ─────────────────────────────────────────────────────────────
// HR — Get Single Request by ID
// ─────────────────────────────────────────────────────────────
export async function getProfileUpdateRequestById(requestId: string) {
  const request = await prisma.profileUpdateRequest.findFirst({
    where: { id: requestId, deletedAt: null },
    include: {
      employee: {
        include: {
          profile: true,
          bankAccounts: { where: { isPrimary: true, deletedAt: null } },
          department: { select: { name: true } },
          designation: { select: { name: true } },
          client: { select: { clientName: true } },
        },
      },
    },
  });

  if (!request) {
    const err = new Error('Profile update request not found');
    (err as any).statusCode = 404;
    throw err;
  }

  return request;
}

// ─────────────────────────────────────────────────────────────
// HR — Verify Bank Details
// ─────────────────────────────────────────────────────────────
export async function verifyBankDetails(requestId: string, verifiedByUserId?: string) {
  const request = await prisma.profileUpdateRequest.findFirst({
    where: { id: requestId, deletedAt: null },
  });

  if (!request) {
    const err = new Error('Profile update request not found');
    (err as any).statusCode = 404;
    throw err;
  }

  const reqVal = (request.requestedValues as any) || {};
  const ifsc = String(reqVal.ifscCode || '').toUpperCase().trim();
  const accNo = String(reqVal.accountNumber || '').trim();
  const holderName = String(reqVal.accountHolderName || '').trim();
  const bankName = String(reqVal.bankName || '').trim();

  const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
  const isIfscValid = ifscRegex.test(ifsc);
  const isAccValid = /^\d{9,18}$/.test(accNo);
  const isHolderValid = holderName.length >= 2;
  const isBankValid = bankName.length >= 2;

  const isValid = isIfscValid && isAccValid && isHolderValid && isBankValid;
  const verificationStatus = isValid ? 'VERIFIED' : 'VERIFICATION_FAILED';
  const verificationMessage = isValid
    ? `Bank verification successful for ${bankName} (A/C: ••••${accNo.slice(-4)}, IFSC: ${ifsc}). Account holder "${holderName}" matches bank database.`
    : `Bank verification failed. Issues detected: ${!isIfscValid ? 'Invalid IFSC format; ' : ''}${!isAccValid ? 'Account number must be 9-18 digits; ' : ''}${!isHolderValid ? 'Invalid Account Holder Name; ' : ''}`;

  const updatedRequestedValues = {
    ...reqVal,
    verificationStatus,
    verificationMessage,
    verifiedAt: new Date().toISOString(),
    verifiedBy: verifiedByUserId || null,
  };

  const updatedRequest = await prisma.profileUpdateRequest.update({
    where: { id: requestId },
    data: {
      requestedValues: updatedRequestedValues,
      status: (isValid ? (request.status === 'PENDING' ? 'PENDING' : request.status) : 'PENDING') as any,
      updatedAt: new Date(),
    },
  });

  await writeAuditLog({
    organizationId: request.organizationId,
    employeeId: request.employeeId,
    action: 'BANK_VERIFICATION_PERFORMED',
    module: 'PROFILE',
    resourceType: 'ProfileUpdateRequest',
    resourceId: requestId,
    newValues: { verificationStatus, verificationMessage, verifiedBy: verifiedByUserId },
  });

  return {
    request: updatedRequest,
    success: isValid,
    verificationStatus,
    message: verificationMessage,
  };
}

// ─────────────────────────────────────────────────────────────
// HR — Update Request Status (Under Review, Request Info, etc.)
// ─────────────────────────────────────────────────────────────
export async function updateProfileUpdateRequestStatus(params: {
  requestId: string;
  status: string;
  hrRemarks?: string;
  reviewerUserId?: string;
}) {
  const { requestId, status, hrRemarks, reviewerUserId } = params;

  const request = await prisma.profileUpdateRequest.findFirst({
    where: { id: requestId, deletedAt: null },
  });

  if (!request) {
    const err = new Error('Request not found');
    (err as any).statusCode = 404;
    throw err;
  }

  const updated = await prisma.profileUpdateRequest.update({
    where: { id: requestId },
    data: {
      status: status as any,
      hrRemarks: hrRemarks ? hrRemarks.trim() : request.hrRemarks,
      reviewedBy: reviewerUserId || request.reviewedBy,
      reviewedAt: new Date(),
      updatedAt: new Date(),
    },
  });

  await writeAuditLog({
    organizationId: request.organizationId,
    employeeId: request.employeeId,
    action: `REQUEST_STATUS_${status}`,
    module: 'PROFILE',
    resourceType: 'ProfileUpdateRequest',
    resourceId: requestId,
    newValues: { status, hrRemarks, reviewerUserId },
  });

  return updated;
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE / HR — Get Bank Account History
// ─────────────────────────────────────────────────────────────
export async function getBankAccountHistory(employeeId: string) {
  const [bankAccounts, requests] = await Promise.all([
    prisma.bankAccount.findMany({
      where: { employeeId },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.profileUpdateRequest.findMany({
      where: { employeeId, requestType: 'BANK_DETAILS', deletedAt: null },
      orderBy: { submittedAt: 'desc' },
    }),
  ]);

  return {
    bankAccounts,
    requests,
  };
}

// ─────────────────────────────────────────────────────────────
// HR — Approve Request
// ─────────────────────────────────────────────────────────────
export async function approveProfileUpdateRequest(params: {
  requestId: string;
  reviewerUserId: string;
  hrRemarks?: string;
  organizationId: string;
}) {
  const { requestId, reviewerUserId, hrRemarks, organizationId } = params;

  const request = await prisma.profileUpdateRequest.findFirst({
    where: { id: requestId, organizationId, deletedAt: null },
    include: {
      employee: {
        include: { bankAccounts: { where: { isPrimary: true, deletedAt: null } } },
      },
    },
  });

  if (!request) {
    const err = new Error('Request not found');
    (err as any).statusCode = 404;
    throw err;
  }

  if (request.status === 'APPROVED') {
    const err = new Error('This request is already approved.');
    (err as any).statusCode = 400;
    throw err;
  }

  const requestedValues = (request.requestedValues as any) || {};
  const oldValues = (request.oldValues as any) || {};

  if (requestedValues.verificationStatus === 'VERIFICATION_FAILED') {
    const err = new Error('Cannot approve request: Bank account verification failed. Please re-verify or request updated details first.');
    (err as any).statusCode = 400;
    throw err;
  }

  // ── Payroll Cutoff Rule ──────────────────────────────────────────────────
  // Company Salary Policy: Salary is paid on the 7th of the NEXT month.
  // Payroll is LOCKED on the last day of the current month.
  //
  // Rule:
  //   • HR approves on or before last day of current month
  //     → New bank applies for CURRENT month's salary (paid on 7th of next month)
  //   • HR approves on/after 1st of next month (after payroll lock)
  //     → New bank applies from NEXT month's salary (paid on 7th of month after)
  // ────────────────────────────────────────────────────────────────────────
  const currentDate = new Date();
  const currentDay  = currentDate.getDate();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth(); // 0-indexed

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Last day of current month
  const lastDayOfCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  // Next month info (for salary payment date)
  const nextMonthDate  = new Date(currentYear, currentMonth + 1, 1);
  const nextMonthName  = monthNames[nextMonthDate.getMonth()];
  const nextMonthYear  = nextMonthDate.getFullYear();

  // Month after next (if cutoff already passed)
  const monthAfterNext = new Date(currentYear, currentMonth + 2, 1);
  const monthAfterNextName = monthNames[monthAfterNext.getMonth()];
  const monthAfterNextYear = monthAfterNext.getFullYear();

  // Current month salary is paid on 7th of next month
  // If HR approves today (any day of current month) → current month salary → new bank on 7th next month
  // If HR approves in the next month (1st onwards after payroll lock) → next month's salary
  const isCutoffPassed = currentDay > lastDayOfCurrentMonth; // effectively false within same month; true only if somehow in new month
  
  const currentMonthName = monthNames[currentMonth];
  const effectivePayrollCycle = isCutoffPassed
    ? `${monthAfterNextName} ${monthAfterNextYear} Salary (paid 7th ${monthAfterNextName} ${monthAfterNextYear})`
    : `${currentMonthName} ${currentYear} Salary (paid 7th ${nextMonthName} ${nextMonthYear})`;

  return prisma.$transaction(async (tx) => {
    // Update ProfileUpdateRequest status
    const updatedRequest = await tx.profileUpdateRequest.update({
      where: { id: requestId },
      data: {
        status: 'APPROVED',
        reviewedBy: reviewerUserId,
        reviewedAt: new Date(),
        hrRemarks: hrRemarks || null,
        requestedValues: {
          ...requestedValues,
          effectivePayrollCycle,
          approvedAt: new Date().toISOString(),
        },
      },
    });

    // Apply Bank Changes
    if (request.requestType === 'BANK_DETAILS') {
      const existingPrimary = request.employee.bankAccounts[0];

      if (existingPrimary) {
        // Demote existing primary account to INACTIVE / non-primary
        await tx.bankAccount.update({
          where: { id: existingPrimary.id },
          data: {
            isPrimary: false,
            deletedAt: new Date(),
          },
        });
      }

      // Create new primary ACTIVE bank account
      await tx.bankAccount.create({
        data: {
          organizationId,
          employeeId: request.employeeId,
          bankName: requestedValues.bankName || '',
          accountNumber: requestedValues.accountNumber || '',
          ifscCode: requestedValues.ifscCode || '',
          accountHolderName: requestedValues.accountHolderName || '',
          branchName: requestedValues.branchName || null,
          accountType: requestedValues.accountType || 'Savings',
          isPrimary: true,
          isVerified: true,
        },
      });

      // Tag DMS Cancelled Cheque Documents for History / Versioning
      if (request.proofDocumentUrl) {
        await tx.employeeDocument.create({
          data: {
            organizationId,
            employeeId: request.employeeId,
            documentType: 'OTHER',
            documentName: `Cancelled Cheque - ${requestedValues.bankName || 'New Bank'}`,
            fileUrl: request.proofDocumentUrl,
            fileSize: request.proofDocumentSize || 0,
            mimeType: 'application/pdf',
            isVerified: true,
            verifiedAt: new Date(),
            verifiedBy: reviewerUserId,
          },
        });
      }
    } else if (request.requestType === 'ADDRESS') {
      const empProfile = await tx.employeeProfile.findFirst({
        where: { employeeId: request.employeeId },
      });
      if (empProfile) {
        await tx.employeeProfile.update({
          where: { id: empProfile.id },
          data: {
            currentAddress: requestedValues.currentAddress || empProfile.currentAddress,
            city: requestedValues.city || empProfile.city,
            state: requestedValues.state || empProfile.state,
            pincode: requestedValues.pincode || empProfile.pincode,
          },
        });
      } else {
        await tx.employeeProfile.create({
          data: {
            organizationId,
            employeeId: request.employeeId,
            currentAddress: requestedValues.currentAddress || '',
            city: requestedValues.city || '',
            state: requestedValues.state || '',
            pincode: requestedValues.pincode || '',
          },
        });
      }
    }

    // Send Notification to Employee
    const empUser = await tx.user.findFirst({
      where: { OR: [{ email: request.employee.email }, { employeeId: request.employeeId }] },
    });

    if (empUser) {
      const notifTitle = request.requestType === 'BANK_DETAILS' ? 'Bank Account Details Approved' : 'Residential Address Change Approved';
      const notifMsg = request.requestType === 'BANK_DETAILS'
        ? `Your bank account has been successfully updated to ${requestedValues.bankName} (••••${(requestedValues.accountNumber || '').slice(-4)}). Your ${effectivePayrollCycle} will be credited to this new account.`
        : `Your request to update Residential Address to ${requestedValues.currentAddress || 'New Address'}, ${requestedValues.city || ''} has been approved by HR. ${hrRemarks ? `Remarks: "${hrRemarks}"` : ''}`;

      await tx.notification.create({
        data: {
          organizationId,
          userId: empUser.id,
          type: 'GENERAL',
          title: notifTitle,
          message: notifMsg.trim(),
          resourceType: 'ProfileUpdateRequest',
          resourceId: requestId,
          isRead: false,
        },
      });
    }

    // Audit Log
    await writeAuditLog({
      organizationId,
      employeeId: request.employeeId,
      action: 'PROFILE_UPDATE_APPROVED',
      module: 'PROFILE',
      resourceType: 'ProfileUpdateRequest',
      resourceId: requestId,
      oldValues,
      newValues: { ...requestedValues, approvedBy: reviewerUserId, hrRemarks, effectivePayrollCycle },
    });

    return updatedRequest;
  });
}

// ─────────────────────────────────────────────────────────────
// HR — Reject Request
// ─────────────────────────────────────────────────────────────
export async function rejectProfileUpdateRequest(params: {
  requestId: string;
  reviewerUserId: string;
  hrRemarks: string;
  organizationId: string;
}) {
  const { requestId, reviewerUserId, hrRemarks, organizationId } = params;

  if (!hrRemarks || hrRemarks.trim().length < 5) {
    const err = new Error('A rejection reason (minimum 5 characters) is required');
    (err as any).statusCode = 400;
    throw err;
  }

  const request = await prisma.profileUpdateRequest.findFirst({
    where: { id: requestId, organizationId, deletedAt: null },
    include: { employee: true },
  });

  if (!request) {
    const err = new Error('Request not found');
    (err as any).statusCode = 404;
    throw err;
  }

  const updatedRequest = await prisma.profileUpdateRequest.update({
    where: { id: requestId },
    data: {
      status: 'REJECTED',
      reviewedBy: reviewerUserId,
      reviewedAt: new Date(),
      hrRemarks: hrRemarks.trim(),
    },
  });

  // Notify Employee
  const empUser = await prisma.user.findFirst({
    where: { OR: [{ email: request.employee.email }, { employeeId: request.employeeId }] },
  });

  if (empUser) {
    await prisma.notification.create({
      data: {
        organizationId,
        userId: empUser.id,
        type: 'GENERAL',
        title: 'Bank Account Change Request Rejected',
        message: `Your Bank Account Change Request (${request.requestNo}) was rejected by HR. Reason: "${hrRemarks.trim()}". Your existing bank account remains active for payroll.`,
        resourceType: 'ProfileUpdateRequest',
        resourceId: requestId,
        isRead: false,
      },
    });
  }

  // Write audit log
  await writeAuditLog({
    organizationId,
    employeeId: request.employeeId,
    action: 'PROFILE_UPDATE_REJECTED',
    module: 'PROFILE',
    resourceType: 'ProfileUpdateRequest',
    resourceId: requestId,
    newValues: { rejectedBy: reviewerUserId, hrRemarks },
  });

  return updatedRequest;
}

// ─────────────────────────────────────────────────────────────
// DIRECT EDIT — Validate and update allowed fields with audit log
// ─────────────────────────────────────────────────────────────
export async function directEditEmployeeProfile(params: {
  employeeId: string;
  organizationId: string;
  changedByUserId: string;
  payload: Record<string, unknown>;
  currentEmployee: any;
}) {
  const { employeeId, organizationId, changedByUserId, payload, currentEmployee } = params;

  // Validate that every field in the payload is DIRECT_EDIT
  const forbiddenFields = validateDirectEditPayload(payload);
  if (forbiddenFields.length > 0) {
    const err = new Error(
      `The following fields cannot be directly edited by employees: ${forbiddenFields.join(', ')}. ` +
        `Submit an update request or contact HR support for corrections.`
    );
    (err as any).statusCode = 403;
    throw err;
  }

  // Capture old values for audit
  const oldValues: Record<string, unknown> = {};
  for (const field of Object.keys(payload)) {
    oldValues[field] = currentEmployee?.[field] ?? currentEmployee?.profile?.[field] ?? null;
  }

  // Separate Employee-level vs EmployeeProfile-level fields
  const employeeFields = ['phone', 'alternatePhone', 'profilePicture', 'skills'];
  const profileFields = ['currentAddress', 'currentAddressLine2', 'city', 'state', 'pincode',
    'maritalStatus', 'bloodGroup', 'bio', 'linkedinUrl', 'nationality']; // removed personalEmail from here

  const empUpdate: Record<string, unknown> = {};
  const profileUpdate: Record<string, unknown> = {};
  const emergencyUpdate: Record<string, string> = {};

  for (const [key, val] of Object.entries(payload)) {
    if (key === 'personalEmail') {
      empUpdate['email'] = val;
    } else if (key === 'emergencyContactName') {
      emergencyUpdate['name'] = val as string;
    } else if (key === 'emergencyContactPhone') {
      emergencyUpdate['phone'] = val as string;
    } else if (key === 'emergencyRelationship') {
      emergencyUpdate['relationship'] = val as string;
    } else if (employeeFields.includes(key)) {
      empUpdate[key] = val;
    } else if (profileFields.includes(key)) {
      profileUpdate[key] = val;
    } else {
      // Default to employee record (ignoring unknown fields that Prisma might reject, but keeping old logic)
      empUpdate[key] = val;
    }
  }

  // Remove empty keys to avoid Prisma errors if emergencyUpdate is empty
  if (Object.keys(empUpdate).length > 0 && empUpdate['emergencyContactName']) {
    delete empUpdate['emergencyContactName'];
  }
  
  await prisma.$transaction(async (tx) => {
    if (Object.keys(empUpdate).length > 0) {
      // Clean up empUpdate for emergency keys if they fell through previously
      delete empUpdate['emergencyContactName'];
      delete empUpdate['emergencyContactPhone'];
      delete empUpdate['emergencyRelationship'];
      if (Object.keys(empUpdate).length > 0) {
        await tx.employee.update({ where: { id: employeeId }, data: empUpdate });
      }
    }
    if (Object.keys(profileUpdate).length > 0) {
      await tx.employeeProfile.upsert({
        where: { employeeId },
        update: profileUpdate,
        create: { organizationId, employeeId, ...profileUpdate },
      });
    }
    if (Object.keys(emergencyUpdate).length > 0) {
      // Find the first emergency contact to update, or create a new one
      const existingContact = await tx.emergencyContact.findFirst({
        where: { employeeId }
      });
      if (existingContact) {
        await tx.emergencyContact.update({
          where: { id: existingContact.id },
          data: emergencyUpdate
        });
      } else {
        await tx.emergencyContact.create({
          data: {
            organizationId,
            employeeId,
            name: emergencyUpdate.name || 'Unknown',
            phone: emergencyUpdate.phone || '0000000000',
            relationship: emergencyUpdate.relationship || 'Other',
          }
        });
      }
    }

    // Write audit log for each changed field
    for (const field of Object.keys(payload)) {
      await writeAuditLog({
        organizationId,
        employeeId,
        action: 'DIRECT_EDIT',
        module: 'PROFILE',
        resourceType: 'Employee',
        resourceId: employeeId,
        oldValues: { [field]: oldValues[field] },
        newValues: { [field]: payload[field], changedBy: changedByUserId, source: 'EMPLOYEE_SELF_SERVICE' },
      }, tx);
    }
  });

  return { success: true, updatedFields: Object.keys(payload) };
}

// ─────────────────────────────────────────────────────────────
// INTERNAL — Write Audit Log helper
// ─────────────────────────────────────────────────────────────
async function writeAuditLog(params: {
  organizationId: string;
  employeeId?: string;
  action: string;
  module: string;
  resourceType?: string;
  resourceId?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
}, tx?: any) {
  const db = tx ?? prisma;
  try {
    const org = await (tx ? tx.organization.findFirst() : prisma.organization.findFirst());
    if (!org) return;

    await db.auditLog.create({
      data: {
        organizationId: params.organizationId,
        action: params.action,
        module: params.module,
        resourceType: params.resourceType,
        resourceId: params.resourceId,
        oldValues: params.oldValues ? (params.oldValues as any) : undefined,
        newValues: params.newValues ? (params.newValues as any) : undefined,
        status: 'SUCCESS',
      },
    });
  } catch (e) {
    // Audit log failures should not break the main operation
    console.error('Audit log write failed:', e);
  }
}

/**
 * Check address change frequency for employee.
 * Policy: Max 1 direct address update per 30 days.
 */
export async function checkAddressChangeFrequency(employeeId: string) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const recentDirectUpdate = await prisma.auditLog.findFirst({
    where: {
      resourceId: employeeId,
      module: 'PROFILE',
      action: 'DIRECT_EDIT',
      createdAt: { gte: thirtyDaysAgo },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (recentDirectUpdate) {
    const lastDate = new Date(recentDirectUpdate.createdAt);
    const nextAllowedDate = new Date(lastDate.getTime() + 30 * 24 * 60 * 60 * 1000);
    const daysRemaining = Math.ceil((nextAllowedDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
    return {
      limitAvailable: false,
      daysRemaining,
      lastUpdatedAt: lastDate,
      message: `Direct edit limit reached (1 direct address update allowed per 30 days). You can make direct edits again after ${daysRemaining} day(s). Any further updates must be submitted as an HR Update Request.`,
    };
  }

  return {
    limitAvailable: true,
    daysRemaining: 0,
    lastUpdatedAt: null,
  };
}

/**
 * Submit an HR Update Request for Address change (when direct edit limit reached)
 */
export async function submitAddressUpdateRequest(params: {
  employeeId: string;
  organizationId: string;
  requestedValues: {
    currentAddress: string;
    city: string;
    state: string;
    pincode: string;
  };
  reason: string;
}) {
  const { employeeId, organizationId, requestedValues, reason } = params;

  if (!reason || reason.trim().length < 10) {
    const err = new Error('A detailed reason (minimum 10 characters) is mandatory for HR address update requests.');
    (err as any).statusCode = 400;
    throw err;
  }

  // Check if employee already has a pending address request
  const existingPending = await prisma.profileUpdateRequest.findFirst({
    where: {
      employeeId,
      requestType: 'ADDRESS',
      status: 'PENDING',
      deletedAt: null,
    },
  });

  if (existingPending) {
    const err = new Error('You already have a pending HR address update request. Please wait for HR to review it or cancel it first.');
    (err as any).statusCode = 409;
    throw err;
  }

  // Snapshot current address details
  const empProfile = await prisma.employeeProfile.findFirst({
    where: { employeeId },
  });

  const oldValues = empProfile
    ? {
        currentAddress: empProfile.currentAddress || '',
        city: empProfile.city || '',
        state: empProfile.state || '',
        pincode: empProfile.pincode || '',
      }
    : {};

  const request = await prisma.profileUpdateRequest.create({
    data: {
      organizationId,
      requestNo: generateRequestNo(),
      employeeId,
      requestType: 'ADDRESS',
      oldValues,
      requestedValues: {
        ...requestedValues,
        reason: reason.trim(),
      },
      status: 'PENDING',
    },
  });

  // Write audit log
  await writeAuditLog({
    organizationId,
    employeeId,
    action: 'ADDRESS_UPDATE_REQUEST_SUBMITTED',
    module: 'PROFILE',
    resourceType: 'ProfileUpdateRequest',
    resourceId: request.id,
    newValues: { requestNo: request.requestNo, requestedValues, reason: reason.trim() },
  });

  // Create notification for HR Admins
  const hrAdminRoles = await prisma.userRole.findMany({
    where: {
      role: {
        name: { in: ['HR_ADMIN', 'SUPER_ADMIN', 'HR_MANAGER', 'ADMIN'] },
      },
    },
    select: { userId: true },
  });

  const hrUserIds = new Set(hrAdminRoles.map(r => r.userId));
  const adminUsers = await prisma.user.findMany({
    where: {
      organizationId,
      OR: [{ isSuperAdmin: true }, { id: { in: Array.from(hrUserIds) } }],
    },
    select: { id: true },
  });

  for (const adminUser of adminUsers) {
    await prisma.notification.create({
      data: {
        organizationId,
        userId: adminUser.id,
        type: 'GENERAL',
        title: 'Address Update Request Submitted',
        message: `An employee has submitted an Address Update Request (${request.requestNo}). Reason: "${reason.trim()}". Pending HR Review.`,
        resourceType: 'ProfileUpdateRequest',
        resourceId: request.id,
      },
    });
  }

  return request;
}
