import { Router } from 'express';
import { OfferLetterController } from '../controllers/offerLetter.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();
const ctrl = new OfferLetterController();

router.get('/',          authenticateJWT, ctrl.list.bind(ctrl));
router.get('/stats',     authenticateJWT, ctrl.stats.bind(ctrl));
router.get('/:id',       authenticateJWT, ctrl.getOne.bind(ctrl));
router.post('/:id/view', ctrl.view.bind(ctrl));
router.post('/:id/respond', ctrl.respond.bind(ctrl));
router.get('/:id/pdf',   ctrl.downloadPdf.bind(ctrl));
router.post('/:id/add-employee', authenticateJWT, ctrl.addEmployee.bind(ctrl));
router.post('/',         authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), ctrl.create.bind(ctrl));
router.post('/bulk',     authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), ctrl.createBulk.bind(ctrl));
router.put('/:id/send',  authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), ctrl.send.bind(ctrl));
router.delete('/:id',    authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), ctrl.revoke.bind(ctrl));

export default router;
