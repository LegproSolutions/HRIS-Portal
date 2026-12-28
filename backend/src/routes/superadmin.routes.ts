import { Router } from 'express';
import { SuperAdminController } from '../controllers/superadmin.controller';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();
const controller = new SuperAdminController();

// All routes require authentication
router.use(authenticateJWT);

// User & Credential Management
router.get('/users', (req, res, next) => controller.listUsers(req, res, next));
router.get('/roles', (req, res, next) => controller.listRoles(req, res, next));
router.post('/users', (req, res, next) => controller.createUser(req, res, next));
router.put('/users/:id/status', (req, res, next) => controller.updateUserStatus(req, res, next));
router.post('/users/:id/reset-password', (req, res, next) => controller.resetUserPassword(req, res, next));
router.post('/users/:id/force-password', (req, res, next) => controller.forcePasswordChange(req, res, next));
router.put('/users/:id/roles', (req, res, next) => controller.assignRoles(req, res, next));
router.delete('/users/:id', authorizeRoles('SUPER_ADMIN'), (req, res, next) => controller.deleteUser(req, res, next));

// Employee Database & Lifecycle
router.get('/employees', (req, res, next) => controller.listEmployees(req, res, next));
router.post('/employees/:id/archive', (req, res, next) => controller.archiveEmployee(req, res, next));
router.get('/settings/retention', (req, res, next) => controller.getRetentionSettings(req, res, next));
router.put('/settings/retention', (req, res, next) => controller.updateRetentionSettings(req, res, next));
router.get('/employees/retention-eligible', (req, res, next) => controller.getRetentionEligibleEmployees(req, res, next));
router.get('/employees/:id/backup', (req, res, next) => controller.backupEmployee(req, res, next));
router.delete('/employees/:id', (req, res, next) => controller.permanentlyDeleteEmployee(req, res, next));
router.get('/deleted-audit-logs', (req, res, next) => controller.listDeletedAuditLogs(req, res, next));

export default router;
