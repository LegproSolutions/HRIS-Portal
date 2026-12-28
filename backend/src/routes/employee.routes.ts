import { Router } from 'express';
import { EmployeeController } from '../controllers/employee.controller';
import { validateRequest } from '../middleware/validate';
import { createEmployeeSchema, updateEmployeeSchema } from '../validators/employee.validator';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();
const controller = new EmployeeController();

/**
 * @swagger
 * /employees:
 *   get:
 *     summary: Retrieve list of employees with pagination, search and filters
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of employees
 */
import { mobileOtpController } from '../controllers/mobileOtp.controller';
import { addressWorkflowController } from '../controllers/addressWorkflow.controller';

router.get('/', authenticateJWT, controller.getAll);
router.get('/me', authenticateJWT, controller.getMe);
router.get('/me/personal', authenticateJWT, controller.getMyPersonal);
router.get('/my-profile', authenticateJWT, controller.getDynamicProfile);
router.put('/me/personal', authenticateJWT, controller.updateMyPersonal);
router.post('/me/update-request', authenticateJWT, controller.requestUpdate);

// Mobile OTP Verification Workflow Routes
router.get('/me/mobile/status', authenticateJWT, mobileOtpController.getStatus);
router.post('/me/mobile/request-otp', authenticateJWT, mobileOtpController.requestOtp);
router.post('/me/mobile/verify-otp', authenticateJWT, mobileOtpController.verifyOtp);
router.post('/me/mobile/request-identity-otp', authenticateJWT, mobileOtpController.requestIdentityOtp);
router.post('/me/mobile/verify-identity-otp', authenticateJWT, mobileOtpController.verifyIdentityOtp);

// Address Workflow & Frequency Control Routes
router.get('/me/address/status', authenticateJWT, addressWorkflowController.getStatus);
router.post('/me/address/update-request', authenticateJWT, addressWorkflowController.submitUpdateRequest);

/**
 * @swagger
 * /employees/{id}:
 *   get:
 *     summary: Get employee by ID
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Employee details
 */
router.get('/:id', authenticateJWT, controller.getOne);

/**
 * @swagger
 * /employees:
 *   post:
 *     summary: Create new employee
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Employee created
 */
router.post('/', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'MANAGER', 'PLANT_MANAGER', 'SUPERVISOR', 'CLIENT_ADMIN'), validateRequest(createEmployeeSchema), controller.create);

/**
 * @swagger
 * /employees/{id}:
 *   put:
 *     summary: Update employee profile
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Employee updated
 */
router.put('/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN', 'MANAGER'), validateRequest(updateEmployeeSchema), controller.update);

/**
 * @swagger
 * /employees/{id}:
 *   delete:
 *     summary: Soft delete employee
 *     tags: [Employees]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Employee deleted
 */
router.delete('/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.delete);

export default router;
