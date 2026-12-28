import { Router } from 'express';
import { JoiningLetterController } from '../controllers/joiningLetter.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();
const ctrl = new JoiningLetterController();

router.get('/',          authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL'), ctrl.list.bind(ctrl));
router.get('/stats',     authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL'), ctrl.stats.bind(ctrl));
router.get('/me',        authenticateJWT, ctrl.getMine.bind(ctrl));
router.get('/:id',       authenticateJWT, ctrl.getOne.bind(ctrl));
router.put('/:id/send',  authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), ctrl.send.bind(ctrl));

export default router;
