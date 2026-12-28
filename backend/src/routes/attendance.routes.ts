import { Router } from 'express';
import { AttendanceController } from '../controllers/attendance.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import multer from 'multer';

const router = Router();
const controller = new AttendanceController();
const upload = multer({ storage: multer.memoryStorage() });

// Attendance
router.post('/attendance/check-in', authenticateJWT, controller.checkIn);
router.post('/attendance/check-out', authenticateJWT, controller.checkOut);
router.get('/attendance/records', authenticateJWT, controller.getRecords);
router.post('/attendance/import', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN'), upload.single('file'), controller.importAttendance);
router.get('/attendance/upload-history', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN'), controller.getUploadHistory);
router.get('/attendance/upload-stats', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN'), controller.getUploadStats);

// Correction Requests & Lock
router.post('/attendance/corrections', authenticateJWT, controller.submitCorrectionRequest);
router.get('/attendance/corrections', authenticateJWT, controller.getCorrectionRequests);
router.put('/attendance/corrections/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.updateCorrectionStatus);
router.post('/attendance/lock', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'PAYROLL_ADMIN'), controller.lockAttendance);
router.get('/attendance/lock-status', authenticateJWT, controller.getLockStatus);

// Leaves
router.post('/attendance/leaves/apply', authenticateJWT, controller.applyLeave);
router.get('/attendance/leaves/requests', authenticateJWT, controller.getLeaveRequests);
router.put('/attendance/leaves/requests/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'MANAGER'), controller.updateLeaveStatus);
router.get('/attendance/leaves/balances/:employeeId?', authenticateJWT, controller.getLeaveBalances);

export default router;
