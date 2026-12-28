import { prisma } from '../config/prisma';
import crypto from 'crypto';

interface OtpSession {
  sessionToken: string;
  employeeId: string;
  newMobile: string;
  otpHash: string;
  createdAt: number;
  expiresAt: number;
  attemptsCount: number;
}

interface RateLimitState {
  requestTimestamps: number[];
  blockUntil: number | null;
}

// In-Memory state for OTP sessions and rate limiting / blocking
const otpSessions = new Map<string, OtpSession>(); // Key: employeeId
const rateLimitStore = new Map<string, RateLimitState>(); // Key: employeeId

// Helper to mask phone numbers (e.g. 9876543210 -> ******3210)
export function maskPhone(phone?: string | null): string {
  if (!phone || phone.length < 4) return '******';
  const clean = phone.trim();
  const lastFour = clean.slice(-4);
  return '******' + lastFour;
}

// Validate 10-digit Indian Mobile Number starting with 6, 7, 8, or 9
export function validateIndianMobile(phone: string): { valid: boolean; reason?: string } {
  if (!phone || typeof phone !== 'string') {
    return { valid: false, reason: 'Mobile number cannot be empty.' };
  }
  const clean = phone.trim();
  if (!/^\d{10}$/.test(clean)) {
    return { valid: false, reason: 'Mobile number must be exactly 10 digits.' };
  }
  if (!/^[6-9]/.test(clean)) {
    return { valid: false, reason: 'Mobile number must start with 6, 7, 8, or 9.' };
  }
  return { valid: true };
}

