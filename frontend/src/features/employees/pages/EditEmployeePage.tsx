import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Loader2, ArrowLeft } from 'lucide-react';
import { employeeService } from '@/services/employeeService';
import EmployeeWizard from '../components/EmployeeWizard';
import { useUIStore } from '@/stores/uiStore';

function toEmploymentTypeFormValue(value?: string | null) {
  return (value || 'FULL_TIME').trim().replace(/[\s_]+/g, '-').toLowerCase();
}

export default function EditEmployeePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToast } = useUIStore();
  const [loading, setLoading] = useState(true);
  const [employeeData, setEmployeeData] = useState<any>(null);

  useEffect(() => {
    async function fetchEmployee() {
      if (!id) return;
      try {
        setLoading(true);
        const emp = await employeeService.get(id);
        
        // Map data from customFields and nested structures to flat fields expected by the wizard form
        const mapped: Record<string, unknown> = {
          ...emp,
          // Wizard field mapping
          scheme: emp.scheme || emp.customFields?.scheme || '',
          employmentType: toEmploymentTypeFormValue(emp.employmentType),
          employee_code: emp.employeeCode || emp.employeeId || '',
          personal_email: emp.email || '',
          mobile: emp.phone || '',
          name: emp.fullName || '',
          gender: emp.gender || '',
          dob: emp.dob || '',
          
          // Custom fields
          // Custom fields
          fatherName: emp.customFields?.fatherName || emp.fatherName || '',
          motherName: emp.customFields?.motherName || emp.motherName || '',
          spouseName: emp.customFields?.spouseName || emp.spouseName || '',
          maritalStatus: emp.customFields?.maritalStatus || emp.profile?.maritalStatus || emp.maritalStatus || '',
          bloodGroup: emp.customFields?.bloodGroup || emp.profile?.bloodGroup || emp.bloodGroup || '',
          panNumber: emp.customFields?.panNumber || emp.profile?.panNumber || emp.panNumber || '',
          aadhaarNumber: emp.customFields?.aadhaarNumber || emp.profile?.aadharNumber || emp.aadhaarNumber || '',
          uanNumber: emp.customFields?.uanNumber || emp.profile?.uanNumber || emp.uanNumber || '',
          
          // Education
          educationQualification: emp.customFields?.education?.qualification || emp.educationQualification || '',
          educationBoard: emp.customFields?.education?.board || emp.educationBoard || '',
          educationPassingYear: emp.customFields?.education?.passingYear || emp.educationPassingYear || '',
          educationPercentage: emp.customFields?.education?.percentage || emp.educationPercentage || '',

          // Address
          currentAddress: emp.customFields?.address?.current || emp.currentAddress || '',
          currentAddressLine1: emp.customFields?.address?.currentAddressLine1 || '',
          currentAddressLine2: emp.customFields?.address?.currentAddressLine2 || '',
          currentLandmark: emp.customFields?.address?.currentLandmark || '',
          district: emp.customFields?.address?.district || emp.profile?.district || '',
          city: emp.customFields?.address?.city || emp.profile?.city || emp.city || '',
          state: emp.customFields?.address?.state || emp.profile?.state || emp.state || '',
          pincode: emp.customFields?.address?.pincode || emp.profile?.pincode || emp.pincode || '',
          currentCountry: emp.customFields?.address?.currentCountry || emp.customFields?.address?.country || emp.profile?.country || emp.country || 'India',

          permanentAddressLine1: emp.customFields?.address?.permanentAddressLine1 || emp.customFields?.address?.permanent || emp.profile?.permanentAddress || emp.permanentAddress || '',
          permanentAddressLine2: emp.customFields?.address?.permanentAddressLine2 || '',
          permanentLandmark: emp.customFields?.address?.permanentLandmark || '',
          permanentDistrict: emp.customFields?.address?.permanentDistrict || emp.profile?.permanentDistrict || '',
          permanentCity: emp.customFields?.address?.permanentCity || emp.profile?.permanentCity || '',
          permanentState: emp.customFields?.address?.permanentState || emp.profile?.permanentState || '',
          permanentPincode: emp.customFields?.address?.permanentPincode || '',
          permanentCountry: emp.customFields?.address?.permanentCountry || 'India',
          
          sameAsCurrent: emp.customFields?.address?.sameAsCurrent || emp.profile?.sameAsCurrent || false,

          // Emergency
          emergencyName: emp.customFields?.emergency?.name || emp.emergencyContacts?.[0]?.name || emp.emergencyName || '',
          emergencyRelationship: emp.customFields?.emergency?.relationship || emp.emergencyContacts?.[0]?.relationship || emp.emergencyRelationship || '',
          emergencyMobile: emp.customFields?.emergency?.mobile || emp.emergencyContacts?.[0]?.phone || emp.emergencyMobile || '',

          // Bank
          bankAccountHolderName: emp.customFields?.bank?.accountHolderName || emp.bankAccounts?.[0]?.accountHolderName || emp.bankAccountHolderName || '',
          bankAccountNumber: emp.customFields?.bank?.accountNumber || emp.bankAccounts?.[0]?.accountNumber || emp.bankAccountNumber || '',
          bankName: emp.customFields?.bank?.bankName || emp.bankAccounts?.[0]?.bankName || emp.bankName || '',
          bankIfscCode: emp.customFields?.bank?.ifsc || emp.bankAccounts?.[0]?.ifscCode || emp.bankIfscCode || '',
          bankBranch: emp.customFields?.bank?.branch || emp.bankAccounts?.[0]?.branchName || emp.bankBranch || '',

          // Documents
          doc_aadhaar: emp.customFields?.documents?.doc_aadhaar || emp.doc_aadhaar || '',
          doc_pan: emp.customFields?.documents?.doc_pan || emp.doc_pan || '',
          doc_photo: emp.customFields?.documents?.doc_photo || emp.doc_photo || '',
          doc_driving_license: emp.customFields?.documents?.doc_driving_license || emp.doc_driving_license || '',
          doc_resume: emp.customFields?.documents?.doc_resume || emp.doc_resume || '',
          doc_other: emp.customFields?.documents?.doc_other || emp.doc_other || '',
        };

        // Reconstruct array of education items into flat fields expected by the wizard
        if (Array.isArray(emp.customFields?.education)) {
          emp.customFields.education.forEach((edu: any) => {
            if (edu.qualification) {
              mapped[`educationBoard_${edu.qualification}`] = edu.board || '';
              mapped[`educationPassingYear_${edu.qualification}`] = edu.passingYear || '';
              mapped[`educationPercentage_${edu.qualification}`] = edu.percentage || '';
              mapped[`educationDoc_${edu.qualification}`] = edu.doc || '';
            }
          });
        }

        setEmployeeData(mapped);
      } catch (err) {
        addToast({ title: 'Error', description: 'Could not fetch employee details', variant: 'error' });
        navigate('/employees');
      } finally {
        setLoading(false);
      }
    }

    fetchEmployee();
  }, [id, navigate]);

  const searchParams = new URLSearchParams(window.location.search);
  const isAddMode = searchParams.get('mode') === 'add' || employeeData?.status === 'inactive';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin text-blue-500" size={36} />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-black/10 transition-colors">
          <ArrowLeft size={16} style={{ color: 'var(--text-secondary)' }} />
        </button>
        <div>
          <h1 className="page-title">{isAddMode ? 'Add New Employee' : 'Edit Candidate'}</h1>
          <p className="page-subtitle">
            {isAddMode 
              ? 'Fill in basic details — employee will receive login credentials via email to complete their own onboarding'
              : `${employeeData?.fullName} · ${employeeData?.employeeId}`}
          </p>
        </div>
      </div>

      <EmployeeWizard 
        isEditMode={true} 
        employeeId={id} 
        initialData={employeeData} 
        isCompletingPendingInvite={isAddMode} 
      />
    </div>
  );
}
