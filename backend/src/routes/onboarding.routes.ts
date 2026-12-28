import { Router } from 'express';
import { OnboardingController } from '../controllers/onboarding.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();
const controller = new OnboardingController();

// Candidates
router.post('/candidates', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.createCandidate);
router.get('/candidates', authenticateJWT, controller.getAllCandidates);
router.put('/candidates/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.updateCandidate);

// Checklist items
router.post('/checklists', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'MANAGER'), controller.createChecklistItem);
router.get('/checklists/employee/:employeeId', authenticateJWT, controller.getChecklist);
router.put('/checklists/:id', authenticateJWT, controller.updateChecklist);

export default router;
