import { Router } from 'express';
import { PayrollController } from '../controllers/payroll.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();
const controller = new PayrollController();

// Components
router.post('/payroll/components', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'PAYROLL_ADMIN', 'HR_ADMIN'), controller.createComponent);
router.get('/payroll/components', authenticateJWT, controller.getComponents);
router.put('/payroll/components/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'PAYROLL_ADMIN', 'HR_ADMIN'), controller.updateComponent);

// Processing
router.post('/payroll/process', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'PAYROLL_ADMIN'), controller.process);
router.get('/payroll/records', authenticateJWT, controller.getRecords);
router.put('/payroll/records/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'PAYROLL_ADMIN'), controller.updateStatus);

// Exit Management
router.post('/exits/initiate', authenticateJWT, controller.initiateExit);
router.get('/exits', authenticateJWT, controller.getExits);
router.put('/exits/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.updateExit);

export default router;
