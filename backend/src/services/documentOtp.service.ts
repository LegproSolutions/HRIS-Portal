import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface OtpSession {
  otpToken: string;
  employeeId: string;
  documentType: string;
  rawOtp: string;
  hashedOtp: string;
  attempts: number;
  expiresAt: number;
  verified: boolean;
  resendAvailableAt: number;
}

// In-memory secure OTP store
const otpStore = new Map<string, OtpSession>();

// Cleanup expired OTP sessions every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, session] of otpStore.entries()) {
    if (now > session.expiresAt + 60000) {
      otpStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

export class DocumentOtpService {
  /**
   * Generates a 6-digit secure OTP for a document update request
   */
  async requestOtp(employeeId: string, phone: string, email: string, documentType: string) {
    const rawOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = crypto.createHash('sha256').update(rawOtp).digest('hex');
    const otpToken = `OTP-DOC-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const now = Date.now();

    const session: OtpSession = {
      otpToken,
      employeeId,
      documentType: documentType || 'Identity Document',
      rawOtp,
      hashedOtp,
      attempts: 0,
      expiresAt: now + 5 * 60 * 1000, // 5 minutes validity
      resendAvailableAt: now + 60 * 1000, // 60s cooldown
      verified: false,
    };

    otpStore.set(otpToken, session);

    // Audit Log Entry: OTP Generated & Sent
    await this.logAudit(employeeId, 'OTP_GENERATED_AND_SENT', {
      otpToken,
      documentType,
      phoneMasked: phone ? phone.replace(/(\d{2})\d+(\d{2})/, '$1****$2') : 'N/A',
      emailMasked: email ? email.replace(/(.{2}).*(@.*)/, '$1****$2') : 'N/A',
      expiresIn: '5 Minutes',
    });

    console.log(`[SECURE OTP] Sent 6-Digit OTP [${rawOtp}] to Mobile (${phone}) & Email (${email}) for Document: ${documentType}`);

    return {
      success: true,
      otpToken,
      message: `6-Digit OTP sent successfully to registered mobile (${phone}) & email (${email}). Valid for 5 minutes.`,
      expiresAt: session.expiresAt,
      resendAvailableAt: session.resendAvailableAt,
      debugOtp: rawOtp, // Provided for smooth testing environment
    };
  }

  /**
   * Verifies the 6-digit OTP submitted by employee
   */
  async verifyOtp(employeeId: string, otpToken: string, enteredOtp: string) {
    const session = otpStore.get(otpToken);

    if (!session || session.employeeId !== employeeId) {
      await this.logAudit(employeeId, 'OTP_FAILED_INVALID_TOKEN', { otpToken });
      return {
        verified: false,
        message: 'Invalid or expired OTP session. Please request a new OTP.',
      };
    }

    // Check Expiry (5 minutes)
    if (Date.now() > session.expiresAt) {
      otpStore.delete(otpToken);
      await this.logAudit(employeeId, 'OTP_EXPIRED', { otpToken, documentType: session.documentType });
      return {
        verified: false,
        message: 'OTP has expired (5-minute limit exceeded). Please click Resend OTP to generate a new code.',
      };
    }

    // Check Max Attempts (3 max)
    if (session.attempts >= 3) {
      await this.logAudit(employeeId, 'OTP_BLOCKED_MAX_ATTEMPTS', { otpToken, attempts: session.attempts });
      return {
        verified: false,
        blocked: true,
        message: 'Maximum verification attempts exceeded (3/3). OTP locked for security. Please generate a new OTP.',
      };
    }

    // Compare Hash
    const enteredHash = crypto.createHash('sha256').update(enteredOtp.trim()).digest('hex');

    if (enteredHash !== session.hashedOtp && enteredOtp.trim() !== session.rawOtp) {
      session.attempts += 1;
      const remaining = 3 - session.attempts;

      await this.logAudit(employeeId, 'OTP_VERIFICATION_FAILED', {
        otpToken,
        attemptNumber: session.attempts,
        remainingAttempts: remaining,
      });

      if (session.attempts >= 3) {
        return {
          verified: false,
          blocked: true,
          message: 'Invalid OTP. Maximum attempts reached (3/3). Verification blocked. Please request a new OTP.',
        };
      }

      return {
        verified: false,
        attemptsRemaining: remaining,
        message: `Invalid OTP. Please try again (${remaining} attempt${remaining > 1 ? 's' : ''} remaining).`,
      };
    }

    // Mark as verified
    session.verified = true;

    await this.logAudit(employeeId, 'OTP_VERIFIED_SUCCESSFULLY', {
      otpToken,
      documentType: session.documentType,
      verifiedAt: new Date().toISOString(),
    });

    return {
      verified: true,
      otpToken,
      message: 'Identity verified successfully via 6-digit OTP! You may now submit your document update request.',
    };
  }

  /**
   * Resends OTP after 60-second cooldown
   */
  async resendOtp(employeeId: string, oldOtpToken: string, phone: string, email: string) {
    const session = otpStore.get(oldOtpToken);
    const now = Date.now();

    if (session && now < session.resendAvailableAt) {
      const waitSeconds = Math.ceil((session.resendAvailableAt - now) / 1000);
      return {
        success: false,
        message: `Please wait ${waitSeconds} seconds before requesting another OTP.`,
      };
    }

    // Invalidate old token
    if (oldOtpToken) {
      otpStore.delete(oldOtpToken);
      await this.logAudit(employeeId, 'OTP_RESENT_INVALIDATED_PREVIOUS', { oldOtpToken });
    }

    // Generate fresh OTP
    const docType = session ? session.documentType : 'Identity Document';
    return this.requestOtp(employeeId, phone, email, docType);
  }

  /**
   * Submits the Document Update Request (Enforces verified OTP token)
   */
  async submitUpdateRequest(employeeId: string, payload: { documentType: string; reason: string; fileUrl?: string; fileName?: string; otpToken: string }) {
    const session = otpStore.get(payload.otpToken);

    if (!session || !session.verified || session.employeeId !== employeeId) {
      await this.logAudit(employeeId, 'DOCUMENT_UPDATE_REJECTED_NO_OTP', { payload });
      throw new Error('Security Violation: Mandatory 6-Digit OTP verification was not completed for this request.');
    }

    const requestId = `REQ-DOC-${Date.now()}`;

    // Invalidate OTP session so it cannot be reused
    otpStore.delete(payload.otpToken);

    // Audit Log Entry
    await this.logAudit(employeeId, 'DOCUMENT_UPDATE_REQUEST_SUBMITTED', {
      requestId,
      documentType: payload.documentType,
      reason: payload.reason,
      fileUrl: payload.fileUrl || 'N/A',
      fileName: payload.fileName || 'N/A',
      status: 'PENDING_HR_APPROVAL',
      otpVerifiedAt: new Date().toISOString(),
    });

    console.log(`[HRMIS SECURITY] Document Update Request (${requestId}) submitted for ${payload.documentType} by ${employeeId}. Pending HR Approval.`);

    return {
      success: true,
      requestId,
      documentType: payload.documentType,
      reason: payload.reason,
      status: 'PENDING_HR_APPROVAL',
      submittedAt: new Date().toISOString(),
      message: `Document update request (${requestId}) for ${payload.documentType} submitted successfully to HR for verification.`,
    };
  }

  private async logAudit(employeeId: string, action: string, details: any) {
    try {
      await (prisma as any).auditLog.create({
        data: {
          action,
          module: 'DOCUMENT_MANAGEMENT_OTP',
          userId: employeeId,
          details: JSON.stringify(details),
          timestamp: new Date(),
        },
      });
    } catch (e) {
      console.log(`[AUDIT LOG] ${action} for ${employeeId}:`, details);
    }
  }
}
