import { Router } from 'express';
import { EmployeeDashboardController } from '../controllers/employeeDashboard.controller';
import { authenticateJWT } from '../middleware/auth';

const router = Router();
const controller = new EmployeeDashboardController();

router.get('/', authenticateJWT, controller.getDashboard);

export default router;
