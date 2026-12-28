import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { upload } from '../middleware/upload';

const router = Router();
const controller = new AnalyticsController();

// Stats
router.get('/analytics/dashboard', authenticateJWT, controller.getDashboardStats);
router.get('/analytics/headcount', authenticateJWT, controller.getHeadcountTrend);
router.get('/analytics/attrition', authenticateJWT, controller.getAttritionTrend);
router.get('/analytics/payroll-cost', authenticateJWT, controller.getPayrollCost);
router.get('/analytics/departments', authenticateJWT, controller.getDeptDistribution);

// Audit Logs
router.get('/audit-logs', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.getAuditLogs);

// File Upload
router.post('/upload', authenticateJWT, upload.single('file'), controller.uploadFile);

export default router;
