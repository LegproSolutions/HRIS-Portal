import { Router } from 'express';
import { OnboardingApplicationController } from '../controllers/onboardingApplication.controller';
import { upload } from '../middleware/upload';
import { authenticateJWT } from '../middleware/auth';

const router = Router();
const controller = new OnboardingApplicationController();

// Candidate Portal Endpoints
router.post('/onboarding', controller.createOnboarding);
router.put('/onboarding/:id', controller.updateOnboarding);
router.get('/onboarding/:id/status', controller.getOnboardingStatus);
router.get('/onboarding/:id', controller.getOnboarding);
router.post('/onboarding/:id/submit', controller.submitOnboarding);

// Verification Queue & HR Verification Workspace Endpoints
router.get('/verification/queue', authenticateJWT, controller.getVerificationQueue);
router.get('/verification/:id', authenticateJWT, controller.getOnboarding);
router.post('/verification/:id/approve-section', authenticateJWT, controller.approveSection);
router.post('/verification/:id/request-changes', authenticateJWT, controller.requestSectionChanges);
router.post('/verification/:id/reject-section', authenticateJWT, controller.rejectSection);
router.delete('/verification/:id/section/:sectionType/remarks', authenticateJWT, controller.deleteSectionRemarks);
router.post('/verification/:id/approve-application', authenticateJWT, controller.approveApplication);
router.post('/verification/:id/reject-application', authenticateJWT, controller.rejectApplication);
// HR Assistance Endpoints
router.post('/onboarding/:id/request-assistance', controller.requestHRAssistance); // Candidate-facing, no JWT needed (same as other candidate endpoints)
router.post('/verification/:id/hr-start-completion', authenticateJWT, controller.startHRCompletion);
router.post('/verification/:id/hr-submit-on-behalf', authenticateJWT, controller.hrSubmitOnBehalf);
router.get('/verification/assistance-stats', authenticateJWT, controller.getAssistanceStats);
router.get('/verification/stalled-candidates', authenticateJWT, controller.getStalledCandidates);

// Documents Endpoints
router.post('/documents/upload', upload.single('file'), controller.uploadDocument);
router.delete('/documents/:id', controller.deleteDocument);

export default router;
