// ============================================================
// HELPDESK ROUTES — Enterprise HRMS Ticket Management
// ============================================================

import { Router } from 'express';
import { HelpdeskController, uploadMiddleware } from '../controllers/helpdesk.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();
const controller = new HelpdeskController();

// All routes require authentication
router.use(authenticateJWT);

// ─── Categories ───────────────────────────────────────────────
router.get('/categories', controller.getCategories.bind(controller));

// ─── Stats / Reports ──────────────────────────────────────────
router.get('/stats', controller.getStats.bind(controller));
router.get('/reports', controller.getReports.bind(controller));

// ─── SLA Config ───────────────────────────────────────────────
router.get('/sla-config', controller.getSLAConfigs.bind(controller));
router.put('/sla-config', authorizeRoles('SUPER_ADMIN'), controller.upsertSLAConfig.bind(controller));

// ─── Tickets ──────────────────────────────────────────────────
router.post('/tickets', controller.createTicket.bind(controller));
router.get('/tickets', controller.getTickets.bind(controller));
router.get('/tickets/:id', controller.getTicket.bind(controller));

// ─── Ticket actions ───────────────────────────────────────────
router.post('/tickets/:id/comments', controller.addComment.bind(controller));
router.put('/tickets/:id/status', authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN', 'MANAGER', 'PLANT_MANAGER', 'SUPERVISOR', 'CLIENT_ADMIN'), controller.updateStatus.bind(controller));
router.put('/tickets/:id/assign', authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN', 'MANAGER', 'PLANT_MANAGER', 'SUPERVISOR', 'CLIENT_ADMIN'), controller.assignTicket.bind(controller));
router.put('/tickets/:id/priority', authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN', 'MANAGER'), controller.changePriority.bind(controller));
router.post('/tickets/:id/resolve', authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN', 'MANAGER'), controller.resolveTicket.bind(controller));
router.post('/tickets/:id/close', controller.closeTicket.bind(controller));
router.post('/tickets/:id/reopen', controller.reopenTicket.bind(controller));
router.post('/tickets/:id/escalate', authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN', 'MANAGER'), controller.escalateTicket.bind(controller));
router.post('/tickets/:id/feedback', controller.submitFeedback.bind(controller));
router.get('/tickets/:id/audit', controller.getAuditTrail.bind(controller));
router.post('/tickets/:id/attachments', uploadMiddleware.single('file'), controller.addAttachment.bind(controller));

// ─── Assets (legacy) ──────────────────────────────────────────
router.post('/assets', authorizeRoles('SUPER_ADMIN', 'IT_ADMIN', 'HR_ADMIN'), controller.createAsset.bind(controller));
router.get('/assets', controller.getAssets.bind(controller));
router.post('/assets/:id/assign', authorizeRoles('SUPER_ADMIN', 'IT_ADMIN', 'HR_ADMIN'), controller.assignAsset.bind(controller));
router.post('/assets/assignments/:id/return', authorizeRoles('SUPER_ADMIN', 'IT_ADMIN', 'HR_ADMIN'), controller.returnAsset.bind(controller));

export default router;