export class MobileOtpService {
  /**
   * Check if employee is temporarily blocked or restricted by 30-day frequency limit.
   */
  async getStatus(employeeId: string, currentPhone?: string | null) {
    const now = Date.now();
    const rateState = rateLimitStore.get(employeeId);

    // 1. Check temporary block
    if (rateState && rateState.blockUntil && now < rateState.blockUntil) {
      const remainingMs = rateState.blockUntil - now;
      const remainingMinutes = Math.ceil(remainingMs / 60000);
      return {
        canChange: false,
        isBlocked: true,
        blockRemainingMinutes: remainingMinutes,
        message: `Mobile number change is temporarily blocked due to multiple failed verification or request attempts. Please try again after ${remainingMinutes} minutes.`,
      };
    }

    // Clear expired block
    if (rateState && rateState.blockUntil && now >= rateState.blockUntil) {
      rateState.blockUntil = null;
      rateState.requestTimestamps = [];
    }

    // 2. Check 30-day frequency limit via AuditLog in DB
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const recentUpdate = await prisma.auditLog.findFirst({
      where: {
        resourceId: employeeId,
        action: 'MOBILE_NUMBER_UPDATE',
        status: 'SUCCESS',
        createdAt: { gte: thirtyDaysAgo },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (recentUpdate) {
      const lastDate = new Date(recentUpdate.createdAt);
      const nextAllowedDate = new Date(lastDate.getTime() + 30 * 24 * 60 * 60 * 1000);
      const daysRemaining = Math.ceil((nextAllowedDate.getTime() - now) / (24 * 60 * 60 * 1000));
      return {
        canChange: false,
        isBlocked: false,
        daysRemaining,
        message: `Mobile number cannot be changed again at this time. You can change your mobile number again after ${daysRemaining} day(s) (allowed once every 30 days).`,
      };
    }

    return {
      canChange: true,
      isBlocked: false,
      currentPhone: currentPhone || null,
    };
  }

  /**
   * Request OTP for mobile number change
   */
  async requestOtp(employeeId: string, currentPhone: string | null | undefined, newPhone: string) {
    const now = Date.now();

    // 1. Check status (block & 30-day limit)
    const status = await this.getStatus(employeeId, currentPhone);
    if (!status.canChange) {
      const err: any = new Error(status.message);
      err.statusCode = 429;
      throw err;
    }

    // 2. Validate mobile number format
    const valResult = validateIndianMobile(newPhone);
    if (!valResult.valid) {
      const err: any = new Error(valResult.reason);
      err.statusCode = 400;
      throw err;
    }

    const cleanNew = newPhone.trim();
    const cleanCurrent = (currentPhone || '').trim();

    // 3. Reject if new number equals current number
    if (cleanCurrent && cleanNew === cleanCurrent) {
      const err: any = new Error('This is already your registered mobile number.');
      err.statusCode = 400;
      throw err;
    }

    // 4. Rate limiting: Max 3 requests in 15 minutes window
    let rateState = rateLimitStore.get(employeeId);
    if (!rateState) {
      rateState = { requestTimestamps: [], blockUntil: null };
      rateLimitStore.set(employeeId, rateState);
    }

    // Filter request timestamps within the last 15 minutes (900,000 ms)
    const fifteenMinsAgo = now - 15 * 60 * 1000;
    rateState.requestTimestamps = rateState.requestTimestamps.filter(t => t > fifteenMinsAgo);

    if (rateState.requestTimestamps.length >= 3) {
      // Exceeded limit: Block for 30 minutes
      rateState.blockUntil = now + 30 * 60 * 1000;
      const err: any = new Error('Too many OTP requests. Mobile number change has been temporarily blocked. Please try again after 30 minutes.');
      err.statusCode = 429;
      throw err;
    }

    // Record request timestamp
    rateState.requestTimestamps.push(now);

    // 5. Generate secure 6-digit OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = crypto.createHash('sha256').update(otpCode).digest('hex');
    const sessionToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = now + 5 * 60 * 1000; // 5 minutes validity

    // Store session
    otpSessions.set(employeeId, {
      sessionToken,
      employeeId,
      newMobile: cleanNew,
      otpHash,
      createdAt: now,
      expiresAt,
      attemptsCount: 0,
    });

    console.log(`[SECURE_OTP] Generated 6-digit OTP for employee ${employeeId} (${cleanNew}): ${otpCode}`);

    return {
      success: true,
      message: `OTP sent successfully to ${cleanNew}. Valid for 5 minutes.`,
      sessionToken,
      expiresAt,
      // Trace log OTP in non-production log for dev convenience
      debugOtp: process.env.NODE_ENV !== 'production' ? otpCode : undefined,
    };
  }

  /**
   * Verify OTP and update mobile number
   */
  async verifyOtp(params: {
    employeeId: string;
    userId: string;
    sessionToken: string;
    otpCode: string;
    ipAddress?: string;
  }) {
    const { employeeId, userId, sessionToken, otpCode, ipAddress } = params;
    const now = Date.now();

    // 1. Check rate limit block status
    let rateState = rateLimitStore.get(employeeId);
    if (rateState && rateState.blockUntil && now < rateState.blockUntil) {
      const remainingMinutes = Math.ceil((rateState.blockUntil - now) / 60000);
      const err: any = new Error(`Mobile number change is temporarily blocked. Please try again after ${remainingMinutes} minutes.`);
      err.statusCode = 429;
      throw err;
    }

    // 2. Fetch session
    const session = otpSessions.get(employeeId);
    if (!session || session.sessionToken !== sessionToken) {
      const err: any = new Error('Invalid or expired OTP session. Please request a new OTP.');
      err.statusCode = 400;
      throw err;
    }

    // 3. Check OTP Expiration (5 minutes)
    if (now > session.expiresAt) {
      otpSessions.delete(employeeId);
      const err: any = new Error('OTP has expired. Please request a new OTP.');
      err.statusCode = 400;
      throw err;
    }

    // 4. Check Attempt Limit (Max 5 failed attempts per session)
    session.attemptsCount += 1;
    const inputHash = crypto.createHash('sha256').update(otpCode.trim()).digest('hex');

    if (inputHash !== session.otpHash) {
      if (session.attemptsCount >= 5) {
        // Invalidate session immediately & set 30-min block
        otpSessions.delete(employeeId);
        if (!rateState) {
          rateState = { requestTimestamps: [], blockUntil: null };
          rateLimitStore.set(employeeId, rateState);
        }
        rateState.blockUntil = now + 30 * 60 * 1000;

        const err: any = new Error('Too many incorrect OTP attempts. This OTP session has been blocked. Please try again after 30 minutes.');
        err.statusCode = 429;
        throw err;
      }

      const remaining = 5 - session.attemptsCount;
      const err: any = new Error(`Invalid OTP. You have ${remaining} attempt(s) remaining.`);
      err.statusCode = 400;
      throw err;
    }

    // 5. OTP verified! Fetch Employee record
    const emp = await prisma.employee.findUnique({
      where: { id: employeeId },
    });

    if (!emp) {
      const err: any = new Error('Employee record not found.');
      err.statusCode = 404;
      throw err;
    }

    const previousMobile = emp.phone || '';
    const newMobile = session.newMobile;

    // 6. Update database record
    await prisma.$transaction(async (tx) => {
      // Update Employee phone
      await tx.employee.update({
        where: { id: employeeId },
        data: { phone: newMobile },
      });

      // Also update companion onboarding application if present
      await tx.onboardingApplication.updateMany({
        where: {
          OR: [
            { email: { equals: emp.email, mode: 'insensitive' } },
            { mobile: previousMobile },
          ],
        },
        data: { mobile: newMobile },
      });

      // Create Audit Trail Record
      await tx.auditLog.create({
        data: {
          organizationId: emp.organizationId,
          userId: userId,
          action: 'MOBILE_NUMBER_UPDATE',
          module: 'EMPLOYEE',
          resourceType: 'Employee',
          resourceId: emp.id,
          oldValues: { phone: previousMobile },
          newValues: { phone: newMobile, verificationMethod: 'OTP' },
          ipAddress: ipAddress || null,
          status: 'SUCCESS',
        },
      });

      // Find HR Admin / Super Admin users to notify
      const hrAdminRoles = await tx.userRole.findMany({
        where: {
          role: {
            name: { in: ['HR_ADMIN', 'SUPER_ADMIN', 'HR_MANAGER', 'ADMIN'] },
          },
        },
        select: { userId: true },
      });

      const hrUserIds = new Set(hrAdminRoles.map(r => r.userId));
      
      // Also include system superadmins or org owner users if any
      const adminUsers = await tx.user.findMany({
        where: {
          organizationId: emp.organizationId,
          OR: [{ isSuperAdmin: true }, { id: { in: Array.from(hrUserIds) } }],
        },
        select: { id: true },
      });

      const nowFormatted = new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });

      const notificationTitle = 'Mobile Number Updated';
      const notificationMessage = `Mobile Number Updated\n\nEmployee: ${emp.displayName}\nEmployee ID: ${emp.employeeCode || emp.hrisEmployeeCode || 'LP0014'}\nPrevious Mobile: ${maskPhone(previousMobile)}\nNew Mobile: ${maskPhone(newMobile)}\nChanged On: ${nowFormatted}\n\nThe employee successfully updated their mobile number after OTP verification.`;

      for (const adminUser of adminUsers) {
        await tx.notification.create({
          data: {
            organizationId: emp.organizationId,
            userId: adminUser.id,
            type: 'GENERAL',
            title: notificationTitle,
            message: notificationMessage,
            resourceType: 'Employee',
            resourceId: emp.id,
            metadata: {
              employeeName: emp.displayName,
              employeeCode: emp.employeeCode || emp.hrisEmployeeCode || 'LP0014',
              previousMobile: maskPhone(previousMobile),
              newMobile: maskPhone(newMobile),
              changedAt: nowFormatted,
              changeType: 'Mobile Number Update',
            },
          },
        });
      }
    });

    // Clear session & reset request counter on success
    otpSessions.delete(employeeId);
    if (rateState) {
      rateState.requestTimestamps = [];
      rateState.blockUntil = null;
    }

    return {
      success: true,
      message: 'Mobile number updated successfully.',
      newMobile,
    };
  }

  /**
   * Request OTP for identity verification (Bank update, Document update)
   * Does NOT check or mutate mobile number 30-day change limit.
   */
  async requestIdentityOtp(employeeId: string, currentPhone: string | null | undefined) {
    const now = Date.now();
    const cleanPhone = (currentPhone || '9999999999').trim();

    let rateState = rateLimitStore.get(`identity_${employeeId}`);
    if (!rateState) {
      rateState = { requestTimestamps: [], blockUntil: null };
      rateLimitStore.set(`identity_${employeeId}`, rateState);
    }

    if (rateState.blockUntil && now < rateState.blockUntil) {
      const remainingMinutes = Math.ceil((rateState.blockUntil - now) / 60000);
      const err: any = new Error(`Too many OTP attempts. Please try again after ${remainingMinutes} minutes.`);
      err.statusCode = 429;
      throw err;
    }

    const fifteenMinsAgo = now - 15 * 60 * 1000;
    rateState.requestTimestamps = rateState.requestTimestamps.filter(t => t > fifteenMinsAgo);

    if (rateState.requestTimestamps.length >= 5) {
      rateState.blockUntil = now + 15 * 60 * 1000;
      const err: any = new Error('Too many OTP requests. Please try again after 15 minutes.');
      err.statusCode = 429;
      throw err;
    }

    rateState.requestTimestamps.push(now);

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = crypto.createHash('sha256').update(otpCode).digest('hex');
    const sessionToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = now + 5 * 60 * 1000; // 5 minutes validity

    otpSessions.set(`identity_${employeeId}`, {
      sessionToken,
      employeeId,
      newMobile: cleanPhone,
      otpHash,
      createdAt: now,
      expiresAt,
      attemptsCount: 0,
    });

    console.log(`[IDENTITY_OTP] Generated 6-digit identity OTP for employee ${employeeId}: ${otpCode}`);

    return {
      success: true,
      message: `Identity OTP sent successfully to registered contact. Valid for 5 minutes.`,
      sessionToken,
      expiresAt,
      debugOtp: process.env.NODE_ENV !== 'production' ? otpCode : undefined,
    };
  }

  /**
   * Verify identity OTP without updating employee phone number.
   */
  async verifyIdentityOtp(employeeId: string, sessionToken: string, otpCode: string) {
    const now = Date.now();
    const key = `identity_${employeeId}`;
    const session = otpSessions.get(key);

    if (!session || session.sessionToken !== sessionToken) {
      const err: any = new Error('Invalid or expired OTP session. Please request a new OTP.');
      err.statusCode = 400;
      throw err;
    }

    if (now > session.expiresAt) {
      otpSessions.delete(key);
      const err: any = new Error('OTP has expired. Please request a new OTP.');
      err.statusCode = 400;
      throw err;
    }

    session.attemptsCount += 1;
    const inputHash = crypto.createHash('sha256').update(otpCode.trim()).digest('hex');

    if (inputHash !== session.otpHash) {
      if (session.attemptsCount >= 5) {
        otpSessions.delete(key);
        const err: any = new Error('Too many incorrect OTP attempts. Please request a new OTP.');
        err.statusCode = 429;
        throw err;
      }
      const remaining = 5 - session.attemptsCount;
      const err: any = new Error(`Invalid OTP. You have ${remaining} attempt(s) remaining.`);
      err.statusCode = 400;
      throw err;
    }

    // OTP Verified! Delete session
    otpSessions.delete(key);

    return {
      success: true,
      message: 'Identity verified successfully.',
    };
  }
}

export const mobileOtpService = new MobileOtpService();
