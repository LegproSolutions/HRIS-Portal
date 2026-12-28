import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, FormProvider } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Briefcase, GraduationCap, MapPin, Users, Landmark, FileText, CheckSquare,
  ArrowLeft, ArrowRight, Upload, Loader2, Plus, ChevronDown, CheckCircle2
} from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { clientService } from '@/services/clientService';
import { employeeService } from '@/services/employeeService';
import { useGetFormConfig } from '@/hooks/useClientFormConfig';
import DocumentUploadModal from './DocumentUploadModal';
import { SearchableSelect } from './SearchableSelect';
import type { Client } from '@/types/client';
import { api } from '@/services/api';

const SECTION_ICON_MAP: Record<string, any> = {
  PERSONAL: User,
  EMPLOYMENT: Briefcase,
  EDUCATION: GraduationCap,
  ADDRESS: MapPin,
  EMERGENCY: Users,
  BANK: Landmark,
  AADHAAR: FileText,
  PAN: FileText,
  ADDITIONAL: FileText,
  REVIEW: CheckSquare,
};

const FALLBACK_STEPS = [
  { id: 1, label: 'Personal Information', icon: User, sectionId: 'PERSONAL' },
  { id: 2, label: 'Employment Information', icon: Briefcase, sectionId: 'EMPLOYMENT' },
  { id: 3, label: 'Educational Details', icon: GraduationCap, sectionId: 'EDUCATION' },
  { id: 4, label: 'Address Details', icon: MapPin, sectionId: 'ADDRESS' },
  { id: 5, label: 'Family / Emergency Contact', icon: Users, sectionId: 'EMERGENCY' },
  { id: 6, label: 'Bank Details', icon: Landmark, sectionId: 'BANK' },
  { id: 7, label: 'Document Upload', icon: FileText, sectionId: 'ADDITIONAL' },
  { id: 8, label: 'Review & Submit', icon: CheckSquare, sectionId: 'REVIEW' },
];

const QUICK_ADD_STEPS = [
  { id: 1, label: 'Basic Information', icon: User, sectionId: 'PERSONAL' },
  { id: 2, label: 'Employment Details', icon: Briefcase, sectionId: 'EMPLOYMENT' },
  { id: 3, label: 'Review & Add', icon: CheckSquare, sectionId: 'REVIEW' },
];

interface EmployeeWizardProps {
  isEditMode?: boolean;
  employeeId?: string;
  initialData?: any;
  isCompletingPendingInvite?: boolean;
}

