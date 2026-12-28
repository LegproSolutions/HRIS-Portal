import { Router } from 'express';
import { OrgController } from '../controllers/org.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();
const controller = new OrgController();

// Organizations
router.post('/organizations', authenticateJWT, authorizeRoles('SUPER_ADMIN'), controller.createOrg);
router.get('/organizations', authenticateJWT, controller.getAllOrgs);

// Departments
router.post('/departments', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.createDept);
router.get('/departments/:id', authenticateJWT, controller.getDept);
router.get('/departments', authenticateJWT, controller.getAllDepts);

// Designations
router.post('/designations', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.createDesignation);
router.get('/designations', authenticateJWT, controller.getAllDesignations);

export default router;
