import { Router } from 'express';
import { ClientController } from '../controllers/client.controller';
import { validateRequest } from '../middleware/validate';
import { saveFormConfigSchema } from '../validators/client.validator';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { upload } from '../middleware/upload';

const router = Router();
const controller = new ClientController();

/**
 * @swagger
 * /clients/{clientId}/form-config:
 *   get:
 *     summary: Get client form configuration
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 */
router.get('/:clientId/form-config', authenticateJWT, controller.getFormConfig);

/**
 * @swagger
 * /clients/{clientId}/form-config:
 *   post:
 *     summary: Create or update client form configuration
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 */
router.post(
  '/:clientId/form-config',
  authenticateJWT,
  authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'),
  validateRequest(saveFormConfigSchema),
  controller.updateFormConfig
);

/**
 * @swagger
 * /clients/{clientId}/form-config:
 *   put:
 *     summary: Update client form configuration
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 */
router.put(
  '/:clientId/form-config',
  authenticateJWT,
  authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'),
  validateRequest(saveFormConfigSchema),
  controller.updateFormConfig
);

/**
 * @swagger
 * /clients/{clientId}/generated-form:
 *   get:
 *     summary: Get generated form schema for a client
 *     tags: [Clients]
 *     security:
 *       - bearerAuth: []
 */
router.get('/:clientId/generated-form', authenticateJWT, controller.getGeneratedForm);

// Portal Users Routes
router.get('/:clientId/portal-users', authenticateJWT, controller.listPortalUsers);
router.post('/:clientId/portal-users', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.createPortalUser);
router.put('/portal-users/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.updatePortalUser);
router.delete('/portal-users/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.deletePortalUser);

router.post(
  '/upload-agreement',
  authenticateJWT,
  authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'),
  upload.single('agreement'),
  controller.uploadAgreement
);

router.get(
  '/agreement/:filename',
  authenticateJWT,
  authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'),
  controller.getAgreement
);

router.get('/', authenticateJWT, controller.list);
router.post('/', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.create);
router.get('/:id', authenticateJWT, controller.get);
router.put('/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.update);
router.delete('/:id', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.delete);


// Client Documents Routes
router.get('/:clientId/documents', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.listDocuments);
router.post(
  '/:clientId/documents',
  authenticateJWT,
  authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'),
  upload.single('file'),
  controller.uploadDocument
);
router.put('/:clientId/documents/:documentId', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.updateDocument);
router.delete('/:clientId/documents/:documentId', authenticateJWT, authorizeRoles('SUPER_ADMIN', 'HR_ADMIN'), controller.deleteDocument);


export default router;

router.get('/:clientId/workflows', authenticateJWT, controller.getWorkflows);