export default function EmployeeWizard({ isEditMode = false, employeeId, initialData, isCompletingPendingInvite = false }: EmployeeWizardProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClientId = searchParams.get('clientId');
  const { addToast } = useUIStore();
  const { user } = useAuthStore();

  // Supervisor / Plant Manager (client portal users) get a simplified Quick Add Mode
  const isQuickMode = !!(user?.loginMode === 'client' || user?.assignedClientId);

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);

  // Document Modal state
  const [activeUploadDoc, setActiveUploadDoc] = useState<{ key: string; label: string } | null>(null);

  const methods = useForm({
    mode: 'onChange',
    defaultValues: initialData || {
      firstName: '',
      lastName: '',
      fullName: '',
      email: '',
      phone: '',
      gender: '',
      dob: '',
      maritalStatus: '',
      bloodGroup: '',
      nationality: 'Indian',
      religion: '',
      languages: '',
      fatherName: '',
      motherName: '',
      spouseName: '',
      panNumber: '',
      aadhaarNumber: '',
      uanNumber: '',

      // Employment
      clientId: user?.assignedClientId || queryClientId || '',
      unit: '',
      joinDate: '',
      employmentType: 'full-time',
      scheme: '',
      enrollmentId: '',
      pfEnabled: 'no',
      esicEnabled: 'no',

      // Education
      educationQualification: '',
      educationBoard: '',
      educationPassingYear: '',
      educationPercentage: '',

      // Address
      sameAsCurrent: false,
      currentAddressLine1: '',
      currentAddressLine2: '',
      currentLandmark: '',
      district: '',
      currentCountry: 'India',
      city: '',
      state: '',
      pincode: '',
      permanentAddressLine1: '',
      permanentAddressLine2: '',
      permanentLandmark: '',
      permanentDistrict: '',
      permanentCountry: 'India',
      permanentCity: '',
      permanentState: '',
      permanentPincode: '',

      // Emergency
      emergencyName: '',
      emergencyRelationship: '',
      emergencyMobile: '',

      // Bank
      bankAccountHolderName: '',
      bankAccountNumber: '',
      bankName: '',
      bankIfscCode: '',
      bankBranch: '',

      // Docs Base64
      doc_aadhaar: '',
      doc_pan: '',
      doc_photo: '',
      doc_driving_license: '',
      doc_resume: '',
      doc_other: '',
      doc_bank: '',
      doc_education: '',
    },
  });

  const { register, handleSubmit, formState: { errors }, watch, setValue, trigger } = methods;

  const watchedClientId = watch('clientId');
  const watchedScheme = watch('scheme');
  const selectedClient = clients.find(c => c.id === watchedClientId);
  const isInternal = watchedClientId === 'internal' || selectedClient?.organizationType === 'INTERNAL';

  const { data: config } = useGetFormConfig(watchedClientId || undefined);

  // ─── Dynamic Steps derived from Form Config sections ─────────────────────
  const configSections: any[] = config?.configJson?.sections ?? [];
  const activeSections = configSections.filter((sec: any) =>
    sec.fields?.some((f: any) => f.enabled)
  );
  const dynamicSteps = isQuickMode
    ? QUICK_ADD_STEPS
    : activeSections.length > 0
      ? (() => {
          const stepsList: any[] = [];
          
          // Find and add PERSONAL section
          const personalSec = activeSections.find((s: any) => s.id === 'PERSONAL');
          if (personalSec) {
            stepsList.push({
              label: 'Personal Information',
              icon: User,
              sectionId: 'PERSONAL'
            });
          }
          
          // Always ensure Employment Information is the second step
          stepsList.push({
            label: 'Employment Information',
            icon: Briefcase,
            sectionId: 'EMPLOYMENT'
          });
          
          // Add other configured sections (except PERSONAL and EMPLOYMENT)
          activeSections.forEach((sec: any) => {
            if (sec.id !== 'PERSONAL' && sec.id !== 'EMPLOYMENT') {
              stepsList.push({
                label: (sec.title ?? sec.id).replace(/^Section \d+(\.\d+)?\s*[-\u2013]\s*/i, ''),
                icon: SECTION_ICON_MAP[sec.id] ?? FileText,
                sectionId: sec.id
              });
            }
          });
          
          // Add Review & Submit
          stepsList.push({
            label: 'Review & Submit',
            icon: CheckSquare,
            sectionId: 'REVIEW'
          });
          
          return stepsList.map((step, idx) => ({
            id: idx + 1,
            ...step
          }));
        })()
      : FALLBACK_STEPS;
  const maxStep = dynamicSteps.length;
  const currentSectionId = dynamicSteps[step - 1]?.sectionId ?? null;

  const watchedQual = watch('educationQualification');

  const watchedSameAsCurrent = watch('sameAsCurrent');
  const watchedCurrentAddressLine1 = watch('currentAddressLine1');
  const watchedCurrentAddressLine2 = watch('currentAddressLine2');
  const watchedCurrentLandmark = watch('currentLandmark');
  const watchedDistrict = watch('district');
  const watchedCurrentCountry = watch('currentCountry');
  const watchedCity = watch('city');
  const watchedState = watch('state');
  const watchedPincode = watch('pincode');

  useEffect(() => {
    if (watchedSameAsCurrent) {
      setValue('permanentAddressLine1', watchedCurrentAddressLine1 || '');
      setValue('permanentAddressLine2', watchedCurrentAddressLine2 || '');
      setValue('permanentLandmark', watchedCurrentLandmark || '');
      setValue('permanentDistrict', watchedDistrict || '');
      setValue('permanentCountry', watchedCurrentCountry || 'India');
      setValue('permanentCity', watchedCity || '');
      setValue('permanentState', watchedState || '');
      setValue('permanentPincode', watchedPincode || '');
    }
  }, [
    watchedSameAsCurrent,
    watchedCurrentAddressLine1,
    watchedCurrentAddressLine2,
    watchedCurrentLandmark,
    watchedDistrict,
    watchedCurrentCountry,
    watchedCity,
    watchedState,
    watchedPincode,
    setValue
  ]);

  const [statesList, setStatesList] = useState<any[]>([]);
  const [districtsList, setDistrictsList] = useState<any[]>([]);
  const [citiesList, setCitiesList] = useState<any[]>([]);

  const [permDistrictsList, setPermDistrictsList] = useState<any[]>([]);
  const [permCitiesList, setPermCitiesList] = useState<any[]>([]);

  useEffect(() => {
    const fetchStates = async () => {
      try {
        const res = await api.get('/states');
        setStatesList(res.data.data || []);
      } catch (err) {
        console.error('Error fetching states:', err);
      }
    };
    fetchStates();
  }, []);

  const watchedPermanentState = watch('permanentState');
  const watchedPermanentDistrict = watch('permanentDistrict');
  const watchedPermanentCity = watch('permanentCity');

  useEffect(() => {
    if (!watchedState) {
      setDistrictsList([]);
      setCitiesList([]);
      return;
    }
    const fetchDistricts = async () => {
      try {
        const stateObj = statesList.find(s => s.name === watchedState);
        if (stateObj) {
          const res = await api.get(`/states/${stateObj.id}/districts`);
          setDistrictsList(res.data.data || []);
        } else {
          setDistrictsList([]);
        }
        setCitiesList([]);
      } catch (err) {
        console.error('Error fetching districts:', err);
      }
    };
    fetchDistricts();
  }, [watchedState, statesList]);

  useEffect(() => {
    if (!watchedDistrict) {
      setCitiesList([]);
      return;
    }
    const fetchCities = async () => {
      try {
        const distObj = districtsList.find(d => d.name === watchedDistrict);
        if (distObj) {
          const res = await api.get(`/districts/${distObj.id}/cities`);
          setCitiesList(res.data.data || []);
        } else {
          setCitiesList([]);
        }
      } catch (err) {
        console.error('Error fetching cities:', err);
      }
    };
    fetchCities();
  }, [watchedDistrict, districtsList]);

  useEffect(() => {
    if (watchedSameAsCurrent) {
      setPermDistrictsList(districtsList);
      return;
    }
    if (!watchedPermanentState) {
      setPermDistrictsList([]);
      setPermCitiesList([]);
      return;
    }
    const fetchDistricts = async () => {
      try {
        const stateObj = statesList.find(s => s.name === watchedPermanentState);
        if (stateObj) {
          const res = await api.get(`/states/${stateObj.id}/districts`);
          setPermDistrictsList(res.data.data || []);
        } else {
          setPermDistrictsList([]);
        }
        setPermCitiesList([]);
      } catch (err) {
        console.error('Error fetching districts:', err);
      }
    };
    fetchDistricts();
  }, [watchedPermanentState, statesList, watchedSameAsCurrent, districtsList]);

  useEffect(() => {
    if (watchedSameAsCurrent) {
      setPermCitiesList(citiesList);
      return;
    }
    if (!watchedPermanentDistrict) {
      setPermCitiesList([]);
      return;
    }
    const fetchCities = async () => {
      try {
        const distObj = permDistrictsList.find(d => d.name === watchedPermanentDistrict);
        if (distObj) {
          const res = await api.get(`/districts/${distObj.id}/cities`);
          setPermCitiesList(res.data.data || []);
        } else {
          setPermCitiesList([]);
        }
      } catch (err) {
        console.error('Error fetching cities:', err);
      }
    };
    fetchCities();
  }, [watchedPermanentDistrict, permDistrictsList, watchedSameAsCurrent, citiesList]);

  const isFieldVisibleForQual = (fieldKey: string, qVal: string) => {
    const cfg = getFieldConfig(fieldKey);
    if (!cfg.enabled) return false;
    if (!qVal) return true;
    if (!cfg.format) return true;
    const list = cfg.format.split(',').map((x: string) => x.trim()).filter(Boolean);
    return list.includes(qVal);
  };

  const getSectionFieldsOrdered = (sectionId: string) => {
    let allFields: any[] = [];
    if (!watchedClientId || (isInternal && !config?.configJson?.fields) || !config?.configJson?.fields) {
      if (sectionId === 'EMERGENCY') {
        allFields = [
          { key: 'emergencyName', label: 'Contact Person Name', enabled: true, required: true },
          { key: 'emergencyRelationship', label: 'Relationship', enabled: true, required: true },
          { key: 'emergencyMobile', label: 'Mobile Number', enabled: true, required: true }
        ];
      } else if (sectionId === 'BANK') {
        allFields = [
          { key: 'bankName', label: 'Bank Name', enabled: true, required: true },
          { key: 'bankAccountHolderName', label: 'Account Holder Name', enabled: true, required: true },
          { key: 'bankAccountNumber', label: 'Account Number', enabled: true, required: true },
          { key: 'bankIfscCode', label: 'IFSC Code', enabled: true, required: true },
          { key: 'bankDoc', label: 'Upload Passbook / Cheque Proof', enabled: true, required: true, type: 'file' }
        ];
      } else if (sectionId === 'ADDITIONAL') {
        allFields = [
          { key: 'photo', label: 'Passport Size Photo', enabled: true, required: true, type: 'file' },
          { key: 'signature', label: 'Signature Upload', enabled: true, required: true, type: 'file' },
          { key: 'resume', label: 'Detailed Resume (Optional)', enabled: false, required: false, type: 'file' }
        ];
      } else if (sectionId === 'ADDRESS') {
        allFields = [
          { key: 'currentAddressLine1', label: 'Current Address - Address Line 1', enabled: true, required: true },
          { key: 'currentAddressLine2', label: 'Current Address - Address Line 2', enabled: true, required: false },
          { key: 'currentLandmark', label: 'Current Address - Landmark', enabled: true, required: false },
          { key: 'state', label: 'Current Address - State', enabled: true, required: true },
          { key: 'district', label: 'Current Address - District', enabled: true, required: true },
          { key: 'city', label: 'Current Address - City', enabled: true, required: true },
          { key: 'currentCountry', label: 'Current Address - Country', enabled: true, required: false },
          { key: 'pincode', label: 'Current Address - Pincode', enabled: true, required: true },
          { key: 'permanentAddressLine1', label: 'Permanent Address - Address Line 1', enabled: true, required: false },
          { key: 'permanentAddressLine2', label: 'Permanent Address - Address Line 2', enabled: true, required: false },
          { key: 'permanentLandmark', label: 'Permanent Address - Landmark', enabled: true, required: false },
          { key: 'permanentState', label: 'Permanent Address - State', enabled: true, required: false },
          { key: 'permanentDistrict', label: 'Permanent Address - District', enabled: true, required: false },
          { key: 'permanentCity', label: 'Permanent Address - City', enabled: true, required: false },
          { key: 'permanentCountry', label: 'Permanent Address - Country', enabled: true, required: false },
          { key: 'permanentPincode', label: 'Permanent Address - Pincode', enabled: true, required: false }
        ];
      } else if (sectionId === 'AADHAAR') {
        allFields = [
          { key: 'aadhaarNumber', label: 'Aadhaar Number', enabled: true, required: true },
          { key: 'aadhaarDoc', label: 'Upload Aadhaar Card Scan', enabled: true, required: true, type: 'file' }
        ];
      } else if (sectionId === 'PAN') {
        allFields = [
          { key: 'panNumber', label: 'PAN Number', enabled: true, required: true },
          { key: 'panDoc', label: 'Upload PAN Card Scan', enabled: true, required: true, type: 'file' }
        ];
      }
    } else {
      allFields = config.configJson.fields.filter((f: any) => f.sectionId === sectionId);
    }
    return allFields.filter((f: any) => f.enabled);
  };

  const getEducationFieldsOrdered = () => {
    let allFields: any[] = [];
    if (!watchedClientId || (isInternal && !config?.configJson?.fields) || !config?.configJson?.fields) {
      allFields = [
        { key: 'educationQualification', enabled: true, required: true },
        { key: 'educationBoard', enabled: true, required: true },
        { key: 'educationPassingYear', enabled: true, required: true },
        { key: 'educationPercentage', enabled: true, required: true },
        { key: 'educationDoc', enabled: true, required: true }
      ];
    } else {
      allFields = config.configJson.fields.filter((f: any) => f.sectionId === 'EDUCATION');
    }
    return allFields.filter((f: any) => f.key !== 'educationQualification' && f.enabled);
  };

  const getFieldConfig = (fieldKey: string) => {
    if (!watchedClientId || (isInternal && !config?.configJson?.fields)) return { enabled: true, required: false };
    if (!config?.configJson?.fields) return { enabled: true, required: false };
    
    let searchKey = fieldKey;
    if (fieldKey === 'firstName' || fieldKey === 'lastName') {
      searchKey = 'name';
    }
    if (fieldKey.startsWith('doc_')) {
      if (fieldKey === 'doc_aadhaar') searchKey = 'aadhaarDoc';
      else if (fieldKey === 'doc_pan') searchKey = 'panDoc';
      else if (fieldKey === 'doc_photo') searchKey = 'photo';
      else if (fieldKey === 'doc_resume') searchKey = 'resume';
      else if (fieldKey === 'doc_other') searchKey = 'signature';
      else if (fieldKey === 'doc_education') searchKey = 'educationDoc';
    }

    const match = config.configJson.fields.find((f: any) => f.key === searchKey);
    return match ? { enabled: match.enabled, required: match.required, format: match.format } : { enabled: true, required: false };
  };

  const renderDocCard = (key: string, label: string) => {
    const fileVal = watch(key as any);
    return (
      <div key={key} className="p-5 rounded-2xl border border-[#E2E8F0] bg-slate-50 flex flex-col items-center justify-between text-center min-h-[170px] transition-all hover:bg-slate-100/50">
        <div>
          <span className="text-xs font-bold text-[#0F172A] block">{label}</span>
          <span className="text-[10px] text-[#64748B] mt-1 block">JPG, PNG, PDF (Max. 5MB)</span>
        </div>

        {fileVal ? (
          <div className="flex flex-col items-center gap-1.5 mt-4">
            <CheckCircle2 size={24} className="text-emerald-500" />
            <span className="text-[10px] text-[#334155] truncate max-w-[140px]">Upload successful</span>
            <button
              type="button"
              onClick={() => setActiveUploadDoc({ key, label })}
              className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] mt-2 cursor-pointer"
            >
              Edit Document
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setActiveUploadDoc({ key, label })}
            className="mt-4 flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-xl bg-white border border-[#E2E8F0] text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors w-full cursor-pointer"
          >
            <Upload size={12} /> Click to upload
          </button>
        )}
      </div>
    );
  };

  const renderEducationFieldForQual = (field: any, qual: string) => {
    const isRequired = field.required;
    if (field.key === 'educationBoard') {
      if (!isFieldVisibleForQual('educationBoard', qual)) return null;
      return (
        <div key="educationBoard">
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Board / University {isRequired && '*'}</label>
          <input 
            type="text" 
            {...register(`educationBoard_${qual}`, { required: isRequired ? 'Required' : false })} 
            className="input-field w-full" 
            placeholder="e.g. CBSE / State Board"
          />
          {errors[`educationBoard_${qual}`] && <span className="text-xs text-red-400 mt-1">{(errors[`educationBoard_${qual}`] as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'educationPassingYear') {
      if (!isFieldVisibleForQual('educationPassingYear', qual)) return null;
      return (
        <div key="educationPassingYear">
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Passing Year {isRequired && '*'}</label>
          <input 
            type="number" 
            {...register(`educationPassingYear_${qual}`, { required: isRequired ? 'Required' : false })} 
            className="input-field w-full" 
            placeholder="YYYY"
          />
          {errors[`educationPassingYear_${qual}`] && <span className="text-xs text-red-400 mt-1">{(errors[`educationPassingYear_${qual}`] as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'educationPercentage') {
      if (!isFieldVisibleForQual('educationPercentage', qual)) return null;
      return (
        <div key="educationPercentage">
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Percentage / CGPA {isRequired && '*'}</label>
          <input 
            type="text" 
            {...register(`educationPercentage_${qual}`, { required: isRequired ? 'Required' : false })} 
            className="input-field w-full" 
            placeholder="e.g. 85% or 8.5 CGPA"
          />
          {errors[`educationPercentage_${qual}`] && <span className="text-xs text-red-400 mt-1">{(errors[`educationPercentage_${qual}`] as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'educationDoc') {
      if (!isFieldVisibleForQual('educationDoc', qual)) return null;
      const docKey = `educationDoc_${qual}`;
      const fileVal = watch(docKey as any);
      return (
        <div key="educationDoc">
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Upload Degree/Certificate {isRequired && '*'}</label>
          <input 
            type="hidden" 
            {...register(docKey, { required: isRequired ? 'Required' : false })} 
          />
          {fileVal ? (
            <div className="flex items-center gap-3 p-2 border border-[#E2E8F0] rounded-xl bg-emerald-50/50 h-10">
              <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
              <span className="text-xs text-slate-700 truncate max-w-[100px]">Uploaded</span>
              <button
                type="button"
                onClick={() => setActiveUploadDoc({ key: docKey, label: `${qual} Certificate` })}
                className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] ml-auto cursor-pointer"
              >
                Edit
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveUploadDoc({ key: docKey, label: `${qual} Certificate` })}
              className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-[#E2E8F0] text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors w-full cursor-pointer h-10"
            >
              <Upload size={12} /> Click to upload
            </button>
          )}
          {errors[docKey] && <span className="text-xs text-red-400 mt-1">{(errors[docKey] as any).message}</span>}
        </div>
      );
    }
    return null;
  };

  const renderField = (field: any) => {
    const isRequired = field.required;
    const isFile = field.type === 'file';
    const isSelect = field.type === 'select';
    const isDate = field.type === 'date';
    const isNumber = field.type === 'number';

    // 1. Check if it's a standard/default field
    if (field.key === 'emergencyName') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Contact Name {isRequired && '*'}</label>
          <input type="text" {...register('emergencyName', { required: isRequired ? 'Required' : false })} className="input-field w-full" />
          {errors.emergencyName && <span className="text-xs text-red-400 mt-1">{(errors.emergencyName as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'emergencyRelationship') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Relationship {isRequired && '*'}</label>
          <input type="text" {...register('emergencyRelationship', { required: isRequired ? 'Required' : false })} className="input-field w-full" placeholder="e.g. Father / Friend" />
          {errors.emergencyRelationship && <span className="text-xs text-red-400 mt-1">{(errors.emergencyRelationship as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'emergencyMobile') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Mobile Number {isRequired && '*'}</label>
          <input type="text" {...register('emergencyMobile', { required: isRequired ? 'Required' : false })} className="input-field w-full" />
          {errors.emergencyMobile && <span className="text-xs text-red-400 mt-1">{(errors.emergencyMobile as any).message}</span>}
        </div>
      );
    }
    
    // BANK details
    if (field.key === 'bankName') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Bank Name {isRequired && '*'}</label>
          <input type="text" {...register('bankName', { required: isRequired ? 'Required' : false })} className="input-field w-full" />
          {errors.bankName && <span className="text-xs text-red-400 mt-1">{(errors.bankName as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'bankAccountHolderName') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Account Holder Name {isRequired && '*'}</label>
          <input type="text" {...register('bankAccountHolderName', { required: isRequired ? 'Required' : false })} className="input-field w-full" />
          {errors.bankAccountHolderName && <span className="text-xs text-red-400 mt-1">{(errors.bankAccountHolderName as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'bankAccountNumber') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Account Number {isRequired && '*'}</label>
          <input type="text" {...register('bankAccountNumber', { required: isRequired ? 'Required' : false })} className="input-field w-full" />
          {errors.bankAccountNumber && <span className="text-xs text-red-400 mt-1">{(errors.bankAccountNumber as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'bankIfscCode') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">IFSC Code {isRequired && '*'}</label>
          <input type="text" {...register('bankIfscCode', { required: isRequired ? 'Required' : false })} className="input-field w-full" />
          {errors.bankIfscCode && <span className="text-xs text-red-400 mt-1">{(errors.bankIfscCode as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'bankDoc' || field.key === 'doc_bank') {
      const fileVal = watch('doc_bank');
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Upload Passbook / Cheque Proof {isRequired && '*'}</label>
          <input type="hidden" {...register('doc_bank', { required: isRequired ? 'Required' : false })} />
          {fileVal ? (
            <div className="flex items-center gap-3 p-2 border border-[#E2E8F0] rounded-xl bg-emerald-50/50 h-10">
              <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
              <span className="text-xs text-slate-700 truncate max-w-[150px]">Uploaded</span>
              <button
                type="button"
                onClick={() => setActiveUploadDoc({ key: 'doc_bank', label: 'Passbook / Cheque Proof' })}
                className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] ml-auto cursor-pointer"
              >
                Edit
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveUploadDoc({ key: 'doc_bank', label: 'Passbook / Cheque Proof' })}
              className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-[#E2E8F0] text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors w-full cursor-pointer h-10"
            >
              <Upload size={12} /> Click to upload
            </button>
          )}
          {errors.doc_bank && <span className="text-xs text-red-400 mt-1">{(errors.doc_bank as any).message}</span>}
        </div>
      );
    }

    // AADHAAR
    if (field.key === 'aadhaarNumber') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Aadhaar Number {isRequired && '*'}</label>
          <input 
            type="text" 
            maxLength={12}
            {...register('aadhaarNumber', { 
              required: isRequired ? 'Required' : false,
              pattern: { value: /^\d{12}$/, message: 'Must be exactly 12 digits' }
            })} 
            className="input-field w-full" 
            placeholder="12-digit Aadhaar Number"
          />
          {errors.aadhaarNumber && <span className="text-xs text-red-400 mt-1">{(errors.aadhaarNumber as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'aadhaarDoc' || field.key === 'doc_aadhaar') {
      const fileVal = watch('doc_aadhaar');
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Upload Aadhaar Card Scan {isRequired && '*'}</label>
          <input type="hidden" {...register('doc_aadhaar', { required: isRequired ? 'Required' : false })} />
          {fileVal ? (
            <div className="flex items-center gap-3 p-2 border border-[#E2E8F0] rounded-xl bg-emerald-50/50 h-10">
              <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
              <span className="text-xs text-slate-700 truncate max-w-[150px]">Uploaded</span>
              <button
                type="button"
                onClick={() => setActiveUploadDoc({ key: 'doc_aadhaar', label: 'Aadhaar Card' })}
                className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] ml-auto cursor-pointer"
              >
                Edit
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveUploadDoc({ key: 'doc_aadhaar', label: 'Aadhaar Card' })}
              className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-[#E2E8F0] text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors w-full cursor-pointer h-10"
            >
              <Upload size={12} /> Click to upload
            </button>
          )}
          {errors.doc_aadhaar && <span className="text-xs text-red-400 mt-1">{(errors.doc_aadhaar as any).message}</span>}
        </div>
      );
    }

    // PAN
    if (field.key === 'panNumber') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">PAN Number {isRequired && '*'}</label>
          <input 
            type="text" 
            maxLength={10}
            {...register('panNumber', { 
              required: isRequired ? 'Required' : false,
              pattern: { value: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i, message: 'Invalid PAN format' }
            })} 
            className="input-field w-full uppercase" 
            placeholder="ABCDE1234F"
          />
          {errors.panNumber && <span className="text-xs text-red-400 mt-1">{(errors.panNumber as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'panDoc' || field.key === 'doc_pan') {
      const fileVal = watch('doc_pan');
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Upload PAN Card Scan {isRequired && '*'}</label>
          <input type="hidden" {...register('doc_pan', { required: isRequired ? 'Required' : false })} />
          {fileVal ? (
            <div className="flex items-center gap-3 p-2 border border-[#E2E8F0] rounded-xl bg-emerald-50/50 h-10">
              <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
              <span className="text-xs text-slate-700 truncate max-w-[150px]">Uploaded</span>
              <button
                type="button"
                onClick={() => setActiveUploadDoc({ key: 'doc_pan', label: 'PAN Card' })}
                className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] ml-auto cursor-pointer"
              >
                Edit
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveUploadDoc({ key: 'doc_pan', label: 'PAN Card' })}
              className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-[#E2E8F0] text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors w-full cursor-pointer h-10"
            >
              <Upload size={12} /> Click to upload
            </button>
          )}
          {errors.doc_pan && <span className="text-xs text-red-400 mt-1">{(errors.doc_pan as any).message}</span>}
        </div>
      );
    }

    // ADDRESS - Current
    if (field.key === 'currentAddressLine1') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Current Address - Address {isRequired && '*'}</label>
          <input type="text" {...register('currentAddressLine1', { required: isRequired ? 'Required' : false })} className="input-field w-full" placeholder="House/Flat No., Building Name" />
          {errors.currentAddressLine1 && <span className="text-xs text-red-400 mt-1">{(errors.currentAddressLine1 as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'currentAddressLine2') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Address Line 2 {isRequired && '*'}</label>
          <input type="text" {...register('currentAddressLine2', { required: isRequired ? 'Required' : false })} className="input-field w-full" placeholder="Street, Area, Colony" />
          {errors.currentAddressLine2 && <span className="text-xs text-red-400 mt-1">{(errors.currentAddressLine2 as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'currentLandmark') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Landmark {isRequired && '*'}</label>
          <input type="text" {...register('currentLandmark', { required: isRequired ? 'Required' : false })} className="input-field w-full" placeholder="e.g. Near Temple" />
          {errors.currentLandmark && <span className="text-xs text-red-400 mt-1">{(errors.currentLandmark as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'state') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">State {isRequired && '*'}</label>
          <input type="hidden" {...register('state', { required: isRequired ? 'Required' : false })} />
          <SearchableSelect
            value={watchedState}
            onChange={(val) => {
              setValue('state', val, { shouldValidate: true, shouldDirty: true });
              setValue('district', '');
              setValue('city', '');
            }}
            options={statesList}
            placeholder="Select State"
            error={!!errors.state}
          />
          {errors.state && <span className="text-xs text-red-400 mt-1">{(errors.state as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'district') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">District {isRequired && '*'}</label>
          <input type="hidden" {...register('district', { required: isRequired ? 'Required' : false })} />
          <SearchableSelect
            value={watchedDistrict}
            onChange={(val) => {
              setValue('district', val, { shouldValidate: true, shouldDirty: true });
              setValue('city', '');
            }}
            options={districtsList}
            placeholder={watchedState ? "Select District" : "Select State first"}
            disabled={!watchedState}
            error={!!errors.district}
          />
          {errors.district && <span className="text-xs text-red-400 mt-1">{(errors.district as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'city') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">City {isRequired && '*'}</label>
          <input type="hidden" {...register('city', { required: isRequired ? 'Required' : false })} />
          <SearchableSelect
            value={watchedCity}
            onChange={(val) => {
              setValue('city', val, { shouldValidate: true, shouldDirty: true });
            }}
            options={citiesList}
            placeholder={watchedDistrict ? "Select City" : "Select District first"}
            disabled={!watchedDistrict}
            error={!!errors.city}
          />
          {errors.city && <span className="text-xs text-red-400 mt-1">{(errors.city as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'currentCountry') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Country {isRequired && '*'}</label>
          <input type="text" {...register('currentCountry', { required: isRequired ? 'Required' : false })} className="input-field w-full" />
          {errors.currentCountry && <span className="text-xs text-red-400 mt-1">{(errors.currentCountry as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'pincode') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Pincode {isRequired && '*'}</label>
          <input type="text" {...register('pincode', { required: isRequired ? 'Required' : false })} className="input-field w-full" />
          {errors.pincode && <span className="text-xs text-red-400 mt-1">{(errors.pincode as any).message}</span>}
        </div>
      );
    }

    // ADDRESS - Permanent
    if (field.key === 'permanentAddressLine1') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Permanent Address {isRequired && '*'}</label>
          <input type="text" {...register('permanentAddressLine1', { required: isRequired ? 'Required' : false })} className="input-field w-full" placeholder="House/Flat No., Building Name" disabled={watchedSameAsCurrent} />
          {errors.permanentAddressLine1 && <span className="text-xs text-red-400 mt-1">{(errors.permanentAddressLine1 as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'permanentAddressLine2') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Address Line 2 {isRequired && '*'}</label>
          <input type="text" {...register('permanentAddressLine2', { required: isRequired ? 'Required' : false })} className="input-field w-full" placeholder="Street, Area, Colony" disabled={watchedSameAsCurrent} />
          {errors.permanentAddressLine2 && <span className="text-xs text-red-400 mt-1">{(errors.permanentAddressLine2 as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'permanentLandmark') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Landmark {isRequired && '*'}</label>
          <input type="text" {...register('permanentLandmark', { required: isRequired ? 'Required' : false })} className="input-field w-full" placeholder="e.g. Near Temple" disabled={watchedSameAsCurrent} />
          {errors.permanentLandmark && <span className="text-xs text-red-400 mt-1">{(errors.permanentLandmark as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'permanentState') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">State {isRequired && '*'}</label>
          <input type="hidden" {...register('permanentState', { required: isRequired ? 'Required' : false })} />
          <SearchableSelect
            value={watchedPermanentState}
            onChange={(val) => {
              setValue('permanentState', val, { shouldValidate: true, shouldDirty: true });
              setValue('permanentDistrict', '');
              setValue('permanentCity', '');
            }}
            options={statesList}
            placeholder="Select State"
            disabled={watchedSameAsCurrent}
            error={!!errors.permanentState}
          />
          {errors.permanentState && <span className="text-xs text-red-400 mt-1">{(errors.permanentState as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'permanentDistrict') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">District {isRequired && '*'}</label>
          <input type="hidden" {...register('permanentDistrict', { required: isRequired ? 'Required' : false })} />
          <SearchableSelect
            value={watchedPermanentDistrict}
            onChange={(val) => {
              setValue('permanentDistrict', val, { shouldValidate: true, shouldDirty: true });
              setValue('permanentCity', '');
            }}
            options={permDistrictsList}
            placeholder={watchedPermanentState ? "Select District" : "Select State first"}
            disabled={watchedSameAsCurrent || !watchedPermanentState}
            error={!!errors.permanentDistrict}
          />
          {errors.permanentDistrict && <span className="text-xs text-red-400 mt-1">{(errors.permanentDistrict as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'permanentCity') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">City {isRequired && '*'}</label>
          <input type="hidden" {...register('permanentCity', { required: isRequired ? 'Required' : false })} />
          <SearchableSelect
            value={watchedPermanentCity}
            onChange={(val) => {
              setValue('permanentCity', val, { shouldValidate: true, shouldDirty: true });
            }}
            options={permCitiesList}
            placeholder={watchedPermanentDistrict ? "Select City" : "Select District first"}
            disabled={watchedSameAsCurrent || !watchedPermanentDistrict}
            error={!!errors.permanentCity}
          />
          {errors.permanentCity && <span className="text-xs text-red-400 mt-1">{(errors.permanentCity as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'permanentCountry') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Country {isRequired && '*'}</label>
          <input type="text" {...register('permanentCountry', { required: isRequired ? 'Required' : false })} className="input-field w-full" disabled={watchedSameAsCurrent} />
          {errors.permanentCountry && <span className="text-xs text-red-400 mt-1">{(errors.permanentCountry as any).message}</span>}
        </div>
      );
    }
    if (field.key === 'permanentPincode') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">Pincode {isRequired && '*'}</label>
          <input type="text" {...register('permanentPincode', { required: isRequired ? 'Required' : false })} className="input-field w-full" disabled={watchedSameAsCurrent} />
          {errors.permanentPincode && <span className="text-xs text-red-450 mt-1">{(errors.permanentPincode as any).message}</span>}
        </div>
      );
    }

    // 2. Custom fields rendering
    return (
      <div key={field.key} className="flex flex-col">
        <label className="block text-xs font-semibold mb-1.5 text-slate-700">
          {field.label || field.key} {isRequired && '*'}
        </label>

        {isFile ? (() => {
          const fileVal = watch(field.key);
          return (
            <div>
              <input 
                type="hidden" 
                {...register(field.key, { required: isRequired ? 'Required' : false })} 
              />
              {fileVal ? (
                <div className="flex items-center gap-3 p-2 border border-[#E2E8F0] rounded-xl bg-emerald-50/50 h-10">
                  <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                  <span className="text-xs text-slate-700 truncate max-w-[150px]">Uploaded</span>
                  <button
                    type="button"
                    onClick={() => setActiveUploadDoc({ key: field.key, label: field.label || field.key })}
                    className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] ml-auto cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveUploadDoc({ key: field.key, label: field.label || field.key })}
                  className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-[#E2E8F0] text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors w-full cursor-pointer h-10"
                >
                  <Upload size={12} /> Click to upload
                </button>
              )}
            </div>
          );
        })() : isSelect ? (
          <select 
            {...register(field.key, { required: isRequired ? 'Required' : false })} 
            className="input-field w-full"
          >
            <option value="">Select {field.label || field.key}</option>
            {field.selectOptions?.map((opt: string) => (
              <option key={opt} value={opt}>{opt}</option>
            )) || (field.options?.map((opt: string) => (
              <option key={opt} value={opt}>{opt}</option>
            )))}
          </select>
        ) : (
          <input 
            type={isDate ? 'date' : isNumber ? 'number' : 'text'} 
            {...register(field.key, { required: isRequired ? 'Required' : false })} 
            className="input-field w-full"
            placeholder={`Enter ${field.label || field.key}`}
          />
        )}
        {errors[field.key] && (
          <span className="text-xs text-red-400 mt-1">{(errors[field.key] as any).message}</span>
        )}
      </div>
    );
  };

  useEffect(() => {
    async function loadClients() {
      try {
        const list = await clientService.list();
        setClients(list);
      } catch (err) {
        addToast({ title: 'Error', description: 'Could not load clients', variant: 'error' });
      }
    }
    loadClients();
  }, []);

  useEffect(() => {
    if (user?.assignedClientId) {
      setValue('clientId', user.assignedClientId);
    } else if (queryClientId) {
      setValue('clientId', queryClientId);
    }
  }, [user, queryClientId, setValue]);

  // Sync initialData if editing
  useEffect(() => {
    if (initialData) {
      Object.keys(initialData).forEach((key) => {
        setValue(key as any, initialData[key]);
      });
      if (initialData.customFields?.education) {
        initialData.customFields.education.forEach((edu: any) => {
          setValue(`educationBoard_${edu.qualification}` as any, edu.board);
          setValue(`educationPassingYear_${edu.qualification}` as any, edu.passingYear);
          setValue(`educationPercentage_${edu.qualification}` as any, edu.percentage);
          setValue(`educationDoc_${edu.qualification}` as any, edu.doc || edu.document || edu.educationDoc || '');
        });
      }
      if (initialData.customFields?.address) {
        const addr = initialData.customFields.address;
        setValue('sameAsCurrent', initialData.customFields.sameAsCurrent || false);
        setValue('currentAddressLine1', addr.currentAddressLine1 || addr.current || '');
        setValue('currentAddressLine2', addr.currentAddressLine2 || '');
        setValue('currentLandmark', addr.currentLandmark || '');
        setValue('currentDistrict', addr.currentDistrict || '');
        setValue('currentCountry', addr.currentCountry || addr.country || 'India');
        setValue('city', addr.city || '');
        setValue('state', addr.state || '');
        setValue('pincode', addr.pincode || '');

        setValue('permanentAddressLine1', addr.permanentAddressLine1 || addr.permanent || '');
        setValue('permanentAddressLine2', addr.permanentAddressLine2 || '');
        setValue('permanentLandmark', addr.permanentLandmark || '');
        setValue('permanentDistrict', addr.permanentDistrict || '');
        setValue('permanentCountry', addr.permanentCountry || addr.country || 'India');
        setValue('permanentCity', addr.permanentCity || '');
        setValue('permanentState', addr.permanentState || '');
        setValue('permanentPincode', addr.permanentPincode || '');
      }
    }
  }, [initialData, setValue]);

  const getCustomFieldKeysForStep = (stepNumber: number): string[] => {
    if (!config?.configJson?.fields) return [];
    
    let sectionIds: string[] = [];
    if (stepNumber === 1) sectionIds = ['PERSONAL', 'AADHAAR', 'PAN'];
    else if (stepNumber === 3) sectionIds = ['EDUCATION'];
    else if (stepNumber === 5) sectionIds = ['EMERGENCY'];
    else if (stepNumber === 6) sectionIds = ['BANK'];
    else if (stepNumber === 7) sectionIds = ['ADDITIONAL'];
    
    const DEFAULT_FIELD_KEYS = new Set([
      'name', 'firstName', 'lastName', 'fatherName', 'dob', 'gender', 'mobile', 'email', 'address',
      'maritalStatus', 'bloodGroup', 'motherName', 'spouseName',
      'aadhaarNumber', 'aadhaarDoc',
      'panNumber', 'panDoc',
      'bankName', 'bankAccountHolderName', 'bankAccountNumber', 'bankIfscCode', 'bankDoc', 'bankBranch',
      'educationQualification', 'educationBoard', 'educationPassingYear', 'educationPercentage', 'educationDoc',
      'emergencyName', 'emergencyRelationship', 'emergencyMobile',
      'photo', 'signature', 'resume', 'doc_aadhaar', 'doc_pan', 'doc_photo', 'doc_resume', 'doc_other', 'doc_education', 'doc_bank'
    ]);

    return config.configJson.fields
      .filter((f: any) => f.enabled && sectionIds.includes(f.sectionId) && !DEFAULT_FIELD_KEYS.has(f.key))
      .map((f: any) => f.key);
  };

  const renderCustomFieldsForSections = (sectionIds: string[]) => {
    if (!config?.configJson?.fields) return null;

    const DEFAULT_FIELD_KEYS = new Set([
      'name', 'firstName', 'lastName', 'fatherName', 'dob', 'gender', 'mobile', 'email', 'address',
      'maritalStatus', 'bloodGroup', 'motherName', 'spouseName',
      'aadhaarNumber', 'aadhaarDoc',
      'panNumber', 'panDoc',
      'bankName', 'bankAccountHolderName', 'bankAccountNumber', 'bankIfscCode', 'bankDoc', 'bankBranch',
      'educationQualification', 'educationBoard', 'educationPassingYear', 'educationPercentage', 'educationDoc',
      'emergencyName', 'emergencyRelationship', 'emergencyMobile',
      'photo', 'signature', 'resume', 'doc_aadhaar', 'doc_pan', 'doc_photo', 'doc_resume', 'doc_other', 'doc_education', 'doc_bank',
      'currentAddressLine1', 'currentAddressLine2', 'currentLandmark', 'state', 'district', 'city', 'currentCountry', 'pincode',
      'permanentAddressLine1', 'permanentAddressLine2', 'permanentLandmark', 'permanentState', 'permanentDistrict', 'permanentCity', 'permanentCountry', 'permanentPincode',
      'addressLine1', 'addressLine2', 'landmark', 'country',
      'currentaddress', 'currentcity', 'currentdistrict', 'currentstate',
      'permanentaddress', 'permanentcity', 'permanentdistrict', 'permanentstate', 'permanentpincode', 'permanentcountry'
    ]);

    const customFields = config.configJson.fields.filter((f: any) => 
      f.enabled && 
      sectionIds.includes(f.sectionId) && 
      !DEFAULT_FIELD_KEYS.has(f.key)
    );

    if (customFields.length === 0) return null;

    return (
      <>
        {customFields.map((field: any) => {
          const isFile = field.type === 'file';
          const isSelect = field.type === 'select';
          const isDate = field.type === 'date';
          const isNumber = field.type === 'number';

          return (
            <div key={field.key} className="flex flex-col">
              <label className="block text-xs font-semibold mb-1.5 text-slate-700">
                {field.label || field.key} {field.required && '*'}
              </label>

              {isFile ? (() => {
                const fileVal = watch(field.key);
                return (
                  <div>
                    <input 
                      type="hidden" 
                      {...register(field.key, { required: field.required ? 'Required' : false })} 
                    />
                    {fileVal ? (
                      <div className="flex items-center gap-3 p-2 border border-[#E2E8F0] rounded-xl bg-emerald-50/50 h-10">
                        <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                        <span className="text-xs text-slate-700 truncate max-w-[150px]">Uploaded</span>
                        <button
                          type="button"
                          onClick={() => setActiveUploadDoc({ key: field.key, label: field.label || field.key })}
                          className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] ml-auto cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveUploadDoc({ key: field.key, label: field.label || field.key })}
                        className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-[#E2E8F0] text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors w-full cursor-pointer h-10"
                      >
                        <Upload size={12} /> Click to upload
                      </button>
                    )}
                  </div>
                );
              })() : isSelect ? (
                <select 
                  {...register(field.key, { required: field.required ? 'Required' : false })} 
                  className="input-field w-full"
                >
                  <option value="">Select {field.label || field.key}</option>
                  {field.selectOptions?.map((opt: string) => (
                    <option key={opt} value={opt}>{opt}</option>
                  )) || (field.options?.map((opt: string) => (
                    <option key={opt} value={opt}>{opt}</option>
                  )))}
                </select>
              ) : (
                <input 
                  type={isDate ? 'date' : isNumber ? 'number' : 'text'} 
                  {...register(field.key, { required: field.required ? 'Required' : false })} 
                  className="input-field w-full"
                  placeholder={`Enter ${field.label || field.key}`}
                />
              )}
              {errors[field.key] && (
                <span className="text-xs text-red-400 mt-1">{(errors[field.key] as any).message}</span>
              )}
            </div>
          );
        })}
      </>
    );
  };

  const getPersonalFields = () => {
    if (!config?.configJson?.fields) {
      return [
        { key: 'name', label: 'Full Name', enabled: true, required: true, format: 'first_last', options: ['first_last', 'full_name', 'first_middle_last'] },
        { key: 'fatherName', label: "Father's Name", enabled: true, required: true },
        { key: 'dob', label: 'Date of Birth', enabled: true, required: true, type: 'date' },
        { key: 'gender', label: 'Gender', enabled: true, required: true, type: 'select', selectOptions: ['Male', 'Female', 'Other'] },
        { key: 'mobile', label: 'Mobile Number', enabled: true, required: true, type: 'tel' },
        { key: 'email', label: 'Email Address', enabled: true, required: false, type: 'email' },
        { key: 'address', label: 'Permanent Address', enabled: true, required: true, type: 'textarea' },
      ];
    }
    return config.configJson.fields.filter((f: any) => f.enabled && f.sectionId === 'PERSONAL');
  };

  const renderPersonalFields = () => {
    const fields = getPersonalFields();
    return fields.map((field: any) => {
      const isRequired = field.required;
      
      if (field.key === 'name') {
        const layout = field.format || 'first_last';
        if (layout === 'full_name') {
          return (
            <div key="name_full" className="flex flex-col">
              <label className="block text-xs font-semibold mb-1.5 text-slate-700">Full Name {isRequired && '*'}</label>
              <input 
                type="text" 
                {...register('fullName', { 
                  required: isRequired ? 'Full Name is required.' : false,
                  validate: (value: string) => {
                    if (isRequired && !value) return 'Full Name is required.';
                    if (!value) return true;
                    const trimmed = value.trim();
                    if (trimmed.length < 2 || trimmed.length > 100) {
                      return 'Please only enter a valid full name.';
                    }
                    if (/[bcdfghjklmnpqrstvwxyz]{5,}/i.test(trimmed) || /(.)\1{2,}/i.test(trimmed) || trimmed.split(/[\s'-]+/).some(w => w.length > 20)) {
                      return 'Please only enter a valid full name.';
                    }
                    const nameRegex = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;
                    return nameRegex.test(trimmed) || 'Please only enter a valid full name.';
                  }
                })} 
                className="input-field w-full" 
              />
              {errors.fullName && <span className="text-xs text-red-400 mt-1">{errors.fullName.message as string}</span>}
            </div>
          );
        } else if (layout === 'first_middle_last') {
          return (
            <React.Fragment key="name_fml">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700">First Name {isRequired && '*'}</label>
                <input 
                  type="text" 
                  {...register('firstName', { 
                    required: isRequired ? 'First Name is required.' : false,
                    validate: (value: string) => {
                      if (isRequired && !value) return 'First Name is required.';
                      if (!value) return true;
                      const trimmed = value.trim();
                      if (trimmed.length < 2 || trimmed.length > 50) {
                        return 'Please only enter a valid full name.';
                      }
                      if (/[bcdfghjklmnpqrstvwxyz]{5,}/i.test(trimmed) || /(.)\1{2,}/i.test(trimmed) || trimmed.split(/[\s'-]+/).some(w => w.length > 20)) {
                        return 'Please only enter a valid full name.';
                      }
                      const nameRegex = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;
                      return nameRegex.test(trimmed) || 'Please only enter a valid full name.';
                    }
                  })} 
                  className="input-field w-full" 
                />
                {errors.firstName && <span className="text-xs text-red-400 mt-1">{errors.firstName.message as string}</span>}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700">Middle Name</label>
                <input type="text" {...register('middleName')} className="input-field w-full" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700">Last Name {isRequired && '*'}</label>
                <input 
                  type="text" 
                  {...register('lastName', { 
                    required: isRequired ? 'Last Name is required.' : false,
                    validate: (value: string) => {
                      if (isRequired && !value) return 'Last Name is required.';
                      if (!value) return true;
                      const trimmed = value.trim();
                      if (trimmed.length < 2 || trimmed.length > 50) {
                        return 'Please only enter a valid full name.';
                      }
                      if (/[bcdfghjklmnpqrstvwxyz]{5,}/i.test(trimmed) || /(.)\1{2,}/i.test(trimmed) || trimmed.split(/[\s'-]+/).some(w => w.length > 20)) {
                        return 'Please only enter a valid full name.';
                      }
                      const nameRegex = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;
                      return nameRegex.test(trimmed) || 'Please only enter a valid full name.';
                    }
                  })} 
                  className="input-field w-full" 
                />
                {errors.lastName && <span className="text-xs text-red-400 mt-1">{errors.lastName.message as string}</span>}
              </div>
            </React.Fragment>
          );
        } else {
          return (
            <React.Fragment key="name_fl">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700">First Name {isRequired && '*'}</label>
                <input 
                  type="text" 
                  {...register('firstName', { 
                    required: isRequired ? 'First Name is required.' : false,
                    validate: (value: string) => {
                      if (isRequired && !value) return 'First Name is required.';
                      if (!value) return true;
                      const trimmed = value.trim();
                      if (trimmed.length < 2 || trimmed.length > 50) {
                        return 'Please only enter a valid full name.';
                      }
                      if (/[bcdfghjklmnpqrstvwxyz]{5,}/i.test(trimmed) || /(.)\1{2,}/i.test(trimmed) || trimmed.split(/[\s'-]+/).some(w => w.length > 20)) {
                        return 'Please only enter a valid full name.';
                      }
                      const nameRegex = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;
                      return nameRegex.test(trimmed) || 'Please only enter a valid full name.';
                    }
                  })} 
                  className="input-field w-full" 
                />
                {errors.firstName && <span className="text-xs text-red-400 mt-1">{errors.firstName.message as string}</span>}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700">Last Name {isRequired && '*'}</label>
                <input 
                  type="text" 
                  {...register('lastName', { 
                    required: isRequired ? 'Last Name is required.' : false,
                    validate: (value: string) => {
                      if (isRequired && !value) return 'Last Name is required.';
                      if (!value) return true;
                      const trimmed = value.trim();
                      if (trimmed.length < 2 || trimmed.length > 50) {
                        return 'Please only enter a valid full name.';
                      }
                      if (/[bcdfghjklmnpqrstvwxyz]{5,}/i.test(trimmed) || /(.)\1{2,}/i.test(trimmed) || trimmed.split(/[\s'-]+/).some(w => w.length > 20)) {
                        return 'Please only enter a valid full name.';
                      }
                      const nameRegex = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;
                      return nameRegex.test(trimmed) || 'Please only enter a valid full name.';
                    }
                  })} 
                  className="input-field w-full" 
                />
                {errors.lastName && <span className="text-xs text-red-400 mt-1">{errors.lastName.message as string}</span>}
              </div>
            </React.Fragment>
          );
        }
      }

      if (field.key === 'address') {
        return (
          <div key="address" className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1.5 text-slate-700">Current Address {isRequired && '*'}</label>
            <textarea {...register('currentAddress', { required: isRequired ? 'Required' : false })} rows={3} className="input-field w-full" />
            {errors.currentAddress && <span className="text-xs text-red-400 mt-1">{errors.currentAddress.message as string}</span>}
          </div>
        );
      }

      if (field.key === 'gender') {
        return (
          <div key="gender">
            <label className="block text-xs font-semibold mb-1.5 text-slate-700">Gender {isRequired && '*'}</label>
            <select {...register('gender', { required: isRequired ? 'Required' : false })} className="input-field w-full">
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
            {errors.gender && <span className="text-xs text-red-400 mt-1">{errors.gender.message as string}</span>}
          </div>
        );
      }

      if (field.key === 'maritalStatus' || field.key === 'marital_status') {
        return (
          <div key={field.key}>
            <label className="block text-xs font-semibold mb-1.5 text-slate-700">Marital Status {isRequired && '*'}</label>
            <select {...register(field.key, { required: isRequired ? 'Required' : false })} className="input-field w-full">
              <option value="">Select status</option>
              <option value="Single">Single</option>
              <option value="Married">Married</option>
              <option value="other">other</option>
            </select>
            {errors[field.key] && <span className="text-xs text-red-400 mt-1">{(errors[field.key] as any).message}</span>}
          </div>
        );
      }

      if (field.key === 'bloodGroup' || field.key === 'blood_group') {
        return (
          <div key={field.key}>
            <label className="block text-xs font-semibold mb-1.5 text-slate-700">Blood Group {isRequired && '*'}</label>
            <select {...register(field.key, { required: isRequired ? 'Required' : false })} className="input-field w-full">
              <option value="">Select blood group</option>
              <option value="A+">A+</option>
              <option value="B+">B+</option>
              <option value="o+">o+</option>
              <option value="AB+">AB+</option>
            </select>
            {errors[field.key] && <span className="text-xs text-red-400 mt-1">{(errors[field.key] as any).message}</span>}
          </div>
        );
      }

      const formKey = field.key === 'mobile' ? 'phone' : field.key;
      const isFile = field.type === 'file';
      const isSelect = field.type === 'select';
      const isDate = field.type === 'date' || field.key === 'dob';
      const isNumber = field.type === 'number';

      const validationRules: any = {
        required: isRequired ? `${field.label || field.key} is required.` : false
      };

      if (formKey === 'phone') {
        validationRules.validate = (value: string) => {
          if (isRequired && !value) return 'Mobile Number is required.';
          if (!value) return true;
          const mobileRegex = /^[6-9]\d{9}$/;
          return mobileRegex.test(value) || 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
        };
      } else if (formKey === 'email') {
        validationRules.validate = (value: string) => {
          if (isRequired && !value) return 'Email Address is required.';
          if (!value) return true;
          const trimmed = value.trim();
          const emailRegex = /^[A-Za-z0-9._%+-]+@gmail\.com$/i;
          return emailRegex.test(trimmed) || 'Please enter a valid Gmail address (example@gmail.com).';
        };
      }

      return (
        <div key={field.key} className="flex flex-col">
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">
            {field.label || field.key} {isRequired && '*'}
          </label>

          {isFile ? (() => {
            const fileVal = watch(formKey);
            return (
              <div>
                <input 
                  type="hidden" 
                  {...register(formKey, validationRules)} 
                />
                {fileVal ? (
                  <div className="flex items-center gap-3 p-2 border border-[#E2E8F0] rounded-xl bg-emerald-50/50 h-10">
                    <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                    <span className="text-xs text-slate-700 truncate max-w-[150px]">Uploaded</span>
                    <button
                      type="button"
                      onClick={() => setActiveUploadDoc({ key: formKey, label: field.label || field.key })}
                      className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] ml-auto cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveUploadDoc({ key: formKey, label: field.label || field.key })}
                    className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-[#E2E8F0] text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors w-full cursor-pointer h-10"
                  >
                    <Upload size={12} /> Click to upload
                  </button>
                )}
              </div>
            );
          })() : isSelect ? (
            <select 
              {...register(formKey, validationRules)} 
              className="input-field w-full"
            >
              <option value="">Select {field.label || field.key}</option>
              {field.selectOptions?.map((opt: string) => (
                <option key={opt} value={opt}>{opt}</option>
              )) || (field.options?.map((opt: string) => (
                <option key={opt} value={opt}>{opt}</option>
              )))}
            </select>
          ) : (
            <input 
              type={isDate ? 'date' : isNumber ? 'number' : 'text'} 
              {...register(formKey, validationRules)} 
              className="input-field w-full"
              placeholder={`Enter ${field.label || field.key}`}
            />
          )}
          {errors[formKey] && (
            <span className="text-xs text-red-400 mt-1">{(errors[formKey] as any).message}</span>
          )}
        </div>
      );
    });
  };

  const getEmploymentFields = () => {
    let fields = [];
    if (!config?.configJson?.fields) {
      fields = [
        { key: 'clientId', label: 'Client Partner', enabled: true, required: true },
        { key: 'unit', label: 'Unit / Plant', enabled: true, required: true },
        { key: 'joinDate', label: 'Joining Date', enabled: true, required: true, type: 'date' },
        { key: 'employmentType', label: 'Employment Type', enabled: true, required: true, type: 'select', selectOptions: ['Full Time', 'Part Time', 'Contract', 'Intern'] },
        { key: 'scheme', label: 'Scheme', enabled: true, required: true, type: 'select', selectOptions: ['B.Voc / D.Voc', 'NAPS', 'NATS', 'General Staffing'] }
      ];
    } else {
      fields = [...config.configJson.fields.filter((f: any) => f.enabled && f.sectionId === 'EMPLOYMENT')];
    }
    fields.push({ key: 'attendanceSource', label: 'Attendance Source', enabled: true, required: true, type: 'select', selectOptions: ['INTERNAL', 'CLIENT_UPLOAD'] });
    return fields;
  };

  const renderEmploymentFields = () => {
    const fields = getEmploymentFields();
    return fields.map((field: any) => {
      const isRequired = field.required;
      
      if (field.key === 'clientId') {
        return (
          <div key="clientId">
            <label className="block text-xs font-semibold mb-1.5 text-slate-750">Client Partner {isRequired && '*'}</label>
            {user?.assignedClientId ? (
              <div className="input-field w-full bg-slate-50 text-slate-700 py-2.5 px-3 border border-slate-200 rounded-md">
                {clients.find(c => c.id === user.assignedClientId)?.clientName || user.clientContext?.clientName || 'CNH'}
                <input type="hidden" value={user.assignedClientId} {...register('clientId', { required: isRequired ? 'Required' : false })} />
              </div>
            ) : (
              <select {...register('clientId', { required: isRequired ? 'Required' : false })} className="input-field w-full">
                <option value="">Select Client</option>
                <option value="internal">Internal (HQ)</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.clientName}</option>)}
              </select>
            )}
            {errors.clientId && <span className="text-xs text-red-400 mt-1">{errors.clientId.message as string}</span>}
          </div>
        );
      }

      if (field.key === 'unit') {
        if (!watchedClientId || !clients.find(c => c.id === watchedClientId)?.units?.length) return null;
        return (
          <div key="unit">
            <label className="block text-xs font-semibold mb-1.5 text-slate-700">Unit / Plant {isRequired && '*'}</label>
            <select {...register('unit', { required: isRequired ? 'Required' : false })} className="input-field w-full">
              <option value="">Select Unit</option>
              {clients.find(c => c.id === watchedClientId)?.units?.map((u, i) => (
                <option key={i} value={u}>{u}</option>
              ))}
            </select>
            {errors.unit && <span className="text-xs text-red-400 mt-1">{errors.unit.message as string}</span>}
          </div>
        );
      }

      if (field.key === 'joinDate') {
        return (
          <div key="joinDate">
            <label className="block text-xs font-semibold mb-1.5 text-slate-700">Joining Date {isRequired && '*'}</label>
            <input type="date" {...register('joinDate', { required: isRequired ? 'Required' : false })} className="input-field w-full" />
            {errors.joinDate && <span className="text-xs text-red-400 mt-1">{errors.joinDate.message as string}</span>}
          </div>
        );
      }

      if (field.key === 'employmentType') {
        return (
          <div key="employmentType">
            <label className="block text-xs font-semibold mb-1.5 text-slate-700">Employment Type {isRequired && '*'}</label>
            <select {...register('employmentType', { required: isRequired ? 'Required' : false })} className="input-field w-full">
              <option value="full-time">Full Time</option>
              <option value="part-time">Part Time</option>
              <option value="contract">Contract</option>
              <option value="intern">Intern</option>
              <option value="consultant">Consultant</option>
              <option value="freelancer">Freelancer</option>
            </select>
            {errors.employmentType && <span className="text-xs text-red-400 mt-1">{errors.employmentType.message as string}</span>}
          </div>
        );
      }

      if (field.key === 'scheme') {
        return (
          <React.Fragment key="scheme_block">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-700">Scheme {isRequired && '*'}</label>
              <select {...register('scheme', { required: isRequired ? 'Required' : false })} className="input-field w-full">
                <option value="">Select Scheme</option>
                <option value="B.Voc / D.Voc">B.Voc / D.Voc</option>
                <option value="NAPS">NAPS</option>
                <option value="NATS">NATS</option>
                <option value="General Staffing">General Staffing</option>
              </select>
              {errors.scheme && <span className="text-xs text-red-400 mt-1">{errors.scheme.message as string}</span>}
            </div>

            {watchedScheme === 'B.Voc / D.Voc' && (
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700">Enrollment ID *</label>
                <input 
                  type="text" 
                  {...register('enrollmentId', {
                    required: 'Please enter a valid Enrollment ID.',
                    validate: (value: string) => {
                      if (!value) return 'Please enter a valid Enrollment ID.';
                      const enrollmentRegex = /^[A-Za-z0-9-_]{3,50}$/;
                      return enrollmentRegex.test(value) || 'Please enter a valid Enrollment ID.';
                    }
                  })} 
                  className="input-field w-full" 
                />
                {errors.enrollmentId && <span className="text-xs text-red-400 mt-1">{errors.enrollmentId.message as string}</span>}
              </div>
            )}

            {watchedScheme && ['NAPS', 'NATS'].includes(watchedScheme) && (
              <React.Fragment key="naps_nats_ids">
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-700">Apprentice ID</label>
                  <input type="text" {...register('apprenticeId')} className="input-field w-full" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-700">Contract ID</label>
                  <input type="text" {...register('contractId')} className="input-field w-full" />
                </div>
              </React.Fragment>
            )}

            {watchedScheme === 'General Staffing' && (
              <React.Fragment key="general_staffing_ids">
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-700">ESIC</label>
                  <input type="text" {...register('esicNumber')} className="input-field w-full" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-700">UAN</label>
                  <input type="text" {...register('uanNumber')} className="input-field w-full" />
                </div>
              </React.Fragment>
            )}
          </React.Fragment>
        );
      }

      if (field.key === 'attendanceSource') {
        return (
          <div key="attendanceSource" className="flex flex-col">
            <label className="block text-xs font-semibold mb-1.5 text-slate-700">Attendance Source {isRequired && '*'}</label>
            <select {...register('attendanceSource', { required: isRequired ? 'Required' : false })} className="input-field w-full">
              <option value="INTERNAL">Internal Employees (HRMS Portal Check-in/Out)</option>
              <option value="CLIENT_UPLOAD">Client-Deployed Employees (Excel Upload Import)</option>
            </select>
            {errors.attendanceSource && <span className="text-xs text-red-400 mt-1">{errors.attendanceSource.message as string}</span>}
          </div>
        );
      }

      // Render custom field if added to EMPLOYMENT section
      const isFile = field.type === 'file';
      const isSelect = field.type === 'select';
      const isDate = field.type === 'date';
      const isNumber = field.type === 'number';

      return (
        <div key={field.key} className="flex flex-col">
          <label className="block text-xs font-semibold mb-1.5 text-slate-700">
            {field.label || field.key} {isRequired && '*'}
          </label>

          {isFile ? (() => {
            const fileVal = watch(field.key);
            return (
              <div>
                <input 
                  type="hidden" 
                  {...register(field.key, { required: isRequired ? 'Required' : false })} 
                />
                {fileVal ? (
                  <div className="flex items-center gap-3 p-2 border border-[#E2E8F0] rounded-xl bg-emerald-50/50 h-10">
                    <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                    <span className="text-xs text-slate-700 truncate max-w-[150px]">Uploaded</span>
                    <button
                      type="button"
                      onClick={() => setActiveUploadDoc({ key: field.key, label: field.label || field.key })}
                      className="text-xs font-bold text-[#4F46E5] hover:text-[#4338CA] ml-auto cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveUploadDoc({ key: field.key, label: field.label || field.key })}
                    className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-[#E2E8F0] text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors w-full cursor-pointer h-10"
                  >
                    <Upload size={12} /> Click to upload
                  </button>
                )}
              </div>
            );
          })() : isSelect ? (
            <select 
              {...register(field.key, { required: isRequired ? 'Required' : false })} 
              className="input-field w-full"
            >
              <option value="">Select {field.label || field.key}</option>
              {field.selectOptions?.map((opt: string) => (
                <option key={opt} value={opt}>{opt}</option>
              )) || (field.options?.map((opt: string) => (
                <option key={opt} value={opt}>{opt}</option>
              )))}
            </select>
          ) : (
            <input 
              type={isDate ? 'date' : isNumber ? 'number' : 'text'} 
              {...register(field.key, { required: isRequired ? 'Required' : false })} 
              className="input-field w-full"
              placeholder={`Enter ${field.label || field.key}`}
            />
          )}
          {errors[field.key] && (
            <span className="text-xs text-red-400 mt-1">{(errors[field.key] as any).message}</span>
          )}
        </div>
      );
    });
  };

  // Stepper Fields Validation Mapper
  const getFieldsForStep = (stepNumber: number): string[] => {
    const sectionId = dynamicSteps[stepNumber - 1]?.sectionId;
    switch (sectionId) {
      case 'PERSONAL':
        {
          const fieldsToValidate: string[] = [];
          getPersonalFields().forEach(f => {
            if (f.key === 'name') {
              if (f.format === 'full_name') {
                fieldsToValidate.push('fullName');
              } else {
                fieldsToValidate.push('firstName');
                fieldsToValidate.push('lastName');
              }
            } else if (f.key === 'mobile') {
              fieldsToValidate.push('phone');
            } else if (f.key === 'address') {
              fieldsToValidate.push('currentAddress');
            } else {
              fieldsToValidate.push(f.key);
            }
          });
          return fieldsToValidate;
        }
      case 'EMPLOYMENT':
        {
          const fieldsToValidate: string[] = [];
          getEmploymentFields().forEach(f => {
            fieldsToValidate.push(f.key);
          });
          // Also validate optional scheme sub-fields if active
          if (watchedScheme === 'B.Voc / D.Voc') fieldsToValidate.push('enrollmentId');
          if (watchedScheme && ['NAPS', 'NATS'].includes(watchedScheme)) {
            fieldsToValidate.push('apprenticeId');
            fieldsToValidate.push('contractId');
          }
          if (watchedScheme === 'General Staffing') {
            fieldsToValidate.push('esicNumber');
            fieldsToValidate.push('uanNumber');
          }
          return fieldsToValidate;
        }
      case 'AADHAAR':
        {
          const f: string[] = [];
          if (getFieldConfig('aadhaarNumber').required) f.push('aadhaarNumber');
          if (getFieldConfig('doc_aadhaar').required) f.push('doc_aadhaar');
          return f;
        }
      case 'PAN':
        {
          const f: string[] = [];
          if (getFieldConfig('panNumber').required) f.push('panNumber');
          if (getFieldConfig('doc_pan').required) f.push('doc_pan');
          return f;
        }
      case 'EDUCATION':
        {
          const configFormat = getFieldConfig('educationQualification').format;
          const activeQuals = configFormat ? configFormat.split(',').map((x: string) => x.trim()).filter(Boolean) : ['Below 10th', '10th', '12th', 'ITI', 'Diploma', 'Graduate', 'Post Graduate'];
          const fieldsToValidate: string[] = [];
          activeQuals.forEach(qual => {
            if (isFieldVisibleForQual('educationBoard', qual)) fieldsToValidate.push(`educationBoard_${qual}`);
            if (isFieldVisibleForQual('educationPassingYear', qual)) fieldsToValidate.push(`educationPassingYear_${qual}`);
            if (isFieldVisibleForQual('educationPercentage', qual)) fieldsToValidate.push(`educationPercentage_${qual}`);
            if (isFieldVisibleForQual('educationDoc', qual)) fieldsToValidate.push(`educationDoc_${qual}`);
          });
          return [...fieldsToValidate, ...getCustomFieldKeysForStep(3)];
        }
      case 'ADDRESS':
        {
          const fieldsToValidate: string[] = [];
          const isCurrentEnabled = getFieldConfig('current_address').enabled;
          const isCurrentRequired = getFieldConfig('current_address').required;
          const isPermanentEnabled = getFieldConfig('permanent_address').enabled;
          const isPermanentRequired = getFieldConfig('permanent_address').required;

          if (isCurrentEnabled && isCurrentRequired) {
            fieldsToValidate.push('currentAddressLine1', 'city', 'state', 'district', 'pincode');
          }
          if (isPermanentEnabled && isPermanentRequired && !watchedSameAsCurrent) {
            fieldsToValidate.push('permanentAddressLine1', 'permanentCity', 'permanentState', 'permanentDistrict', 'permanentPincode');
          }
          return [...fieldsToValidate, ...getCustomFieldKeysForStep(4)];
        }
      case 'EMERGENCY':
        return ['emergencyName', 'emergencyRelationship', 'emergencyMobile', ...getCustomFieldKeysForStep(5)];
      case 'BANK':
        return ['bankAccountHolderName', 'bankAccountNumber', 'bankName', 'bankIfscCode', ...getCustomFieldKeysForStep(6)];
      case 'ADDITIONAL':
        return ['doc_aadhaar', 'doc_pan', 'doc_photo', ...getCustomFieldKeysForStep(7)];
      default:
        return [];
    }
  };

  const handleStepClick = async (targetStep: number) => {
    // If navigating backward, allow without validation
    if (targetStep < step) {
      setStep(targetStep);
      return;
    }

    // Validate active step fields before moving forward
    const fieldsToValidate = getFieldsForStep(step);
    const valid = await trigger(fieldsToValidate as any);
    if (valid) {
      setStep(targetStep);
    } else {
      addToast({
        title: 'Validation Failed',
        description: 'Please correct the errors in the current section before proceeding.',
        variant: 'error',
      });
    }
  };

  const handleNextStep = async () => {
    const fieldsToValidate = getFieldsForStep(step);
    const valid = await trigger(fieldsToValidate as any);
    if (valid) {
      setStep((s) => Math.min(s + 1, maxStep));
    }
  };

  const handleQuickSubmit = async () => {
    try {
      const step1Fields = getFieldsForStep(1);
      const step2Fields = getFieldsForStep(2);
      const fieldsToValidate = [...step1Fields, ...step2Fields];
      
      const valid = await trigger(fieldsToValidate as any);
      if (valid) {
        const currentValues = methods.getValues();
        await onSubmit(currentValues);
      } else {
        addToast({
          title: 'Validation Failed',
          description: 'Please fill in all required fields for Personal Information and Employment Information.',
          variant: 'error',
        });
      }
    } catch (err) {
      console.error('Error during quick submit:', err);
    }
  };

  const getReviewValue = (key: string, format?: string) => {
    const formKey = key === 'mobile' ? 'phone' : key;
    if (formKey === 'name') {
      const layout = format || 'first_last';
      if (layout === 'full_name') {
        return watch('fullName') || 'N/A';
      }
      return `${watch('firstName') || ''} ${watch('lastName') || ''}`.trim() || 'N/A';
    }
    if (formKey === 'clientId') {
      return selectedClientName;
    }
    const val = watch(formKey);
    if (val === undefined || val === null || val === '') return 'N/A';
    if (typeof val === 'string' && (val.startsWith('data:') || val.startsWith('http') || val.length > 200)) {
      return 'Uploaded';
    }
    return String(val);
  };

  const getReviewEmploymentFields = () => {
    const fields = [...getEmploymentFields()];
    if (watchedScheme === 'B.Voc / D.Voc') {
      fields.push({ key: 'enrollmentId', label: 'Enrollment ID', enabled: true });
    }
    if (watchedScheme && ['NAPS', 'NATS'].includes(watchedScheme)) {
      fields.push({ key: 'apprenticeId', label: 'Apprentice ID', enabled: true });
      fields.push({ key: 'contractId', label: 'Contract ID', enabled: true });
    }
    return fields;
  };

  const handleUploadSuccess = (key: string, fileData: string) => {
    setValue(key as any, fileData);
    addToast({
      title: 'File Uploaded',
      description: 'Document successfully saved in the wizard session.',
      variant: 'success',
    });
  };

  const onSubmit = async (data: any) => {
    let employeeCreated = false;
    try {
      setLoading(true);
      const clientObj = clients.find((c) => c.id === data.clientId);

      const configFormat = getFieldConfig('educationQualification').format;
      const activeQuals = configFormat ? configFormat.split(',').map((x: string) => x.trim()).filter(Boolean) : ['Below 10th', '10th', '12th', 'ITI', 'Diploma', 'Graduate', 'Post Graduate'];

      const educationList = activeQuals.map(qual => ({
        qualification: qual,
        board: data[`educationBoard_${qual}`] || '',
        passingYear: data[`educationPassingYear_${qual}`] || '',
        percentage: data[`educationPercentage_${qual}`] || '',
        doc: data[`educationDoc_${qual}`] || '',
      }));

      const highestQualEntry = educationList[educationList.length - 1] || {};

      // Extract custom fields (keys that are not part of standard schema)
      const standardKeys = new Set([
        'firstName', 'lastName', 'email', 'phone', 'joinDate', 'employmentType', 'scheme', 'enrollmentId',
        'pfEnabled', 'esicEnabled', 'gender', 'dob', 'city', 'clientId', 'unit', 'maritalStatus', 'bloodGroup',
        'fatherName', 'motherName', 'spouseName', 'panNumber', 'aadhaarNumber', 'uanNumber', 'currentAddress',
        'permanentAddress', 'state', 'country', 'pincode', 'emergencyName', 'emergencyRelationship', 'emergencyMobile',
        'bankAccountHolderName', 'bankAccountNumber', 'bankName', 'bankIfscCode', 'bankBranch',
        'doc_aadhaar', 'doc_pan', 'doc_photo', 'doc_driving_license', 'doc_resume', 'doc_other', 'doc_bank', 'doc_education',
        'apprenticeId', 'contractId', 'esicNumber',
        'sameAsCurrent', 'attendanceSource',
        'currentAddressLine1', 'currentAddressLine2', 'currentLandmark', 'currentDistrict', 'currentCountry',
        'permanentAddressLine1', 'permanentAddressLine2', 'permanentLandmark', 'permanentDistrict', 'permanentCountry', 'permanentCity', 'permanentState', 'permanentPincode'
      ]);

      const extraCustomFields: Record<string, any> = {};
      Object.keys(data).forEach(key => {
        if (!standardKeys.has(key) && !key.startsWith('educationBoard_') && !key.startsWith('educationPassingYear_') && !key.startsWith('educationPercentage_') && !key.startsWith('educationDoc_')) {
          extraCustomFields[key] = data[key];
        }
      });

      const currentAddressParts = [
        data.currentAddressLine1,
        data.currentAddressLine2,
        data.currentLandmark,
        data.currentDistrict,
      ].filter(Boolean);
      const currentAddress = currentAddressParts.length
        ? [...currentAddressParts, data.currentCountry].filter(Boolean).join(', ')
        : data.currentAddress || '';

      const payload = {
        employeeCode: data.employee_code || data.employeeCode || '',
        firstName: data.firstName || data.fullName?.split(' ')[0] || '',
        lastName: data.lastName || data.fullName?.split(' ').slice(1).join(' ') || '',
        email: data.email || data.personal_email || '',
        phone: data.phone || data.mobile || '',
        joinDate: data.joinDate,
        employmentType: data.employmentType?.toUpperCase().replace(/[-\s]+/g, '_'),
        scheme: data.scheme,
        enrollmentId: data.enrollmentId,
        pfEnabled: data.pfEnabled,
        esicEnabled: data.esicEnabled,
        salary: 0,
        gender: data.gender,
        dob: data.dob,
        location: data.city || '',
        client: isInternal ? 'Internal (HQ)' : clientObj?.clientName || 'Internal',
        clientId: isInternal ? null : data.clientId,
        unit: data.unit,
        attendanceSource: data.attendanceSource || 'INTERNAL',
        currentAddress,
        permanentAddress: [data.permanentAddressLine1, data.permanentAddressLine2, data.permanentLandmark, data.permanentDistrict, data.permanentCountry].filter(Boolean).join(', '),
        city: data.city,
        state: data.state,
        country: data.currentCountry || 'India',
        pincode: data.pincode,
        sameAsCurrent: data.sameAsCurrent,
        educationQualification: highestQualEntry.qualification || '',
        educationBoard: highestQualEntry.board || '',
        educationPassingYear: highestQualEntry.passingYear || '',
        educationPercentage: highestQualEntry.percentage || '',
        customFields: {
          fatherName: data.fatherName,
          motherName: data.motherName,
          spouseName: data.spouseName,
          maritalStatus: data.maritalStatus,
          bloodGroup: data.bloodGroup,
          panNumber: data.panNumber,
          aadhaarNumber: data.aadhaarNumber,
          uanNumber: data.uanNumber,
          apprenticeId: data.apprenticeId,
          contractId: data.contractId,
          esicNumber: data.esicNumber,
          education: educationList,
          address: {
            current: currentAddress,
            currentAddressLine1: data.currentAddressLine1,
            currentAddressLine2: data.currentAddressLine2,
            currentLandmark: data.currentLandmark,
            currentDistrict: data.currentDistrict,
            currentCountry: data.currentCountry,
            city: data.city,
            state: data.state,
            pincode: data.pincode,
            permanent: [data.permanentAddressLine1, data.permanentAddressLine2, data.permanentLandmark, data.permanentDistrict, data.permanentCountry].filter(Boolean).join(', '),
            permanentAddressLine1: data.permanentAddressLine1,
            permanentAddressLine2: data.permanentAddressLine2,
            permanentLandmark: data.permanentLandmark,
            permanentDistrict: data.permanentDistrict,
            permanentCountry: data.permanentCountry,
            permanentCity: data.permanentCity,
            permanentState: data.permanentState,
            permanentPincode: data.permanentPincode,
          },
          sameAsCurrent: data.sameAsCurrent,
          emergency: {
            name: data.emergencyName,
            relationship: data.emergencyRelationship,
            mobile: data.emergencyMobile,
          },
          bank: {
            accountHolderName: data.bankAccountHolderName,
            accountNumber: data.bankAccountNumber,
            bankName: data.bankName,
            ifsc: data.bankIfscCode,
            branch: data.bankBranch,
          },
          documents: {
            doc_aadhaar: data.doc_aadhaar,
            doc_pan: data.doc_pan,
            doc_photo: data.doc_photo,
            doc_driving_license: data.doc_driving_license,
            doc_resume: data.doc_resume,
            doc_other: data.doc_other,
            doc_education: highestQualEntry.doc || '',
          },
          ...extraCustomFields,
        },
      };

      if (isEditMode && employeeId) {
        await employeeService.update(employeeId, payload);
        if (isCompletingPendingInvite || initialData?.status === 'inactive') {
          const invitationResult = await employeeService.submitForApproval(employeeId);
          if (invitationResult.invitationEmailSent === true) {
            const description = invitationResult.invitationTrackingError
              ? `Employee updated and invitation email sent successfully. Invitation status could not be recorded: ${invitationResult.invitationTrackingError}`
              : 'Employee updated and invitation email sent successfully';
            addToast({ title: 'Employee Updated', description, variant: 'success' });
          } else {
            addToast({
              title: 'Employee Updated, Invitation Not Sent',
              description: invitationResult.invitationError || 'The employee record was saved, but the invitation email was not sent.',
              variant: 'error',
            });
          }
          navigate('/employees');
        } else {
          addToast({ title: 'Employee Updated', description: 'Changes successfully saved.', variant: 'success' });
          navigate(`/employees/${employeeId}`);
        }
      } else {
        const emp = await employeeService.create(payload);
        employeeCreated = true;
        const invitationResult = await employeeService.submitForApproval(emp.id);
        if (invitationResult.invitationEmailSent === true) {
          const description = invitationResult.invitationTrackingError
            ? `Employee created and invitation email sent successfully. Invitation status could not be recorded: ${invitationResult.invitationTrackingError}`
            : 'Employee created and invitation email sent successfully';
          addToast({ title: 'Employee Created', description, variant: 'success' });
        } else {
          addToast({
            title: 'Employee Created, Invitation Not Sent',
            description: invitationResult.invitationError || 'The employee record was saved, but the invitation email was not sent.',
            variant: 'error',
          });
        }
        navigate('/employees');
      }
    } catch (err: any) {
      console.error(err);
      const errMsg = err.response?.data?.message || err.message || 'Could not complete save operation.';
      addToast({
        title: employeeCreated ? 'Employee Created, Submission Incomplete' : 'Submission Failed',
        description: employeeCreated ? `The employee record was saved, but the invitation step failed: ${errMsg}` : errMsg,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const selectedClientName = clients.find((c) => c.id === watchedClientId)?.clientName || 'None';

  return (
    <div className="flex flex-col lg:flex-row gap-6 employee-wizard-container">
      {/* Sidebar Navigation */}
      <div className="w-full lg:w-80 shrink-0 flex flex-col gap-3">
        <div className="glass-card p-4 flex flex-col gap-2">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 px-1">Onboarding Steps</h4>
          {dynamicSteps.map((s) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isCompleted = step > s.id;

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepClick(s.id)}
                disabled={loading}
                aria-current={isActive ? 'step' : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isActive
                    ? 'bg-indigo-600 border-indigo-600 text-white font-bold'
                    : isCompleted
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                    : 'bg-transparent border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : isCompleted
                      ? 'bg-emerald-100 dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300'
                  }`}
                >
                  {'✓'}
                </div>
                <span className="text-xs">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Content Panel */}
      <div className="flex-1 flex flex-col gap-6">
        <FormProvider {...methods}>
          <form onSubmit={handleSubmit(onSubmit)}>
            {/* Step Card */}
            <div className="glass-card p-6">
              {/* Personal Information */}
              {currentSectionId === 'PERSONAL' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Personal Information</h3>
                    <p className="text-xs text-[#64748B]">Please enter employee personal details</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderPersonalFields()}
                  </div>
                </div>
              )}

              {/* Employment Information */}
              {currentSectionId === 'EMPLOYMENT' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Employment Information</h3>
                    <p className="text-xs text-[#64748B]">Job-related information and plant/unit assignment</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {renderEmploymentFields()}
                  </div>
                </div>
              )}

              {/* Aadhaar Card Verification */}
              {currentSectionId === 'AADHAAR' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Aadhaar Card Verification</h3>
                    <p className="text-xs text-[#64748B]">Enter Aadhaar number and upload the document</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {getSectionFieldsOrdered('AADHAAR').map(f => renderField(f))}
                  </div>
                </div>
              )}

              {/* PAN Card Verification */}
              {currentSectionId === 'PAN' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">PAN Card Verification</h3>
                    <p className="text-xs text-[#64748B]">Enter PAN number and upload the document</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {getSectionFieldsOrdered('PAN').map(f => renderField(f))}
                  </div>
                </div>
              )}

              {/* Educational Details */}
              {currentSectionId === 'EDUCATION' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Educational Details</h3>
                    <p className="text-xs text-[#64748B]">Academic qualifications and certificates</p>
                  </div>
                  
                  <div className="space-y-6">
                    {(() => {
                      const configFormat = getFieldConfig('educationQualification').format;
                      const activeQuals = configFormat ? configFormat.split(',').map((x: string) => x.trim()).filter(Boolean) : ['Below 10th', '10th', '12th', 'ITI', 'Diploma', 'Graduate', 'Post Graduate'];
                      const orderedEduFields = getEducationFieldsOrdered();

                      return activeQuals.map((qual) => {
                        return (
                          <div key={qual} className="p-5 rounded-2xl border border-[#E2E8F0] bg-slate-50/50 space-y-4">
                            <h4 className="text-xs font-bold text-[#4F46E5] uppercase tracking-wider">{qual} Details</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                              {orderedEduFields.map(f => renderEducationFieldForQual(f, qual))}
                            </div>
                          </div>
                        );
                      });
                    })()}
                    {renderCustomFieldsForSections(['EDUCATION'])}
                  </div>
                </div>
              )}
              {currentSectionId === 'ADDRESS' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Address Details</h3>
                    <p className="text-xs text-[#64748B]">Present and permanent residential addresses</p>
                  </div>
                  <div className="flex flex-col gap-6">
                    {(
                      getFieldConfig('currentAddressLine1').enabled ||
                      getFieldConfig('currentAddressLine2').enabled ||
                      getFieldConfig('currentLandmark').enabled ||
                      getFieldConfig('state').enabled ||
                      getFieldConfig('district').enabled ||
                      getFieldConfig('city').enabled ||
                      getFieldConfig('currentCountry').enabled ||
                      getFieldConfig('pincode').enabled
                    ) && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Current Address Card */}
                        {(
                          getFieldConfig('currentAddressLine1').enabled ||
                          getFieldConfig('currentAddressLine2').enabled ||
                          getFieldConfig('currentLandmark').enabled ||
                          getFieldConfig('state').enabled ||
                          getFieldConfig('district').enabled ||
                          getFieldConfig('city').enabled ||
                          getFieldConfig('currentCountry').enabled ||
                          getFieldConfig('pincode').enabled
                        ) && (
                          <div className="border border-[#E2E8F0] rounded-2xl p-5 bg-slate-50/20 flex flex-col gap-4">
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Current Address</h4>
                            {/* Unconditionally render Address Line 1 / Address Input at the top */}
                            {renderField({
                              key: 'currentAddressLine1',
                              label: 'Current Address - Address',
                              enabled: true,
                              required: getFieldConfig('currentAddressLine1').required
                            })}
                            {getSectionFieldsOrdered('ADDRESS')
                              .filter((f: any) => [
                                'currentAddressLine2', 'addressLine2',
                                'currentLandmark', 'landmark',
                                'state', 'currentstate',
                                'district', 'currentdistrict',
                                'city', 'currentcity',
                                'currentCountry', 'country',
                                'pincode'
                              ].includes(f.key))
                              .map(f => {
                                // Standardize keys to current address keys
                                let currentKey = f.key;
                                if (f.key === 'currentstate' || f.key === 'state') currentKey = 'state';
                                else if (f.key === 'currentdistrict' || f.key === 'district') currentKey = 'district';
                                else if (f.key === 'currentcity' || f.key === 'city') currentKey = 'city';
                                else if (f.key === 'country' || f.key === 'currentCountry') currentKey = 'currentCountry';
                                else if (f.key === 'addressLine2') currentKey = 'currentAddressLine2';
                                else if (f.key === 'landmark') currentKey = 'currentLandmark';

                                return renderField({
                                  ...f,
                                  key: currentKey
                                });
                              })}
                          </div>
                        )}

                        {/* Permanent Address Card */}
                        {(
                          getFieldConfig('currentAddressLine1').enabled ||
                          getFieldConfig('currentAddressLine2').enabled ||
                          getFieldConfig('currentLandmark').enabled ||
                          getFieldConfig('state').enabled ||
                          getFieldConfig('district').enabled ||
                          getFieldConfig('city').enabled ||
                          getFieldConfig('currentCountry').enabled ||
                          getFieldConfig('pincode').enabled
                        ) && (
                          <div className="border border-[#E2E8F0] rounded-2xl p-5 bg-slate-50/20 flex flex-col gap-4">
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Permanent Address</h4>
                              <label className="flex items-center gap-1.5 text-xs text-[#4F46E5] font-semibold cursor-pointer select-none">
                                <input 
                                  type="checkbox" 
                                  {...register('sameAsCurrent')} 
                                  className="w-3.5 h-3.5 rounded border-[#E2E8F0] text-[#4F46E5] focus:ring-[#4F46E5]/20 cursor-pointer"
                                />
                                <span>Same as Current Address</span>
                              </label>
                            </div>
                            {/* Unconditionally render Permanent Address Input at the top */}
                            {renderField({
                              key: 'permanentAddressLine1',
                              label: 'Permanent Address',
                              enabled: true,
                              required: getFieldConfig('permanentAddressLine1').required
                            })}
                            {getSectionFieldsOrdered('ADDRESS')
                              .filter((f: any) => [
                                'currentAddressLine2', 'addressLine2',
                                'currentLandmark', 'landmark',
                                'state', 'currentstate',
                                'district', 'currentdistrict',
                                'city', 'currentcity',
                                'currentCountry', 'country',
                                'pincode'
                              ].includes(f.key))
                              .map(f => {
                                // Map the field key to its permanent counterpart
                                let permKey = f.key;
                                if (f.key === 'currentAddressLine2' || f.key === 'addressLine2') permKey = 'permanentAddressLine2';
                                else if (f.key === 'currentLandmark' || f.key === 'landmark') permKey = 'permanentLandmark';
                                else if (f.key === 'state' || f.key === 'currentstate') permKey = 'permanentState';
                                else if (f.key === 'district' || f.key === 'currentdistrict') permKey = 'permanentDistrict';
                                else if (f.key === 'city' || f.key === 'currentcity') permKey = 'permanentCity';
                                else if (f.key === 'currentCountry' || f.key === 'country') permKey = 'permanentCountry';
                                else if (f.key === 'pincode') permKey = 'permanentPincode';
                                
                                return renderField({
                                  ...f,
                                  key: permKey
                                });
                              })}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                      {renderCustomFieldsForSections(['ADDRESS'])}
                    </div>
                  </div>
                </div>
              )}

              {/* Family / Emergency Contact */}
              {currentSectionId === 'EMERGENCY' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Family & Emergency Contact</h3>
                    <p className="text-xs text-[#64748B]">Contact person details in case of emergency</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {getSectionFieldsOrdered('EMERGENCY').map(f => renderField(f))}
                  </div>
                </div>
              )}

              {/* Bank Details */}
              {currentSectionId === 'BANK' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Bank Details</h3>
                    <p className="text-xs text-[#64748B]">Bank account and salary routing details</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {getSectionFieldsOrdered('BANK').map(f => renderField(f))}
                  </div>
                </div>
              )}

              {/* Document Upload */}
              {currentSectionId === 'ADDITIONAL' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Document Upload</h3>
                    <p className="text-xs text-[#64748B]">Upload employee related documents. Maximum size 5MB per file.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {getSectionFieldsOrdered('ADDITIONAL').map(f => {
                      if (f.key === 'photo') return renderDocCard('doc_photo', 'Passport Size Photo');
                      if (f.key === 'signature') return renderDocCard('doc_other', 'Signature Upload');
                      if (f.key === 'resume') return renderDocCard('doc_resume', 'Detailed Resume');
                      if (f.key === 'driving_license') return renderDocCard('doc_driving_license', 'Driving License');
                      return renderField(f);
                    })}
                  </div>
                </div>
              )}

              {/* Review & Submit */}
              {currentSectionId === 'REVIEW' && (
                <div className="flex flex-col gap-6">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Step {step} — Final Review & Submission</h3>
                    <p className="text-xs text-[#64748B]">Ensure all details are correct before saving</p>
                  </div>

                  <div className="space-y-6">
                    {/* Basic Information Section */}
                    <div className="border border-[#E2E8F0] rounded-xl bg-slate-50 overflow-hidden">
                      <div className="bg-slate-100/80 px-4 py-2.5 border-b border-[#E2E8F0] text-xs font-bold text-[#0F172A]">
                        Basic Information
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs p-4">
                        {getPersonalFields().map((f: any) => (
                          <div key={f.key}>
                            <span className="block text-[#64748B]">{f.label}:</span>
                            <span className="font-bold text-[#0F172A]">{getReviewValue(f.key, f.format)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Employment Details Section */}
                    <div className="border border-[#E2E8F0] rounded-xl bg-slate-50 overflow-hidden">
                      <div className="bg-slate-100/80 px-4 py-2.5 border-b border-[#E2E8F0] text-xs font-bold text-[#0F172A]">
                        Employment Details
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs p-4">
                        {getReviewEmploymentFields().map((f: any) => (
                          <div key={f.key}>
                            <span className="block text-[#64748B]">{f.label}:</span>
                            <span className="font-bold text-[#0F172A]">{getReviewValue(f.key, f.format)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-xs text-emerald-600">
                    ✔ Document checklist and verification metrics ready.
                  </div>
                </div>
              )}
            </div>

            {/* Navigation buttons */}
            <div className="flex justify-between mt-6">
              <button
                type="button"
                onClick={() => step > 1 ? setStep(s => s - 1) : navigate(-1)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
                style={{ background: 'var(--border-color)', color: 'var(--text-secondary)' }}
              >
                <ArrowLeft size={14} /> {step > 1 ? 'Previous' : 'Cancel'}
              </button>

              <div className="flex items-center gap-3">
                {step < maxStep ? (
                  <button
                    key="next-btn"
                    type="button"
                    onClick={handleNextStep}
                    className="btn-primary"
                  >
                    Next Step <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    key="submit-btn"
                    type="submit"
                    disabled={loading}
                    className="btn-primary bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  >
                    {loading ? <Loader2 size={14} className="animate-spin" /> : null}
                    {isCompletingPendingInvite ? 'Add Employee & Send Email' : isEditMode ? 'Save Changes' : isQuickMode ? 'Add Employee & Send Email' : 'Submit to HR Approval Queue'}
                  </button>
                )}
              </div>
            </div>
          </form>
        </FormProvider>
      </div>

      {/* Camera Document Upload Modal */}
      <AnimatePresence>
        {activeUploadDoc && (
          <DocumentUploadModal
            isOpen={!!activeUploadDoc}
            onClose={() => setActiveUploadDoc(null)}
            documentLabel={activeUploadDoc.label}
            documentKey={activeUploadDoc.key}
            onUploadSuccess={handleUploadSuccess}
            initialFile={watch(activeUploadDoc.key as any)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
