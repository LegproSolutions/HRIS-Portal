import { Request, Response, NextFunction } from 'express';
import { DocumentOtpService } from '../services/documentOtp.service';
import { successResponse } from '../utils/response';

const service = new DocumentOtpService();

export class DocumentOtpController {
  async requestOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const employeeId = user?.id || 'emp-auth-user';
      const { phone, email, documentType } = req.body;

      const result = await service.requestOtp(
        employeeId,
        phone || user?.phone || '6756565656',
        email || user?.email || 'nikhilpandey7223@gmail.com',
        documentType
      );

      return successResponse(res, result, result.message);
    } catch (err) {
      next(err);
    }
  }

  async verifyOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const employeeId = user?.id || 'emp-auth-user';
      const { otpToken, enteredOtp } = req.body;

      if (!otpToken || !enteredOtp) {
        return res.status(400).json({
          success: false,
          message: 'OTP session token and 6-digit OTP code are required.',
        });
      }

      const result = await service.verifyOtp(employeeId, otpToken, enteredOtp);

      if (!result.verified) {
        return res.status(400).json({
          success: false,
          ...result,
        });
      }

      return successResponse(res, result, result.message);
    } catch (err) {
      next(err);
    }
  }

  async resendOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const employeeId = user?.id || 'emp-auth-user';
      const { oldOtpToken, phone, email } = req.body;

      const result = await service.resendOtp(
        employeeId,
        oldOtpToken,
        phone || user?.phone || '6756565656',
        email || user?.email || 'nikhilpandey7223@gmail.com'
      );

      if (!result.success) {
        return res.status(400).json({
          success: false,
          message: result.message,
        });
      }

      return successResponse(res, result, result.message);
    } catch (err) {
      next(err);
    }
  }

  async submitUpdateRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const user = (req as any).user;
      const employeeId = user?.id || 'emp-auth-user';
      const { documentType, reason, fileUrl, fileName, otpToken } = req.body;

      if (!otpToken) {
        return res.status(403).json({
          success: false,
          message: 'Security Error: Mandatory 6-digit OTP verification is required before submitting a document update request.',
        });
      }

      const result = await service.submitUpdateRequest(employeeId, {
        documentType,
        reason,
        fileUrl,
        fileName,
        otpToken,
      });

      return successResponse(res, result, result.message, 201);
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Failed to submit document update request.',
      });
    }
  }
}
