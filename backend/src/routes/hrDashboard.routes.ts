import { Router } from 'express';
import { HRDashboardController } from '../controllers/hrDashboard.controller';
import { authenticateJWT } from '../middleware/auth';
import { requirePermission } from '../middleware/rbac';

const router = Router();
const controller = new HRDashboardController();

// Typically only HR/Admin can access this, using standard authenticateJWT for now
// Depending on exact permissions, might require `requirePermission('view_dashboard')`
router.use(authenticateJWT);

router.get('/', controller.getDashboard);

export default router;
