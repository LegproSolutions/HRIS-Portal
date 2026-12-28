import { Router } from 'express';
import { SalaryCalculatorController } from '../controllers/salaryCalculator.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();
const ctrl = new SalaryCalculatorController();

// All routes require authentication
router.use(authenticateJWT);

// Config – Super Admin only
router.get(
  '/config',
  authorizeRoles('SUPER_ADMIN'),
  ctrl.getConfig.bind(ctrl),
);
router.put(
  '/config',
  authorizeRoles('SUPER_ADMIN'),
  ctrl.updateConfig.bind(ctrl),
);

// Calculate – HR, Payroll, Super Admin
router.post(
  '/calculate',
  authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN'),
  ctrl.calculate.bind(ctrl),
);

// Drafts – HR, Payroll, Super Admin
router.post(
  '/drafts',
  authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN'),
  ctrl.saveDraft.bind(ctrl),
);
router.get(
  '/drafts',
  authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN'),
  ctrl.getDrafts.bind(ctrl),
);
router.get(
  '/drafts/:id',
  authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN'),
  ctrl.getDraft.bind(ctrl),
);

export default router;
