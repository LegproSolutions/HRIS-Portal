import { Router } from 'express';
import authRouter from './auth.routes';
import employeeRouter from './employee.routes';
import orgRouter from './org.routes';
import onboardingRouter from './onboarding.routes';
import onboardingApplicationRouter from './onboardingApplication.routes';
import attendanceRouter from './attendance.routes';
import performanceRoutes from './performance.routes';
import analyticsRoutes from './analytics.routes';
import helpdeskRoutes from './helpdesk.routes';
import clientRoutes from './client.routes';
import payrollRouter from './payroll.routes';
import analyticsRouter from './analytics.routes';
import addressRouter from './address.routes';
import superadminRouter from './superadmin.routes';
import salaryCalculatorRouter from './salaryCalculator.routes';
import offerLetterRouter from './offerLetter.routes';
import joiningLetterRouter from './joiningLetter.routes';
import documentOtpRouter from './documentOtp.routes';
import profileUpdateRouter from './profileUpdate.routes';
import employeeDashboardRouter from './employeeDashboard.routes';
import hrDashboardRouter from './hrDashboard.routes';

import searchRouter from './search.routes';

const router = Router();

router.use('/auth', authRouter);
router.use('/employees', employeeRouter);
router.use('/', orgRouter);
router.use('/', onboardingRouter);
router.use('/', onboardingApplicationRouter);
router.use('/', attendanceRouter);
router.use('/performance', performanceRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/helpdesk', helpdeskRoutes);
router.use('/clients', clientRoutes);
router.use('/', payrollRouter);
router.use('/', analyticsRouter);
router.use('/', addressRouter);
router.use('/super-admin', superadminRouter);
router.use('/salary-calculator', salaryCalculatorRouter);
router.use('/offer-letters', offerLetterRouter);
router.use('/joining-letters', joiningLetterRouter);
router.use('/documents', documentOtpRouter);
router.use('/profile', profileUpdateRouter);
router.use('/dashboard/employee', employeeDashboardRouter);
  router.use('/dashboard/hr', hrDashboardRouter);

router.use('/search', searchRouter);

export default router;
