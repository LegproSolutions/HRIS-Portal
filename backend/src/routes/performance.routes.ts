import { Router } from 'express';
import { PerformanceController } from '../controllers/performance.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();
const controller = new PerformanceController();

// Goals
router.post('/performance/goals', authenticateJWT, controller.createGoal);
router.get('/performance/goals', authenticateJWT, controller.getGoals);
router.put('/performance/goals/:id', authenticateJWT, controller.updateGoal);

// Reviews
router.post('/performance/reviews', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'MANAGER'), controller.createReview);
router.get('/performance/reviews', authenticateJWT, controller.getReviews);

// Mobility Jobs
router.post('/mobility/jobs', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.createJob);
router.get('/mobility/jobs', authenticateJWT, controller.getJobs);

// Promotions
router.post('/mobility/promotions', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.createPromotion);
router.get('/mobility/promotions', authenticateJWT, controller.getPromotions);
router.put('/mobility/promotions/:id/approve', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.approvePromotion);

// Transfers
router.post('/mobility/transfers', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.createTransfer);
router.get('/mobility/transfers', authenticateJWT, controller.getTransfers);
router.put('/mobility/transfers/:id/approve', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.approveTransfer);

export default router;
