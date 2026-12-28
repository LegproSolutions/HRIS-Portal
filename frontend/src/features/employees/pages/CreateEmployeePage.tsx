import { useAuthStore } from '@/stores/authStore';
import EmployeeWizard from '../components/EmployeeWizard';

export default function CreateEmployeePage() {
  const { user } = useAuthStore();
  const isQuickMode = !!(user?.loginMode === 'client' || user?.assignedClientId);

  return (
    <div>
      {/* Header */}
      <div className="page-header mb-6">
        <h1 className="page-title">
          {isQuickMode ? 'Add New Employee' : 'Onboard New Associate'}
        </h1>
        <p className="page-subtitle">
          {isQuickMode
            ? 'Fill in basic details — employee will receive login credentials via email to complete their own onboarding'
            : '8-Step Structured Workforce Onboarding Program'}
        </p>
      </div>

      <EmployeeWizard isEditMode={false} />
    </div>
  );
}
