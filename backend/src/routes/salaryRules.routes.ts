import { Router } from 'express';
import { authenticateJWT } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';

const router = Router();

// Only Super Admins can manage salary calculation rules
router.use(authenticateJWT);
router.use(authorizeRoles('SUPER_ADMIN'));

router.get('/', (req, res) => res.json({ success: true, data: [] }));
router.post('/', (req, res) => res.json({ success: true, data: {} }));

export default router;
