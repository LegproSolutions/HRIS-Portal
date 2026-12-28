import React, { Suspense } from 'react';
import { createBrowserRouter, RouterProvider, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import type { Role } from '@/types/common';

// ─── Auth ───────────────────────────────────────────────────
const LoginPage         = React.lazy(() => import('@/features/auth/pages/LoginPage'));
const ForgotPasswordPage= React.lazy(() => import('@/features/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = React.lazy(() => import('@/features/auth/pages/ResetPasswordPage'));
const ForceChangePasswordPage = React.lazy(() => import('@/features/auth/pages/ForceChangePasswordPage'));
const AccountSettingsPage = React.lazy(() => import('@/features/auth/pages/AccountSettingsPage'));

// ─── Dashboards ──────────────────────────────────────────────
const HRDashboardPage      = React.lazy(() => import('@/features/dashboard/pages/HRDashboardPage'));
const ManagerDashboardPage = React.lazy(() => import('@/features/dashboard/pages/ManagerDashboardPage'));
const EmployeeDashboardPage= React.lazy(() => import('@/features/dashboard/pages/EmployeeDashboardPage'));
const PlantManagerDashboardPage = React.lazy(() => import('@/features/dashboard/pages/PlantManagerDashboardPage'));
const SupervisorDashboardPage   = React.lazy(() => import('@/features/dashboard/pages/SupervisorDashboardPage'));


// ─── Client Master ────────────────────────────────────────────
const ClientListPage   = React.lazy(() => import('@/features/clients/pages/ClientListPage'));
const ClientDetailPage = React.lazy(() => import('@/features/clients/pages/ClientDetailPage'));
const CreateClientPage = React.lazy(() => import('@/features/clients/pages/CreateClientPage'));
const FormConfigurationPage = React.lazy(() => import('@/features/clients/pages/FormConfigurationPage'));

// ─── Employees ────────────────────────────────────────────────
const EmployeeListPage  = React.lazy(() => import('@/features/employees/pages/EmployeeListPage'));
const EmployeeDetailPage= React.lazy(() => import('@/features/employees/pages/EmployeeDetailPage'));
const CreateEmployeePage= React.lazy(() => import('@/features/employees/pages/CreateEmployeePage'));
const EditEmployeePage  = React.lazy(() => import('@/features/employees/pages/EditEmployeePage'));
const MyProfilePage     = React.lazy(() => import('@/features/employees/pages/MyProfilePage'));
const BankChangeRequestsPage = React.lazy(() => import('@/features/employees/pages/BankChangeRequestsPage'));

// ─── Onboarding ───────────────────────────────────────────────
const OnboardingWizardPage   = React.lazy(() => import('@/features/onboarding/pages/OnboardingWizardPage'));
const OrientationCalendarPage= React.lazy(() => import('@/features/onboarding/pages/OrientationCalendarPage'));
const ApprovalQueuePage      = React.lazy(() => import('@/features/onboarding/pages/ApprovalQueuePage'));

// ─── Preboarding ──────────────────────────────────────────────
const CandidateDashboardPage = React.lazy(() => import('@/features/preboarding/pages/CandidateDashboardPage'));
const OfferLetterPage        = React.lazy(() => import('@/features/preboarding/pages/OfferLetterPage'));
const ChecklistPage          = React.lazy(() => import('@/features/preboarding/pages/ChecklistPage'));

// ─── Attendance ───────────────────────────────────────────────
const AttendanceDashboardPage= React.lazy(() => import('@/features/attendance/pages/AttendanceDashboardPage'));
const TimesheetsPage         = React.lazy(() => import('@/features/attendance/pages/TimesheetsPage'));
const DocumentListPage       = React.lazy(() => import('@/features/documents/pages/DocumentListPage'));
const ReportsPage            = React.lazy(() => import('@/features/reports/pages/ReportsPage'));

// ─── Leave ────────────────────────────────────────────────────
const LeaveManagementPage    = React.lazy(() => import('@/features/leave/pages/LeaveManagementPage'));

// ─── Payroll ──────────────────────────────────────────────────
const SalaryComponentsPage   = React.lazy(() => import('@/features/payroll/pages/SalaryComponentsPage'));
const PayrollProcessingPage  = React.lazy(() => import('@/features/payroll/pages/PayrollProcessingPage'));
const AttendanceImportPage   = React.lazy(() => import('@/features/payroll/pages/AttendanceImportPage'));
const SalaryCalculatorPage   = React.lazy(() => import('@/features/salary-calculator/pages/SalaryCalculatorPage'));
const SalaryConfigPage       = React.lazy(() => import('@/features/salary-calculator/pages/SalaryConfigPage'));
const OfferLetterGeneratorPage = React.lazy(() => import('@/features/salary-calculator/pages/OfferLetterGeneratorPage'));

// ─── Letters ─────────────────────────────────────────────────
const OfferLetterHubPage    = React.lazy(() => import('@/features/letters/pages/OfferLetterHubPage'));
const BulkOfferLetterPage   = React.lazy(() => import('@/features/letters/pages/BulkOfferLetterPage'));
const JoiningLetterHubPage  = React.lazy(() => import('@/features/letters/pages/JoiningLetterHubPage'));
const MyJoiningLetterPage   = React.lazy(() => import('@/features/letters/pages/MyJoiningLetterPage'));
const OfferLetterPdfViewPage = React.lazy(() => import('@/features/letters/pages/OfferLetterPdfViewPage'));
const ResponseTrackingPage = React.lazy(() => import('@/features/letters/pages/ResponseTrackingPage'));
const ResponseSuccessPage  = React.lazy(() => import('@/features/letters/pages/ResponseSuccessPage'));
const CandidateResponsePortal = React.lazy(() => import('@/features/letters/pages/CandidateResponsePortal'));

// ─── Performance ──────────────────────────────────────────────
const GoalDashboardPage= React.lazy(() => import('@/features/performance/pages/GoalDashboardPage'));
const ReviewsPage      = React.lazy(() => import('@/features/performance/pages/ReviewsPage'));
const RatingsPage      = React.lazy(() => import('@/features/performance/pages/RatingsPage'));

// ─── Mobility ─────────────────────────────────────────────────
const PromotionsPage  = React.lazy(() => import('@/features/mobility/pages/PromotionsPage'));
const TransfersPage   = React.lazy(() => import('@/features/mobility/pages/TransfersPage'));
const InternalJobsPage= React.lazy(() => import('@/features/mobility/pages/InternalJobsPage'));

// ─── Helpdesk ─────────────────────────────────────────────────
const TicketDashboardPage= React.lazy(() => import('@/features/helpdesk/pages/TicketDashboardPage'));
const TicketDetailPage   = React.lazy(() => import('@/features/helpdesk/pages/TicketDetailPage'));

// ─── Assets ───────────────────────────────────────────────────
const AssetListPage      = React.lazy(() => import('@/features/assets/pages/AssetListPage'));
const AssetAssignmentPage= React.lazy(() => import('@/features/assets/pages/AssetAssignmentPage'));

// ─── Exit ─────────────────────────────────────────────────────
const ExitDashboardPage   = React.lazy(() => import('@/features/exit/pages/ExitDashboardPage'));
const ClearanceWorkflowPage= React.lazy(() => import('@/features/exit/pages/ClearanceWorkflowPage'));

// ─── Analytics ────────────────────────────────────────────────
const HeadcountTrendPage    = React.lazy(() => import('@/features/analytics/pages/HeadcountTrendPage'));
const AttritionTrendPage    = React.lazy(() => import('@/features/analytics/pages/AttritionTrendPage'));
const PayrollCostTrendPage  = React.lazy(() => import('@/features/analytics/pages/PayrollCostTrendPage'));
const AttendanceAnalyticsPage= React.lazy(() => import('@/features/analytics/pages/AttendanceAnalyticsPage'));

// ─── Super Admin ──────────────────────────────────────────────
const UserManagementPage     = React.lazy(() => import('@/features/superadmin/pages/UserManagementPage'));
const EmployeeDatabasePage   = React.lazy(() => import('@/features/superadmin/pages/EmployeeDatabasePage'));
const SettingsPage           = React.lazy(() => import('@/features/superadmin/pages/SettingsPage'));

// ─── Page Loader ──────────────────────────────────────────────
function PageLoader() {
  return (
    <div className="flex-1 p-6 space-y-4">
      <div className="skeleton h-8 w-48" />
      <div className="skeleton h-4 w-80" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {[1,2,3,4].map((i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
      </div>
      <div className="skeleton h-80 rounded-2xl mt-4" />
    </div>
  );
}

// ─── Route Guards ─────────────────────────────────────────────
function ProtectedRoute() {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.mustChangePassword) {
    return (
      <Suspense fallback={<div className="h-screen flex items-center justify-center text-gray-400 bg-slate-950">Loading...</div>}>
        <ForceChangePasswordPage />
      </Suspense>
    );
  }
  if (user?.role === 'employee' && !user?.isOnboardingCompleted) {
    if (location.pathname !== '/onboarding') {
      return <Navigate to="/onboarding" replace />;
    }
  }
  return (
    <DashboardLayout>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </DashboardLayout>
  );
}

function DashboardRedirect() {
  const { user } = useAuthStore();
  const role = user?.role as Role | undefined;
  if (!role) return <Navigate to="/dashboard/hr" replace />;
  if (role === 'employee' && !user?.isOnboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }
  if (role === 'superadmin' || role === 'hr' || role === 'payroll') return <Navigate to="/dashboard/hr" replace />;
  if (role === 'plant_manager' || role === 'client_admin') return <Navigate to="/dashboard/plant-manager" replace />;
  if (role === 'supervisor') return <Navigate to="/dashboard/supervisor" replace />;
  if (role === 'manager' || role === 'teamlead') return <Navigate to="/dashboard/manager" replace />;
  if (role === 'employee') return <Navigate to="/dashboard/employee" replace />;
  return <Navigate to="/dashboard/plant-manager" replace />; // Default fallback for unknown admin roles
}

function AuthRoute() {
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return (
    <AuthLayout>
      <Suspense fallback={<div className="h-64 flex items-center justify-center text-gray-400">Loading...</div>}>
        <Outlet />
      </Suspense>
    </AuthLayout>
  );
}

// ─── Router ───────────────────────────────────────────────────
const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  {
    element: <AuthRoute />,
    children: [
      { path: '/login',            element: <LoginPage /> },
      { path: '/forgot-password',  element: <ForgotPasswordPage /> },
      { path: '/reset-password',   element: <ResetPasswordPage /> },
    ],
  },
  {
    path: '/preboarding/offer/:id',
    element: (
      <Suspense fallback={<div className="h-screen flex items-center justify-center text-gray-400 bg-slate-950">Loading...</div>}>
        <OfferLetterPage />
      </Suspense>
    )
  },
  {
    path: '/offer-letters/:id/pdf',
    element: (
      <Suspense fallback={<div className="h-screen flex items-center justify-center text-gray-400 bg-slate-950">Loading...</div>}>
        <OfferLetterPdfViewPage />
      </Suspense>
    )
  },
  {
    path: '/offer-letters/response-success',
    element: (
      <Suspense fallback={<div className="h-screen flex items-center justify-center text-gray-400 bg-slate-950">Loading...</div>}>
        <ResponseSuccessPage />
      </Suspense>
    )
  },
  {
    path: '/offer-letters/:id/respond',
    element: (
      <Suspense fallback={<div className="h-screen flex items-center justify-center text-gray-400 bg-slate-950">Loading...</div>}>
        <CandidateResponsePortal />
      </Suspense>
    )
  },
  {
    element: <ProtectedRoute />,
    children: [
      // Dashboard
      { path: '/dashboard',          element: <DashboardRedirect /> },
      { path: '/dashboard/hr',       element: <HRDashboardPage /> },
      { path: '/dashboard/manager',  element: <ManagerDashboardPage /> },
      { path: '/dashboard/employee', element: <EmployeeDashboardPage /> },
      { path: '/dashboard/plant-manager', element: <PlantManagerDashboardPage /> },
      { path: '/dashboard/supervisor',    element: <SupervisorDashboardPage /> },

      // Client Master
      { path: '/clients',            element: <ClientListPage /> },
      { path: '/clients/new',        element: <CreateClientPage /> },
      { path: '/clients/:id',        element: <ClientDetailPage /> },
      { path: '/clients/:id/edit',   element: <CreateClientPage /> },  // reuse with isEdit mode
      { path: '/clients/:id/form-builder', element: <FormConfigurationPage /> },

      // Employees
      { path: '/profile',            element: <MyProfilePage /> },
      { path: '/account-settings',   element: <AccountSettingsPage /> },
      { path: '/employees',          element: <EmployeeListPage /> },
      { path: '/employees/new',      element: <CreateEmployeePage /> },
      { path: '/employees/:id',      element: <EmployeeDetailPage /> },
      { path: '/employees/:id/edit', element: <EditEmployeePage /> },
      { path: '/employees/bank-requests', element: <BankChangeRequestsPage /> },
      { path: '/bank-requests',      element: <BankChangeRequestsPage /> },
      { path: '/profile-requests',   element: <BankChangeRequestsPage /> },
      { path: '/profile-changes',    element: <BankChangeRequestsPage /> },
      { path: '/hr/bank-changes',   element: <BankChangeRequestsPage /> },

      // Onboarding
      { path: '/onboarding',         element: <OnboardingWizardPage /> },
      { path: '/onboarding/calendar',element: <OrientationCalendarPage /> },
      { path: '/onboarding/approvals',element: <ApprovalQueuePage /> },

      // Preboarding
      { path: '/preboarding',             element: <CandidateDashboardPage /> },
      { path: '/preboarding/checklist/:id',element: <ChecklistPage /> },

      // Attendance
      { path: '/attendance',         element: <AttendanceDashboardPage /> },
      { path: '/attendance/timesheets',element: <TimesheetsPage /> },

      // Leave
      { path: '/leave',              element: <LeaveManagementPage /> },

      // Documents
      { path: '/documents',          element: <DocumentListPage /> },

      // Reports
      { path: '/reports',            element: <ReportsPage /> },

      // Payroll
      { path: '/payroll',                     element: <SalaryComponentsPage /> },
      { path: '/payroll/processing',          element: <PayrollProcessingPage /> },
      { path: '/payroll/attendance-import',   element: <AttendanceImportPage /> },
      { path: '/payroll/salary-calculator',   element: <SalaryCalculatorPage /> },
      { path: '/payroll/salary-config',       element: <SalaryConfigPage /> },
      { path: '/payroll/offer-letter-generator', element: <OfferLetterGeneratorPage /> },

      // Letters
      { path: '/letters/offer-letters',        element: <OfferLetterHubPage /> },
      { path: '/letters/offer-letters/bulk',   element: <BulkOfferLetterPage /> },
      { path: '/letters/offer-letters/responses', element: <ResponseTrackingPage /> },
      { path: '/letters/joining-letters',      element: <JoiningLetterHubPage /> },
      { path: '/letters/joining-letters/me',   element: <MyJoiningLetterPage /> },

      // Super Admin
      { path: '/super-admin/users',    element: <UserManagementPage /> },
      { path: '/super-admin/database', element: <EmployeeDatabasePage /> },
      { path: '/super-admin/settings', element: <SettingsPage /> },

      // Performance
      { path: '/performance',        element: <GoalDashboardPage /> },
      { path: '/performance/reviews',element: <ReviewsPage /> },
      { path: '/performance/ratings',element: <RatingsPage /> },

      // Mobility
      { path: '/mobility',           element: <PromotionsPage /> },
      { path: '/mobility/transfers', element: <TransfersPage /> },
      { path: '/mobility/jobs',      element: <InternalJobsPage /> },

      // Helpdesk
      { path: '/helpdesk',           element: <TicketDashboardPage /> },
      { path: '/helpdesk/:id',       element: <TicketDetailPage /> },

      // Assets
      { path: '/assets',             element: <AssetListPage /> },
      { path: '/assets/assign',      element: <AssetAssignmentPage /> },

      // Exit
      { path: '/exit',               element: <ExitDashboardPage /> },
      { path: '/exit/clearance/:id', element: <ClearanceWorkflowPage /> },

      // Analytics
      { path: '/analytics',          element: <HeadcountTrendPage /> },
      { path: '/analytics/attrition',element: <AttritionTrendPage /> },
      { path: '/analytics/payroll',  element: <PayrollCostTrendPage /> },
      { path: '/analytics/attendance',element: <AttendanceAnalyticsPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
