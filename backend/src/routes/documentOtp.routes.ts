import { Router } from 'express';
import { DocumentOtpController } from '../controllers/documentOtp.controller';
import { authenticateJWT } from '../middleware/auth';

const router = Router();
const controller = new DocumentOtpController();

router.use(authenticateJWT);

router.post('/request-otp', controller.requestOtp);
router.post('/verify-otp', controller.verifyOtp);
router.post('/resend-otp', controller.resendOtp);
router.post('/submit-update-request', controller.submitUpdateRequest);

export default router;
