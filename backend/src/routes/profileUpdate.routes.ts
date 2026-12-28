import { Router } from 'express';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import {
  getFieldPermissions,
  directEdit,
  submitBankRequest,
  getMyRequests,
  cancelRequest,
  getAllRequests,
  getRequestById,
  approveRequest,
  rejectRequest,
  verifyBank,
  updateStatus,
  getBankHistory,
} from '../controllers/profileUpdate.controller';

const router = Router();

// ─── Public field permission config ─────────────────────────
router.get('/field-permissions', authenticateJWT, getFieldPermissions);

// ─── Bank History (Employee or HR) ───────────────────────────
router.get('/bank-history/:employeeId', authenticateJWT, getBankHistory);

// ─── Employee — Direct Edit ──────────────────────────────────
router.put('/direct-edit', authenticateJWT, directEdit);

// ─── Employee — Update Requests ──────────────────────────────
router.post('/update-requests/bank', authenticateJWT, submitBankRequest);
router.get('/update-requests/my', authenticateJWT, getMyRequests);
router.patch('/update-requests/:id/cancel', authenticateJWT, cancelRequest);

// ─── HR / Super Admin — Request Management ───────────────────
router.get(
  '/update-requests',
  authenticateJWT,
  authorizeRoles('HR_ADMIN', 'SUPER_ADMIN'),
  getAllRequests
);

router.get(
  '/update-requests/:id',
  authenticateJWT,
  authorizeRoles('HR_ADMIN', 'SUPER_ADMIN'),
  getRequestById
);

router.post(
  '/update-requests/:id/verify',
  authenticateJWT,
  authorizeRoles('HR_ADMIN', 'SUPER_ADMIN'),
  verifyBank
);

router.put(
  '/update-requests/:id/status',
  authenticateJWT,
  authorizeRoles('HR_ADMIN', 'SUPER_ADMIN'),
  updateStatus
);

router.post(
  '/update-requests/:id/approve',
  authenticateJWT,
  authorizeRoles('HR_ADMIN', 'SUPER_ADMIN'),
  approveRequest
);

router.post(
  '/update-requests/:id/reject',
  authenticateJWT,
  authorizeRoles('HR_ADMIN', 'SUPER_ADMIN'),
  rejectRequest
);

export default router;
