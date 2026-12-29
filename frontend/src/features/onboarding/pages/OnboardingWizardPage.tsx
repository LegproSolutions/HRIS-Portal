import { useState, useEffect, useCallback, useRef, Fragment } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Upload,
  CheckCircle2,
  AlertCircle,
  Check,
  Loader2,
  Save,
  FileText,
  ChevronLeft,
  ChevronRight,
  Camera,
  X,
  Clock,
  AlertTriangle,
  Search,
  Users,
} from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/services/api';

// ─────────────────────────────────────────────────────────────────────────────
// HR Onboarding Queue — shown when HR visits /onboarding without a specific ID
// ─────────────────────────────────────────────────────────────────────────────
function HROnboardingQueue() {
  const navigate = useNavigate();
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    async function fetchAll() {
      try {
        setLoading(true);
        const token = useAuthStore.getState().token;
        const res = await fetch('/api/verification/queue', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const json = await res.json();
        if (json.success) {
          setApps(json.data || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, []);

  const STATUS_LABELS: Record<string, string> = {
    DRAFT: 'Draft',
    PENDING_INVITATION: 'Pending Invite',
    SUBMITTED: 'Submitted',
    UNDER_VERIFICATION: 'Under Verification',
    CHANGES_REQUESTED: 'Changes Requested',
    RESUBMITTED: 'Resubmitted',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    HR_ASSISTANCE_REQUIRED: 'Assist Needed',
    HR_COMPLETING: 'HR Completing',
  };

  const STATUS_COLORS: Record<string, string> = {
    DRAFT: 'bg-slate-100 text-slate-600 border-slate-200',
    PENDING_INVITATION: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    SUBMITTED: 'bg-blue-100 text-blue-700 border-blue-200',
    UNDER_VERIFICATION: 'bg-orange-100 text-orange-700 border-orange-200',
    CHANGES_REQUESTED: 'bg-purple-100 text-purple-700 border-purple-200',
    RESUBMITTED: 'bg-teal-100 text-teal-700 border-teal-200',
    APPROVED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    REJECTED: 'bg-red-100 text-red-700 border-red-200',
    HR_ASSISTANCE_REQUIRED: 'bg-amber-100 text-amber-700 border-amber-200',
    HR_COMPLETING: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  };

  const STATUS_TABS = ['ALL', 'DRAFT', 'PENDING_INVITATION', 'HR_ASSISTANCE_REQUIRED', 'HR_COMPLETING', 'SUBMITTED', 'CHANGES_REQUESTED', 'RESUBMITTED', 'APPROVED'];

  const filtered = apps.filter(app => {
    const matchStatus = statusFilter === 'ALL' || app.status === statusFilter;
    const matchSearch = !searchTerm ||
      app.candidateName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.mobile?.includes(searchTerm);
    return matchStatus && matchSearch;
  });

  return (
    <div className="max-w-5xl mx-auto my-6 px-4">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {(() => {
              const u = useAuthStore.getState().user;
              const role = String(u?.role || '');
              const isHr = role === 'hr' || role === 'superadmin' || role === 'HR_ADMIN' || role === 'SUPER_ADMIN';
              return isHr ? 'Onboarding - HR View' : "My Client's Employee Onboarding";
            })()}
          </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Select a candidate to view their form details or complete their onboarding on their behalf.
        </p>
      </div>

      {/* Search */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, mobile..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-transparent"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          />
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-2 flex-wrap mb-4">
        {STATUS_TABS.map(st => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full border transition-all ${
              statusFilter === st
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-indigo-400'
            }`}
          >
            {STATUS_LABELS[st] ?? st}
            {st !== 'ALL' && (
              <span className="ml-1 opacity-70">({apps.filter(a => a.status === st).length})</span>
            )}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-indigo-500" size={32} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <Users size={36} className="mx-auto mb-3 text-slate-400" />
          <p className="text-sm text-slate-500">{(() => { const u = useAuthStore.getState().user; const role = String(u?.role || ''); const isHr = role === 'hr' || role === 'superadmin' || role === 'HR_ADMIN' || role === 'SUPER_ADMIN'; return isHr ? 'No applications found.' : 'No incomplete onboarding found for your client.'; })()}</p>
        </div>
      ) : (
        <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)' }}>
                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-muted)' }}>Candidate</th>
                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-muted)' }}>Contact</th>
                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-muted)' }}>Client</th>
                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-muted)' }}>Status</th>
                <th className="text-left px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-muted)' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((app, i) => (
                <tr
                  key={app.id}
                  className="border-b transition-colors hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 cursor-pointer"
                  style={{ borderColor: 'var(--border-color)' }}
                  onClick={() => navigate(`/onboarding?id=${app.id}&hrMode=true`)}
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>{app.candidateName}</div>
                    <div className="text-[10px] font-mono mt-0.5" style={{ color: 'var(--text-muted)' }}>{app.id.substring(0, 12)}…</div>
                  </td>
                  <td className="px-4 py-3 font-mono" style={{ color: 'var(--text-muted)' }}>
                    <div>{app.email}</div>
                    <div>{app.mobile}</div>
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-primary)' }}>{app.client?.clientName || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLORS[app.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                      {STATUS_LABELS[app.status] ?? app.status}
                    </span>
                    {app.status === 'HR_ASSISTANCE_REQUIRED' && (
                      <div className="text-[10px] text-amber-600 mt-0.5 flex items-center gap-1">
                        <AlertTriangle size={9} /> {app.hrAssistanceReason}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={e => { e.stopPropagation(); navigate(`/onboarding?id=${app.id}&hrMode=true`); }}
                      className="px-3 py-1.5 rounded-lg text-[10px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap"
                    >
                      Open & Complete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}


// Map form-config field keys → document type strings used by upload endpoint
const FILE_DOC_TYPE_MAP: Record<string, string> = {
  aadhaarDoc:           'AADHAAR',
  panDoc:               'PAN',
  bankDoc:              'BANK_PROOF',
  educationDoc:         'EDUCATION_CERTIFICATE',
  photo:                'PHOTO',
  signature:            'SIGNATURE',
  resume:               'RESUME',
};

// Section ID → approval section name used by HR (for status tracking)
const SECTION_STATUS_KEY: Record<string, string> = {
  PERSONAL:   'PERSONAL',
  EMPLOYMENT: 'EMPLOYMENT',
  AADHAAR:    'AADHAAR',
  PAN:        'PAN',
  BANK:       'BANK',
  EDUCATION:  'EDUCATION',
  EMERGENCY:  'EMERGENCY',
  ADDRESS:    'ADDRESS',
  ADDITIONAL: 'DOCUMENTS',
};

/** Fetch form config for a client via the real API (uses auth token) */
async function fetchFormConfig(clientId: string) {
  try {
    const res = await api.get(`/clients/${clientId}/form-config`);
    const json = res.data;
    // Backend returns the raw prisma record: { configJson: { sections: [...] } }
    if (json?.configJson?.sections) return json.configJson.sections as any[];
    if (json?.data?.configJson?.sections) return json.data.configJson.sections as any[];
    return null;
  } catch {
    return null;
  }
}

function getRequestErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Please try again.';
}

export default function OnboardingWizardPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const applicationId = searchParams.get('id');
  const hrMode = searchParams.get('hrMode') === 'true';
  const { addToast, addNotification, notifications } = useUIStore();
  const { user } = useAuthStore();

  // HR Assistance Modal State
  const [hrAssistanceModalOpen, setHrAssistanceModalOpen] = useState(false);
  const [hrAssistanceReason, setHrAssistanceReason] = useState('');
  const [hrAssistanceMessage, setHrAssistanceMessage] = useState('');
  const [hrAssistanceSubmitting, setHrAssistanceSubmitting] = useState(false);

  // Loading states
  const [loading, setLoading] = useState(false);
  const [configLoading, setConfigLoading] = useState(false);
  const [applicationLoadError, setApplicationLoadError] = useState<string | null>(null);
  const [statusRefreshError, setStatusRefreshError] = useState<string | null>(null);
  const [statusRefreshing, setStatusRefreshing] = useState(false);

  // Application data
  const [appData, setAppData] = useState<any>(null);

  // Dynamic sections from form config (only sections with ≥1 enabled field)
  const [configSections, setConfigSections] = useState<any[]>([]);

  // Current step index (0-based into configSections; last step = Review)
  const [step, setStep] = useState(0);

  // Flat form data: field key → value (for text/number/select/date/textarea/tel/email fields)
  const [formData, setFormData] = useState<Record<string, string>>({});

  // Documents: docType → document object
  const [documents, setDocuments] = useState<Record<string, any>>({});
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);

  // Local selection states (not uploaded immediately)
  const [localFiles, setLocalFiles] = useState<Record<string, { file: File; previewUrl: string }>>({});

  // Camera capture states
  const [cameraTargetField, setCameraTargetField] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState('');
  const [cameraPhotoBlob, setCameraPhotoBlob] = useState<Blob | null>(null);
  const [cameraPhotoUrl, setCameraPhotoUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepBarRef = useRef<HTMLDivElement>(null);
  const activeStepBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (activeStepBtnRef.current) {
      activeStepBtnRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [step]);

  const handleScrollSteps = (direction: 'left' | 'right') => {
    if (stepBarRef.current) {
      stepBarRef.current.scrollBy({
        left: direction === 'left' ? -250 : 250,
        behavior: 'smooth'
      });
    }
  };

  // For the "new application" form (no applicationId yet)
  const [clients, setClients] = useState<any[]>([]);
  const [selectedClient, setSelectedClient] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');

  const [statesList, setStatesList] = useState<any[]>([]);
  const [districtsList, setDistrictsList] = useState<any[]>([]);
  const [citiesList, setCitiesList] = useState<any[]>([]);
  const [permDistrictsList, setPermDistrictsList] = useState<any[]>([]);
  const [permCitiesList, setPermCitiesList] = useState<any[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statesLoading, setStatesLoading] = useState(true);
  const [districtsLoading, setDistrictsLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [permDistrictsLoading, setPermDistrictsLoading] = useState(false);
  const [permCitiesLoading, setPermCitiesLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchStates = async () => {
      try {
        const res = await api.get('/states');
        if (!Array.isArray(res.data?.data)) {
          throw new Error('Invalid states response from address API');
        }
        if (!cancelled) setStatesList(res.data.data);
      } catch (err) {
        console.error('Error fetching states:', err);
        if (!cancelled) setStatesList([]);
      } finally {
        if (!cancelled) setStatesLoading(false);
      }
    };
    fetchStates();
    return () => {
      cancelled = true;
    };
  }, []);

  const watchedState = formData.state;
  const watchedDistrict = formData.district;
  const watchedPermanentState = formData.permanentState;
  const watchedPermanentDistrict = formData.permanentDistrict;
  const watchedSameAsCurrent = formData.sameAsCurrent === 'true';

  useEffect(() => {
    let cancelled = false;
    setDistrictsList([]);
    setCitiesList([]);
    if (!watchedState) {
      setDistrictsLoading(false);
      return () => {
        cancelled = true;
      };
    }
    const fetchDistricts = async () => {
      const stateObj = statesList.find(s => s.name === watchedState);
      if (!stateObj) {
        setDistrictsLoading(false);
        return;
      }
      setDistrictsLoading(true);
      try {
        const res = await api.get(`/states/${stateObj.id}/districts`);
        if (!Array.isArray(res.data?.data)) {
          throw new Error('Invalid districts response from address API');
        }
        if (!cancelled) setDistrictsList(res.data.data);
      } catch (err) {
        console.error('Error fetching districts:', err);
        if (!cancelled) setDistrictsList([]);
      } finally {
        if (!cancelled) setDistrictsLoading(false);
      }
    };
    fetchDistricts();
    return () => {
      cancelled = true;
    };
  }, [watchedState, statesList]);

  useEffect(() => {
    let cancelled = false;
    setCitiesList([]);
    if (!watchedDistrict) {
      setCitiesLoading(false);
      return () => {
        cancelled = true;
      };
    }
    const fetchCities = async () => {
      const distObj = districtsList.find(d => d.name === watchedDistrict);
      if (!distObj) {
        setCitiesLoading(false);
        return;
      }
      setCitiesLoading(true);
      try {
        const res = await api.get(`/districts/${distObj.id}/cities`);
        if (!Array.isArray(res.data?.data)) {
          throw new Error('Invalid cities response from address API');
        }
        if (!cancelled) setCitiesList(res.data.data);
      } catch (err) {
        console.error('Error fetching cities:', err);
        if (!cancelled) setCitiesList([]);
      } finally {
        if (!cancelled) setCitiesLoading(false);
      }
    };
    fetchCities();
    return () => {
      cancelled = true;
    };
  }, [watchedDistrict, districtsList]);

  useEffect(() => {
    let cancelled = false;
    setPermDistrictsList([]);
    setPermCitiesList([]);
    if (watchedSameAsCurrent) {
      setPermDistrictsList(districtsList);
      setPermDistrictsLoading(districtsLoading);
      return () => {
        cancelled = true;
      };
    }
    if (!watchedPermanentState) {
      setPermDistrictsLoading(false);
      return () => {
        cancelled = true;
      };
    }
    const fetchDistricts = async () => {
      const stateObj = statesList.find(s => s.name === watchedPermanentState);
      if (!stateObj) {
        setPermDistrictsLoading(false);
        return;
      }
      setPermDistrictsLoading(true);
      try {
        const res = await api.get(`/states/${stateObj.id}/districts`);
        if (!Array.isArray(res.data?.data)) {
          throw new Error('Invalid permanent districts response from address API');
        }
        if (!cancelled) setPermDistrictsList(res.data.data);
      } catch (err) {
        console.error('Error fetching districts:', err);
        if (!cancelled) setPermDistrictsList([]);
      } finally {
        if (!cancelled) setPermDistrictsLoading(false);
      }
    };
    fetchDistricts();
    return () => {
      cancelled = true;
    };
  }, [watchedPermanentState, statesList, watchedSameAsCurrent, districtsList, districtsLoading]);

  useEffect(() => {
    let cancelled = false;
    setPermCitiesList([]);
    if (watchedSameAsCurrent) {
      setPermCitiesList(citiesList);
      setPermCitiesLoading(citiesLoading);
      return () => {
        cancelled = true;
      };
    }
    if (!watchedPermanentDistrict) {
      setPermCitiesLoading(false);
      return () => {
        cancelled = true;
      };
    }
    const fetchCities = async () => {
      const distObj = permDistrictsList.find(d => d.name === watchedPermanentDistrict);
      if (!distObj) {
        setPermCitiesLoading(false);
        return;
      }
      setPermCitiesLoading(true);
      try {
        const res = await api.get(`/districts/${distObj.id}/cities`);
        if (!Array.isArray(res.data?.data)) {
          throw new Error('Invalid permanent cities response from address API');
        }
        if (!cancelled) setPermCitiesList(res.data.data);
      } catch (err) {
        console.error('Error fetching cities:', err);
        if (!cancelled) setPermCitiesList([]);
      } finally {
        if (!cancelled) setPermCitiesLoading(false);
      }
    };
    fetchCities();
    return () => {
      cancelled = true;
    };
  }, [watchedPermanentDistrict, permDistrictsList, watchedSameAsCurrent, citiesList, citiesLoading]);

  // ─────────────────────────────────────────────
  // Fetch clients list (for new application flow)
  // ─────────────────────────────────────────────
  useEffect(() => {
    async function fetchClients() {
      try {
        const res = await api.get('/clients');
        const list = res.data?.data ?? res.data ?? [];
        setClients(list);
        if (list.length > 0) setSelectedClient(list[0].id);
      } catch (err) {
        console.error('Error fetching clients', err);
      }
    }
    fetchClients();
  }, []);

  // ─────────────────────────────────────────────
  // Fetch application + config when ID exists
  // ─────────────────────────────────────────────
  const loadApplication = useCallback(async (id: string): Promise<boolean> => {
    let requestTimedOut = false;
    const requestController = new AbortController();
    const requestTimeout = setTimeout(() => {
      requestTimedOut = true;
      requestController.abort();
    }, 15000);
    try {
      setApplicationLoadError(null);
      setLoading(true);
      const res = await fetch(`/api/onboarding/${id}`, { signal: requestController.signal });
      const json = await res.json();
      clearTimeout(requestTimeout);

      if (json.success && json.data) {
        const app = json.data;

        // Security Check: Ensure the logged-in employee matches the onboarding application
        if (user?.role === 'employee' && user?.email && app.email !== user.email) {
          addToast({
            title: 'Unauthorized Access',
            description: 'You are only authorized to view your own onboarding application.',
            variant: 'error'
          });
          setApplicationLoadError('You are not authorized to view this onboarding application.');
          setLoading(false);
          return false;
        }

        setAppData(app);
        setApplicationLoadError(null);

        // Check if there is already a notification for changes requested to avoid duplicates
        if (app.status === 'CHANGES_REQUESTED') {
          const hasNotif = notifications.some(n => n.title === 'Changes Requested' && n.message.includes(app.id));
          if (!hasNotif) {
            addNotification({
              title: 'Changes Requested',
              message: `HR has requested corrections on your onboarding application (${app.id}).`,
              type: 'warning'
            });
          }
        }

        // Pre-fill formData from application fields
        const prefilledData: Record<string, string> = {};
        const knownFields = [
          'candidateName','fatherName','dob','gender','mobile','email','address',
          'aadhaarNumber','panNumber',
          'bankName','bankAccountHolderName','bankAccountNumber','bankIfscCode',
          'educationQualification','educationBoard','educationPassingYear','educationPercentage',
          'unit','joinDate','employmentType','scheme',
          'emergencyName','emergencyRelationship','emergencyMobile',
          'currentAddressLine1','currentAddressLine2','currentLandmark',
          'state','district','city','currentCountry','pincode',
          'permanentAddressLine1','permanentAddressLine2','permanentLandmark',
          'permanentState','permanentDistrict','permanentCity','permanentCountry','permanentPincode',
        ];
        Object.keys(app).forEach(k => {
          if (app[k] !== null && app[k] !== undefined && typeof app[k] !== 'object') {
            prefilledData[k] = String(app[k]);
          }
        });
        if (app.candidateName) {
          prefilledData['name'] = app.candidateName;
          prefilledData['fullName'] = app.candidateName;
        }
        if (app.client?.clientName) {
          prefilledData['clientId'] = app.client.clientName;
        } else if (app.clientId) {
          prefilledData['clientId'] = String(app.clientId);
        }
        // Handle ISO date fields
        if (app.dob) prefilledData['dob'] = app.dob.substring(0, 10);
        if (app.joinDate) prefilledData['joinDate'] = app.joinDate.substring(0, 10);
        if (app.employeeCode) {
          prefilledData['employeeCode'] = String(app.employeeCode);
          prefilledData['employee_code'] = String(app.employeeCode);
        }

        // Custom parsing for multiple education qualifications
        if (app.educationQualification && app.educationQualification.includes(';')) {
          const quals = app.educationQualification.split(';');
          const boards = app.educationBoard ? app.educationBoard.split(';') : [];
          const percentages = app.educationPercentage ? app.educationPercentage.split(';') : [];
          
          quals.forEach((qual: string, index: number) => {
            const boardPart = boards[index] || '';
            const [board, passingYear] = boardPart.split('|');
            prefilledData[`educationBoard_${qual}`] = board || '';
            prefilledData[`educationPassingYear_${qual}`] = passingYear || '';
            prefilledData[`educationPercentage_${qual}`] = percentages[index] || '';
          });
        } else if (app.educationQualification) {
          const [board, passingYear] = (app.educationBoard || '').split('|');
          prefilledData[`educationBoard_${app.educationQualification}`] = board || '';
          prefilledData[`educationPassingYear_${app.educationQualification}`] = passingYear || '';
          prefilledData[`educationPercentage_${app.educationQualification}`] = app.educationPercentage || '';
        }

        setFormData(prefilledData);

        // Convert documents array → Record<docType, doc>
        if (app.documents?.length) {
          const docMap: Record<string, any> = {};
          app.documents.forEach((d: any) => {
            if (d.documentType === 'EDUCATION_CERTIFICATE') {
              const match = d.fileName.match(/^([^_]+)_(.*)$/);
              if (match) {
                const [_, qual, originalName] = match;
                prefilledData[`educationDoc_${qual}`] = d.fileUrl;
                prefilledData[`educationDocName_${qual}`] = originalName;
              }
            } else if (d.documentType === 'AADHAAR') {
              const nameLower = d.fileName.toLowerCase();
              if (nameLower.includes('front')) {
                docMap['AADHAAR_FRONT'] = d;
              } else if (nameLower.includes('back')) {
                docMap['AADHAAR_BACK'] = d;
              } else {
                if (!docMap['AADHAAR_FRONT']) docMap['AADHAAR_FRONT'] = d;
                else docMap['AADHAAR_BACK'] = d;
              }
            } else {
              docMap[d.documentType] = d;
            }
          });
          setDocuments(docMap);
        }

        // Load form config for this client
        if (app.clientId) {
          setConfigLoading(true);
          try {
            const sections = await fetchFormConfig(app.clientId);
            let activeSecs: any[] = [];
            if (sections?.length) {
              // Only keep sections that have at least 1 enabled field
              activeSecs = sections.filter((sec: any) =>
                sec.fields?.some((f: any) => f.enabled)
              );
              setConfigSections(activeSecs);
            } else {
              setConfigSections([]);
            }

            // Automatically navigate to first requested section if status is CHANGES_REQUESTED
            if (app.status === 'CHANGES_REQUESTED' && app.sections && activeSecs.length) {
              const firstRequested = app.sections.find((s: any) => s.status === 'CHANGES_REQUESTED');
              if (firstRequested) {
                const targetStep = activeSecs.findIndex((sec: any) => {
                  const key = SECTION_STATUS_KEY[sec.id] ?? sec.id;
                  return key === firstRequested.sectionType;
                });
                if (targetStep !== -1) {
                  setStep(targetStep);
                }
              }
            }
          } catch (err) {
            console.error('Error loading form config', err);
            setConfigSections([]);
          } finally {
            setConfigLoading(false);
          }
        }

        return true;
      } else {
        const message = json.message || 'Onboarding link is invalid or expired.';
        setApplicationLoadError(message);
        addToast({ title: 'Not Found', description: message, variant: 'error' });
        return false;
      }
    } catch (err) {
      console.error(err);
      clearTimeout(requestTimeout);
      const message = requestTimedOut
        ? 'Loading the application timed out. Please try again.'
        : getRequestErrorMessage(err);
      setApplicationLoadError(message);
      addToast({ title: 'Error', description: message || 'Failed to fetch application details.', variant: 'error' });
      return false;
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  const refreshApplicationStatus = useCallback(async (signal?: AbortSignal) => {
    if (!applicationId) return;

    const requestController = new AbortController();
    const abortRequest = () => requestController.abort();
    signal?.addEventListener('abort', abortRequest, { once: true });
    let requestTimedOut = false;
    const requestTimeout = setTimeout(() => {
      requestTimedOut = true;
      requestController.abort();
    }, 15000);

    setStatusRefreshing(true);
    try {
      const response = await fetch(`/api/onboarding/${applicationId}/status`, { signal: requestController.signal });
      if (signal?.aborted) return;
      const json = await response.json();
      const result = json?.data;
      if (!response.ok || !json?.success || !result || typeof result.status !== 'string') {
        throw new Error(json?.message || `Unable to refresh status (HTTP ${response.status}).`);
      }

      if (result.status !== appData?.status) {
        const reloaded = await loadApplication(applicationId);
        if (!reloaded) {
          setStatusRefreshError('The status changed, but the application details could not be refreshed. Retrying automatically.');
          return;
        }
        setStatusRefreshError(null);
        return;
      }

      setAppData((current: any) => {
        if (!current || current.id !== result.id) return current;
        if (
          current.status === result.status &&
          current.submittedAt === result.submittedAt &&
          current.updatedAt === result.updatedAt
        ) {
          return current;
        }
        return {
          ...current,
          status: result.status,
          submittedAt: result.submittedAt,
          updatedAt: result.updatedAt
        };
      });
      setStatusRefreshError(null);
    } catch (err) {
      if (requestTimedOut) {
        setStatusRefreshError('The status request timed out. We will retry automatically.');
      } else if (!signal?.aborted) {
        console.error('Failed to refresh onboarding status', err);
        setStatusRefreshError(getRequestErrorMessage(err));
      }
    } finally {
      clearTimeout(requestTimeout);
      signal?.removeEventListener('abort', abortRequest);
      setStatusRefreshing(false);
    }
  }, [applicationId, appData, loadApplication]);

  useEffect(() => {
    if (
      hrMode ||
      !applicationId ||
      !appData ||
      ['APPROVED', 'REJECTED'].includes(appData.status)
    ) {
      return;
    }

    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let controller: AbortController | undefined;
    const scheduleNextCheck = () => {
      timer = setTimeout(async () => {
        controller = new AbortController();
        await refreshApplicationStatus(controller.signal);
        if (!stopped) scheduleNextCheck();
      }, 5000);
    };
    scheduleNextCheck();

    return () => {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [applicationId, appData, hrMode, refreshApplicationStatus]);

  useEffect(() => {
    if (applicationId) {
      loadApplication(applicationId);
    } else if (user?.email && user?.role === 'employee') {
      const fetchAppByEmail = async () => {
        try {
          const token = useAuthStore.getState().token;
          const res = await fetch(`/api/verification/queue?email=${encodeURIComponent(user.email)}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const json = await res.json();
          if (json.success && json.data && json.data.length > 0) {
            const apps = json.data;
            // Prioritize APPROVED, then SUBMITTED/VERIFIED, otherwise pick the first
            const approvedApp = apps.find((a: any) => a.status === 'APPROVED');
            const submittedApp = apps.find((a: any) => ['SUBMITTED', 'UNDER_VERIFICATION'].includes(a.status));
            const finalApp = approvedApp || submittedApp || apps[0];
            setSearchParams({ id: finalApp.id });
          }
        } catch (err) {
          console.error('Failed to fetch app by email:', err);
        }
      };
      fetchAppByEmail();
    }
  }, [applicationId, loadApplication, user, setSearchParams]);

  useEffect(() => {
    if (hrMode && appData && appData.status !== 'HR_COMPLETING' && appData.status !== 'SUBMITTED' && appData.status !== 'UNDER_VERIFICATION') {
      const startCompletion = async () => {
        try {
          await api.post(`/verification/${applicationId}/hr-start-completion`);
          // optionally reload or just assume it succeeded
        } catch (err) {
          console.error("Failed to start HR completion", err);
        }
      };
      startCompletion();
    }
  }, [hrMode, appData?.status, applicationId]);

  // ─────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────
  const totalSteps = configSections.length + 1; // +1 for Review
  const isReviewStep = step === configSections.length;

  const getSectionStatus = (sectionId: string) => {
    if (!appData?.sections) return 'PENDING';
    const key = SECTION_STATUS_KEY[sectionId] ?? sectionId;
    const sec = appData.sections.find((s: any) => s.sectionType === key);
    return sec ? sec.status : 'PENDING';
  };

  const getSectionRemarks = (sectionId: string) => {
    if (!appData?.sections) return null;
    const key = SECTION_STATUS_KEY[sectionId] ?? sectionId;
    const sec = appData.sections.find((s: any) => s.sectionType === key);
    return sec?.remarks ?? null;
  };

  const isSectionApproved = (sectionId: string) =>
    hrMode ? false : getSectionStatus(sectionId) === 'APPROVED';

  const isSubmitted = hrMode ? appData?.status === 'SUBMITTED' : 
    ['SUBMITTED', 'UNDER_VERIFICATION', 'APPROVED', 'REJECTED', 'RESUBMITTED', 'HR_ASSISTANCE_REQUIRED', 'HR_COMPLETING']
      .includes(appData?.status);

  const handleSameAsCurrentChange = (checked: boolean) => {
    setFormData(prev => {
      const updated: any = { ...prev, sameAsCurrent: checked ? 'true' : 'false' };
      if (checked) {
        updated.permanentAddressLine1 = prev.currentAddressLine1 || '';
        updated.permanentAddressLine2 = prev.currentAddressLine2 || '';
        updated.permanentLandmark = prev.currentLandmark || '';
        updated.permanentState = prev.state || '';
        updated.permanentDistrict = prev.district || '';
        updated.permanentCity = prev.city || '';
        updated.permanentCountry = prev.currentCountry || '';
        updated.permanentPincode = prev.pincode || '';
      }
      return updated;
    });
  };

  // ─────────────────────────────────────────────
  // Create new application (no ID yet)
  // ─────────────────────────────────────────────
  const handleStartOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !candidateName || !email || !mobile) {
      addToast({ title: 'Missing Info', description: 'Please fill all fields to start.', variant: 'error' });
      return;
    }
    try {
      setLoading(true);
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: selectedClient, candidateName, email, mobile }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        addToast({ title: 'Application Created', description: 'Draft saved. You can now complete the wizard.', variant: 'success' });
        setSearchParams({ id: json.data.id });
      } else {
        addToast({ title: 'Error', description: json.message || 'Failed to initialize onboarding.', variant: 'error' });
      }
    } catch (err) {
      console.error(err);
      addToast({ title: 'Connection Error', description: 'Could not connect to backend server.', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────
  // Save current section draft (non-file fields)
  // ─────────────────────────────────────────────
  const handleSaveDraft = async (advance = false) => {
    if (!applicationId || isReviewStep) return;
    const currentSection = configSections[step];
    if (!currentSection) return;

    if (advance) {
      let validationError = '';
      currentSection.fields.forEach((f: any) => {
        const isPerQualificationEducationField =
          currentSection.id === 'EDUCATION' &&
          ['educationBoard', 'educationPassingYear', 'educationPercentage'].includes(f.key);
        if (f.enabled && f.key !== 'educationQualification' && !isPerQualificationEducationField) {
          const val = (formData[f.key] || '').trim();
          if (f.required && f.type !== 'file' && !val) {
            validationError = `${f.label} is required.`;
          }
        }
      });

      const activeErrors = Object.keys(fieldErrors)
        .filter(k => currentSection.fields.some((f: any) => f.key === k))
        .map(k => fieldErrors[k])
        .filter(Boolean);
      if (activeErrors.length > 0) {
        validationError = activeErrors[0];
      }

      if (currentSection.id === 'EDUCATION') {
        const configFormat = currentSection.fields.find((f: any) => f.key === 'educationQualification')?.format;
        const activeQuals = configFormat ? configFormat.split(',').map((x: string) => x.trim()).filter(Boolean) : ['Below 10th', '10th', '12th', 'ITI', 'Diploma', 'Graduate', 'Post Graduate'];
        currentSection.fields.forEach((f: any) => {
          if (f.enabled && f.required) {
            if (f.key === 'educationBoard' || f.key === 'educationPassingYear' || f.key === 'educationPercentage') {
              activeQuals.forEach((qual: string) => {
                const keyMap: Record<string, string> = {
                  educationBoard: `educationBoard_${qual}`,
                  educationPassingYear: `educationPassingYear_${qual}`,
                  educationPercentage: `educationPercentage_${qual}`
                };
                const val = (formData[keyMap[f.key]] || '').trim();
                if (!val) {
                  validationError = `${qual} - ${f.label} is required.`;
                }
              });
            }
          }
        });
      }

      if (validationError) {
        addToast({ title: 'Validation Error', description: validationError, variant: 'error' });
        return;
      }
    }

    try {
      setLoading(true);

      // Upload all localFiles that are in this section first!
      const fileFieldsToUpload: string[] = [];
      if (currentSection.id === 'EDUCATION') {
        const configFormat = currentSection.fields.find((f: any) => f.key === 'educationQualification')?.format;
        const activeQuals = configFormat ? configFormat.split(',').map((x: string) => x.trim()).filter(Boolean) : ['Below 10th', '10th', '12th', 'ITI', 'Diploma', 'Graduate', 'Post Graduate'];
        activeQuals.forEach((qual: string) => {
          const docKey = `educationDoc_${qual}`;
          if (localFiles[docKey]) {
            fileFieldsToUpload.push(docKey);
          }
        });
      } else {
        currentSection.fields
          .filter((f: any) => f.enabled && f.type === 'file')
          .forEach((f: any) => {
            if (f.key === 'aadhaarDoc') {
              if (localFiles['aadhaarDocFront']) fileFieldsToUpload.push('aadhaarDocFront');
              if (localFiles['aadhaarDocBack']) fileFieldsToUpload.push('aadhaarDocBack');
            } else {
              if (localFiles[f.key]) {
                fileFieldsToUpload.push(f.key);
              }
            }
          });
      }

      // Upload each file sequentially
      for (const fieldKey of fileFieldsToUpload) {
        const local = localFiles[fieldKey];
        if (local) {
          let docType = FILE_DOC_TYPE_MAP[fieldKey] ?? (fieldKey.startsWith('educationDoc_') ? 'EDUCATION_CERTIFICATE' : fieldKey.toUpperCase());
          if (fieldKey === 'aadhaarDocFront') docType = 'AADHAAR_FRONT';
          if (fieldKey === 'aadhaarDocBack') docType = 'AADHAAR_BACK';

          let finalFile = local.file;
          let backendDocType = docType;
          if (fieldKey === 'aadhaarDocFront') {
            finalFile = new File([local.file], 'Aadhaar_Front_' + local.file.name, { type: local.file.type });
            backendDocType = 'AADHAAR';
          } else if (fieldKey === 'aadhaarDocBack') {
            finalFile = new File([local.file], 'Aadhaar_Back_' + local.file.name, { type: local.file.type });
            backendDocType = 'AADHAAR';
          }

          const formDataObj = new FormData();
          if (fieldKey.startsWith('educationDoc_')) {
            const qual = fieldKey.replace('educationDoc_', '');
            formDataObj.append('file', finalFile, `${qual}_${finalFile.name}`);
          } else {
            formDataObj.append('file', finalFile);
          }
          
          formDataObj.append('applicationId', applicationId);
          formDataObj.append('documentType', backendDocType);

          const res = await fetch('/api/documents/upload', {
            method: 'POST',
            body: formDataObj,
          });
          const json = await res.json();
          if (json.success && json.data) {
            if (fieldKey.startsWith('educationDoc_')) {
              const qual = fieldKey.replace('educationDoc_', '');
              formData[fieldKey] = json.data.fileUrl || '';
              formData[`educationDocName_${qual}`] = local.file.name || '';
            } else if (fieldKey === 'aadhaarDocFront') {
              setDocuments(prev => ({ ...prev, AADHAAR_FRONT: json.data }));
            } else if (fieldKey === 'aadhaarDocBack') {
              setDocuments(prev => ({ ...prev, AADHAAR_BACK: json.data }));
            } else {
              setDocuments(prev => ({ ...prev, [docType]: json.data }));
              if (fieldKey === 'photo' || docType === 'PHOTO') {
                const photoUrl = json.data.fileUrl || local.previewUrl;
                if (photoUrl && applicationId) {
                  localStorage.setItem(`onboarding_photo_${applicationId}`, photoUrl);
                  localStorage.setItem('onboarding_photo_db2fd727-0569-4184-bd60-5fe9d1dfab2f', photoUrl);
                }
              }
            }
            // Clear the local files state for this field
            setLocalFiles(prev => {
              const next = { ...prev };
              delete next[fieldKey];
              return next;
            });
          } else {
            throw new Error(json.message || `Failed to upload ${fieldKey}`);
          }
        }
      }

      // Collect only the non-file fields of this section that are enabled
      const payload: Record<string, any> = {};
      if (currentSection.id === 'EDUCATION') {
        const configFormat = currentSection.fields.find((f: any) => f.key === 'educationQualification')?.format;
        const activeQuals = configFormat ? configFormat.split(',').map((x: string) => x.trim()).filter(Boolean) : ['Below 10th', '10th', '12th', 'ITI', 'Diploma', 'Graduate', 'Post Graduate'];

        payload['educationQualification'] = activeQuals.join(';');
        payload['educationBoard'] = activeQuals.map((qual: string) => {
          const board = formData[`educationBoard_${qual}`] || '';
          const passingYear = formData[`educationPassingYear_${qual}`] || '';
          return `${board}|${passingYear}`;
        }).join(';');
        
        payload['educationPercentage'] = activeQuals.map((qual: string) => {
          return formData[`educationPercentage_${qual}`] || '';
        }).join(';');

        // Also set standard passing year to highest qualification's year for backend compatibility
        const highestQual = activeQuals[activeQuals.length - 1];
        if (highestQual) {
          const highestYear = formData[`educationPassingYear_${highestQual}`];
          payload['educationPassingYear'] = highestYear ? parseInt(highestYear) : null;
        }
      } else {
        currentSection.fields
          .filter((f: any) => f.enabled && f.type !== 'file')
          .forEach((f: any) => {
            if (formData[f.key] !== undefined) {
              payload[f.key] = formData[f.key];
              if (f.key === 'name' || f.key === 'fullName') {
                payload['candidateName'] = formData[f.key];
              }
            }
          });
      }

      const res = await fetch(`/api/onboarding/${applicationId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setAppData((prev: any) => ({ ...prev, ...json.data }));
        if (advance) {
          addToast({ title: 'Saved', description: 'Progress saved. Moving to next section.', variant: 'success' });
          setStep(s => Math.min(s + 1, totalSteps - 1));
        } else {
          addToast({ title: 'Draft Saved', description: 'Your details have been saved as draft.', variant: 'success' });
        }
      } else {
        addToast({ title: 'Save Failed', description: json.message || 'Could not save data.', variant: 'error' });
      }
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Error', description: err.message || 'Could not save step details.', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────
  // File Upload
  // ─────────────────────────────────────────────
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fieldKey: string) => {
    const file = e.target.files?.[0];
    if (!file || !applicationId) return;

    let docType = FILE_DOC_TYPE_MAP[fieldKey];
    if (!docType && fieldKey.startsWith('educationDoc_')) {
      docType = 'EDUCATION_CERTIFICATE';
    }
    if (!docType) {
      docType = fieldKey.toUpperCase();
    }
    const formDataObj = new FormData();
    formDataObj.append('file', file);
    formDataObj.append('applicationId', applicationId);
    formDataObj.append('documentType', docType);

    try {
      setUploadingDoc(fieldKey);
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formDataObj,
      });
      const json = await res.json();
      if (json.success && json.data) {
        addToast({ title: 'Uploaded', description: `${file.name} attached.`, variant: 'success' });
        if (fieldKey.startsWith('educationDoc_')) {
          const qual = fieldKey.replace('educationDoc_', '');
          setFormData(prev => ({
            ...prev,
            [fieldKey]: json.data.fileUrl || '',
            [`educationDocName_${qual}`]: file.name || '',
          }));
        } else {
          setDocuments(prev => ({ ...prev, [docType]: json.data }));
        }
      } else {
        addToast({ title: 'Upload Failed', description: json.message || 'File could not be uploaded.', variant: 'error' });
      }
    } catch (err) {
      console.error(err);
      addToast({ title: 'Upload Error', description: 'File upload failed.', variant: 'error' });
    } finally {
      setUploadingDoc(null);
    }
  };

  const startCamera = async (fieldKey: string) => {
    setCameraTargetField(fieldKey);
    setCameraError('');
    setCameraPhotoBlob(null);
    setCameraPhotoUrl(null);
    setCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      setCameraStream(stream);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(err => console.error(err));
        }
      }, 100);
    } catch (err) {
      console.error('Webcam error:', err);
      setCameraError('Could not access camera. Please check permissions.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setCameraActive(false);
    setCameraTargetField(null);
    setCameraPhotoBlob(null);
    setCameraPhotoUrl(null);
  };

  const capturePhoto = async () => {
    if (videoRef.current && canvasRef.current && cameraTargetField) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob((blob) => {
          if (blob) {
            setCameraPhotoBlob(blob);
            setCameraPhotoUrl(URL.createObjectURL(blob));
            // Stop video stream during preview
            if (cameraStream) {
              cameraStream.getTracks().forEach(track => track.stop());
              setCameraStream(null);
            }
          }
        }, 'image/jpeg', 0.9);
      }
    }
  };

  const retakePhoto = async () => {
    setCameraPhotoBlob(null);
    setCameraPhotoUrl(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      setCameraStream(stream);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(err => console.error(err));
        }
      }, 100);
    } catch (err) {
      console.error('Webcam error:', err);
      setCameraError('Could not access camera. Please check permissions.');
    }
  };

  const usePhoto = () => {
    if (cameraPhotoBlob && cameraTargetField) {
      const fileName = `${cameraTargetField}_captured_${Date.now()}.jpg`;
      const file = new File([cameraPhotoBlob], fileName, { type: 'image/jpeg' });
      handleFileSelect(file, cameraTargetField);
      stopCamera();
    }
  };

  const handleFileSelect = (file: File, fieldKey: string) => {
    if (file.size > 5 * 1024 * 1024) {
      addToast({ title: 'File too large', description: 'File size exceeds the 5MB limit.', variant: 'error' });
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setLocalFiles(prev => ({
      ...prev,
      [fieldKey]: { file, previewUrl }
    }));

    if (fieldKey === 'photo') {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        if (dataUrl && applicationId) {
          localStorage.setItem(`onboarding_photo_${applicationId}`, dataUrl);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveLocalFile = (fieldKey: string) => {
    setLocalFiles(prev => {
      const next = { ...prev };
      if (next[fieldKey]) {
        URL.revokeObjectURL(next[fieldKey].previewUrl);
        delete next[fieldKey];
      }
      return next;
    });
  };

  // ─────────────────────────────────────────────
  // Submit application
  // ─────────────────────────────────────────────
  const handleSubmitApplication = async () => {
    if (!applicationId) return;

    // Validate required documents
    const missingDocs: string[] = [];
    configSections.forEach((sec: any) => {
      sec.fields.forEach((f: any) => {
        if (f.enabled && f.required && f.type === 'file') {
          if (f.key === 'aadhaarDoc') {
            const hasFront = !!documents['AADHAAR_FRONT'] || !!localFiles['aadhaarDocFront'];
            const hasBack = !!documents['AADHAAR_BACK'] || !!localFiles['aadhaarDocBack'];
            if (!hasFront || !hasBack) {
              missingDocs.push('aadhaarDoc');
            }
          } else if (f.key === 'educationDoc') {
            const hasUploaded = Object.keys(formData).some(k => k.startsWith('educationDoc_') && formData[k]) ||
                               Object.keys(localFiles).some(k => k.startsWith('educationDoc_') && localFiles[k]);
            if (!hasUploaded) {
              missingDocs.push(f.key);
            }
          } else {
            const docType = FILE_DOC_TYPE_MAP[f.key] ?? f.key.toUpperCase();
            const hasUploaded = !!documents[docType] || !!localFiles[f.key];
            if (!hasUploaded) {
              missingDocs.push(f.key);
            }
          }
        }
      });
    });

    if (missingDocs.length > 0) {
      addToast({
        title: 'Submission Failed',
        description: 'Please check all required files.',
        variant: 'error',
      });
      return;
    }

    try {
      setLoading(true);
      let json;
      if (hrMode) {
        const res = await api.post(`/verification/${applicationId}/hr-submit-on-behalf`);
        json = res.data;
      } else {
        const res = await fetch(`/api/onboarding/${applicationId}/submit`, { method: 'POST' });
        json = await res.json();
      }

      if (json.success) {
        addToast({ title: 'Application Submitted', description: hrMode ? 'Application successfully submitted to queue.' : 'HR will verify your details.', variant: 'success' });
        setAppData((prev: any) => ({ ...prev, ...json.data }));
      } else {
        addToast({ title: 'Submission Failed', description: json.message || 'Please check all required files.', variant: 'error' });
      }
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Error', description: err?.response?.data?.message || err.message, variant: 'error' });
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────
  // Render a single dynamic field
  // ─────────────────────────────────────────────
  const renderField = (field: any, sectionApproved: boolean) => {
    const value = formData[field.key] ?? '';
    const onChange = (val: string) => {
      const isMobile = field.type === 'tel' || field.key.toLowerCase().includes('mobile') || field.key.toLowerCase().includes('phone') || field.key.toLowerCase().includes('contact');
      if (isMobile && val) {
        const mobileRegex = /^[6-9]\d{9}$/;
        if (!mobileRegex.test(val)) {
          setFieldErrors(prev => ({ ...prev, [field.key]: `Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9 for ${field.label}.` }));
        } else {
          setFieldErrors(prev => {
            const next = { ...prev };
            delete next[field.key];
            return next;
          });
        }
      } else {
        setFieldErrors(prev => {
          const next = { ...prev };
          delete next[field.key];
          return next;
        });
      }

      setFormData(prev => {
        const updated: any = { ...prev, [field.key]: val };
        const same = prev.sameAsCurrent === 'true';
        if (same) {
          if (field.key === 'currentAddressLine1') updated.permanentAddressLine1 = val;
          else if (field.key === 'currentAddressLine2') updated.permanentAddressLine2 = val;
          else if (field.key === 'currentLandmark') updated.permanentLandmark = val;
          else if (field.key === 'state') updated.permanentState = val;
          else if (field.key === 'district') updated.permanentDistrict = val;
          else if (field.key === 'city') updated.permanentCity = val;
          else if (field.key === 'currentCountry') updated.permanentCountry = val;
          else if (field.key === 'pincode') updated.permanentPincode = val;
        }
        return updated;
      });
    };
    const isChangesRequested = currentSection ? getSectionStatus(currentSection.id) === 'CHANGES_REQUESTED' : false;
    const isSupervisorSection = currentSection ? (currentSection.id === 'PERSONAL' || currentSection.id === 'EMPLOYMENT') : false;
    const disabled = sectionApproved || isSubmitted || (isSupervisorSection && !isChangesRequested) || field.key === 'employeeCode' || field.key === 'employee_code';
    const baseClass = 'w-full bg-slate-950/60 border border-slate-800 rounded-xl text-xs px-3.5 py-2.5 text-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all placeholder:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed onboarding-input';

    if (field.key === 'state') {
      return (
        <div key={field.key}>
          <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>
          <select
            value={value}
            onChange={e => {
              const val = e.target.value;
              setFormData(prev => {
                const updated: any = { ...prev, state: val, district: '', city: '' };
                if (prev.sameAsCurrent === 'true') {
                  updated.permanentState = val;
                  updated.permanentDistrict = '';
                  updated.permanentCity = '';
                }
                return updated;
              });
            }}
            disabled={disabled || statesLoading}
            className={baseClass}
          >
            <option value="">{statesLoading ? '— Loading States —' : '— Select State —'}</option>
            {statesList.map((s: any) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
      );
    }

    if (field.key === 'district') {
      const isSelectStateFirst = !formData.state;
      return (
        <div key={field.key}>
          <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>
          <select
            value={value}
            onChange={e => {
              const val = e.target.value;
              setFormData(prev => {
                const updated: any = { ...prev, district: val, city: '' };
                if (prev.sameAsCurrent === 'true') {
                  updated.permanentDistrict = val;
                  updated.permanentCity = '';
                }
                return updated;
              });
            }}
            disabled={disabled || isSelectStateFirst || districtsLoading}
            className={baseClass}
          >
            <option value="">
              {districtsLoading ? '— Loading Districts —' : isSelectStateFirst ? '— Select State First —' : '— Select District —'}
            </option>
            {districtsList.map((d: any) => <option key={d.id} value={d.name}>{d.name}</option>)}
          </select>
        </div>
      );
    }

    if (field.key === 'city') {
      const isSelectDistrictFirst = !formData.district;
      return (
        <div key={field.key}>
          <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>
          <select
            value={value}
            onChange={e => {
              const val = e.target.value;
              setFormData(prev => {
                const updated: any = { ...prev, city: val };
                if (prev.sameAsCurrent === 'true') {
                  updated.permanentCity = val;
                }
                return updated;
              });
            }}
            disabled={disabled || isSelectDistrictFirst || citiesLoading}
            className={baseClass}
          >
            <option value="">
              {citiesLoading ? '— Loading Cities —' : isSelectDistrictFirst ? '— Select District First —' : '— Select City —'}
            </option>
            {citiesList.map((c: any) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </div>
      );
    }

    if (field.key === 'permanentState') {
      const isSame = formData.sameAsCurrent === 'true';
      return (
        <div key={field.key}>
          <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>
          <select
            value={value}
            onChange={e => {
              const val = e.target.value;
              setFormData(prev => ({ ...prev, permanentState: val, permanentDistrict: '', permanentCity: '' }));
            }}
            disabled={disabled || isSame || statesLoading}
            className={baseClass}
          >
            <option value="">{statesLoading ? '— Loading States —' : '— Select State —'}</option>
            {statesList.map((s: any) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
      );
    }

    if (field.key === 'permanentDistrict') {
      const isSame = formData.sameAsCurrent === 'true';
      const isSelectStateFirst = !formData.permanentState;
      return (
        <div key={field.key}>
          <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>
          <select
            value={value}
            onChange={e => {
              const val = e.target.value;
              setFormData(prev => ({ ...prev, permanentDistrict: val, permanentCity: '' }));
            }}
            disabled={disabled || isSame || isSelectStateFirst || permDistrictsLoading}
            className={baseClass}
          >
            <option value="">
              {permDistrictsLoading ? '— Loading Districts —' : isSelectStateFirst ? '— Select State First —' : '— Select District —'}
            </option>
            {permDistrictsList.map((d: any) => <option key={d.id} value={d.name}>{d.name}</option>)}
          </select>
        </div>
      );
    }

    if (field.key === 'permanentCity') {
      const isSame = formData.sameAsCurrent === 'true';
      const isSelectDistrictFirst = !formData.permanentDistrict;
      return (
        <div key={field.key}>
          <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>
          <select
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={disabled || isSame || isSelectDistrictFirst || permCitiesLoading}
            className={baseClass}
          >
            <option value="">
              {permCitiesLoading ? '— Loading Cities —' : isSelectDistrictFirst ? '— Select District First —' : '— Select City —'}
            </option>
            {permCitiesList.map((c: any) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </div>
      );
    }

    if (field.type === 'file') {
      if (field.key === 'aadhaarDoc') {
        const renderAadhaarUploadPanel = (subKey: string, label: string) => {
          const docType = subKey === 'aadhaarDocFront' ? 'AADHAAR_FRONT' : 'AADHAAR_BACK';
          const uploadedDoc = documents[docType];
          const localFile = localFiles[subKey];
          const isImg = localFile ? localFile.file.type.startsWith('image/') : false;

          return (
            <div className="flex flex-col gap-2">
              <label className="block text-xs font-medium text-slate-400 onboarding-label">
                {label}
                {field.required && <span className="text-rose-400 ml-1">*</span>}
              </label>
              <div className="p-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/30 flex flex-col gap-3 onboarding-upload-box">
                {!disabled && (
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-white font-semibold cursor-pointer transition-all">
                      <Upload size={12} />
                      Choose File
                      <input
                        type="file"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) handleFileSelect(file, subKey);
                        }}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => startCamera(subKey)}
                      className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-white font-semibold transition-all cursor-pointer onboarding-btn-secondary"
                    >
                      <Camera size={12} />
                      Take Photo
                    </button>
                    {localFile && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLocalFile(subKey)}
                        className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-rose-950/40 border border-red-900/30 text-red-400 font-semibold hover:bg-rose-950/60 transition-all cursor-pointer onboarding-btn-danger"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                )}
                {localFile ? (
                  <div className="flex flex-col gap-2 mt-1">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={12} className="text-amber-400 shrink-0" />
                      <span className="text-[10px] text-amber-400 font-mono truncate">{localFile.file.name} (Pending Save)</span>
                    </div>
                    {isImg && (
                      <img
                        src={localFile.previewUrl}
                        alt={label}
                        className="w-16 h-16 object-cover rounded-lg border border-slate-800"
                      />
                    )}
                  </div>
                ) : uploadedDoc ? (
                  <div className="flex items-center gap-2 mt-1">
                    <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                    <span className="text-[10px] text-emerald-400 font-mono truncate">{uploadedDoc.fileName}</span>
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-600 font-mono">No file selected</span>
                )}
              </div>
            </div>
          );
        };

        return (
          <div key={field.key} className="flex flex-col gap-4">
            {renderAadhaarUploadPanel('aadhaarDocFront', 'Aadhaar Card - Front Side')}
            {renderAadhaarUploadPanel('aadhaarDocBack', 'Aadhaar Card - Back Side')}
          </div>
        );
      }

      const docType = FILE_DOC_TYPE_MAP[field.key] ?? field.key.toUpperCase();
      const uploadedDoc = documents[docType];
      const localFile = localFiles[field.key];
      const isImg = localFile ? localFile.file.type.startsWith('image/') : (uploadedDoc?.fileUrl && (field.key === 'photo' || field.key === 'signature'));

      return (
        <div key={field.key} className="flex flex-col gap-2">
          <label className="block text-xs font-medium text-slate-400 onboarding-label">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>
          <div className="p-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/30 flex flex-col gap-3 onboarding-upload-box">
            {!disabled && (
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-white font-semibold cursor-pointer transition-all">
                  <Upload size={12} />
                  Choose File
                  <input
                    type="file"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) handleFileSelect(file, field.key);
                    }}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => startCamera(field.key)}
                  className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-white font-semibold transition-all cursor-pointer onboarding-btn-secondary"
                >
                  <Camera size={12} />
                  Take Photo
                </button>
                {localFile && (
                  <button
                    type="button"
                    onClick={() => handleRemoveLocalFile(field.key)}
                    className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-rose-950/40 border border-red-900/30 text-red-400 font-semibold hover:bg-rose-950/60 transition-all cursor-pointer onboarding-btn-danger"
                  >
                    Remove
                  </button>
                )}
              </div>
            )}
            {localFile ? (
              <div className="flex flex-col gap-2 mt-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={12} className="text-amber-400 shrink-0" />
                  <span className="text-[10px] text-amber-400 font-mono truncate">{localFile.file.name} (Pending Save)</span>
                </div>
                {isImg && (
                  <img
                    src={localFile.previewUrl}
                    alt={field.label}
                    className="w-16 h-16 object-cover rounded-lg border border-slate-800"
                  />
                )}
              </div>
            ) : uploadedDoc ? (
              <div className="flex items-center gap-2 mt-1">
                <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                <span className="text-[10px] text-emerald-400 font-mono truncate">{uploadedDoc.fileName}</span>
                {(uploadedDoc.fileUrl && (field.key === 'photo' || field.key === 'signature')) && (
                  <img
                    src={uploadedDoc.fileUrl}
                    alt={field.label}
                    className="w-12 h-12 object-cover rounded-lg border border-slate-800 ml-2"
                  />
                )}
              </div>
            ) : (
              <span className="text-[10px] text-slate-600 font-mono">No file selected</span>
            )}
            {field.allowedFormats?.length && (
              <span className="text-[9px] text-slate-600">Allowed: {field.allowedFormats.join(', ')} · Max {field.maxFileSizeMB ?? 5}MB</span>
            )}
          </div>
        </div>
      );
    }

    if (field.type === 'select') {
      const opts = field.selectOptions ?? field.options ?? [];
      return (
        <div key={field.key}>
          <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>
          <select
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={disabled}
            className={baseClass}
          >
            <option value="">— Select —</option>
            {opts.map((o: string) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      );
    }

    if (field.type === 'textarea') {
      return (
        <div key={field.key} className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>
          <textarea
            rows={3}
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={disabled}
            className={baseClass}
          />
        </div>
      );
    }

    // For qualification select (stored as comma-separated format string)
    if (field.format && field.format.includes(',')) {
      const opts = field.format.split(',').map((s: string) => s.trim());
      return (
        <div key={field.key}>
          <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
            {field.label}
            {field.required && <span className="text-rose-400 ml-1">*</span>}
          </label>
          <select value={value} onChange={e => onChange(e.target.value)} disabled={disabled} className={baseClass}>
            <option value="">— Select —</option>
            {opts.map((o: string) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      );
    }

    // Default: text, tel, email, date, number
    const inputType = field.type ?? 'text';
    return (
      <div key={field.key}>
        <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
          {field.label}
          {field.required && <span className="text-rose-400 ml-1">*</span>}
        </label>
        <input
          type={inputType}
          value={value}
          onChange={e => onChange(e.target.value)}
          disabled={disabled}
          maxLength={field.maxLength}
          minLength={field.minLength}
          placeholder={field.type === 'date' ? undefined : `Enter ${field.label.toLowerCase()}`}
          className={`${baseClass} ${inputType === 'tel' || field.maxLength ? 'font-mono' : ''} ${fieldErrors[field.key] ? 'border-rose-500/80 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
        />
        {fieldErrors[field.key] && (
          <span className="text-[10px] text-rose-400 mt-1 block">{fieldErrors[field.key]}</span>
        )}
      </div>
    );
  };

  // ─────────────────────────────────────────────
  // HR Assistance
  // ─────────────────────────────────────────────
  const handleRequestAssistance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicationId || !hrAssistanceReason) return;
    
    try {
      setHrAssistanceSubmitting(true);
      const res = await fetch(`/api/onboarding/${applicationId}/request-assistance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: hrAssistanceReason, message: hrAssistanceMessage })
      });
      const json = await res.json();
      if (json.success) {
        addToast({ title: 'Assistance Requested', description: 'HR has been notified.', variant: 'success' });
        setAppData((prev: any) => ({ ...prev, status: 'HR_ASSISTANCE_REQUIRED' }));
        setHrAssistanceModalOpen(false);
      } else {
        addToast({ title: 'Request Failed', description: json.message, variant: 'error' });
      }
    } catch (err: any) {
      addToast({ title: 'Error', description: err.message, variant: 'error' });
    } finally {
      setHrAssistanceSubmitting(false);
    }
  };

  // ─────────────────────────────────────────────
  // HR View: Show onboarding queue (no ID)
  // ─────────────────────────────────────────────
  const isHRUser = ['hr', 'superadmin', 'HR_ADMIN', 'SUPER_ADMIN'].includes(String(user?.role || ''));
  const isSupervisor = user?.role === 'client_admin' || user?.role === 'plant_manager' || user?.role === 'supervisor';

  if (!applicationId && (isHRUser || isSupervisor)) {
    return <HROnboardingQueue />;
  }

  // ─────────────────────────────────────────────
  // Render: new application form (no ID) — for candidates
  // ─────────────────────────────────────────────
  if (!applicationId) {
    return (
      <div className="max-w-md mx-auto my-12">
        <div className="glass-card p-8 border border-slate-800 bg-slate-900/40 rounded-2xl shadow-2xl onboarding-main-card">
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-900/30">
              <FileText size={24} className="text-white" />
            </div>
            <h2 className="text-2xl font-bold text-slate-100 onboarding-title">Candidate Onboarding</h2>
            <p className="text-xs text-slate-400 mt-2 onboarding-subtitle">Enter your basic details to start the onboarding process</p>
          </div>

          <form onSubmit={handleStartOnboarding} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1 onboarding-label">Full Name</label>
              <input
                type="text"
                placeholder="As per Aadhaar card"
                value={candidateName}
                onChange={e => setCandidateName(e.target.value)}
                className="w-full bg-slate-950/60 border border-slate-800 rounded-xl text-xs px-3.5 py-2.5 text-slate-300 focus:border-indigo-500 focus:outline-none onboarding-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1 onboarding-label">Email Address</label>
              <input
                type="email"
                placeholder="candidate@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-slate-950/60 border border-slate-800 rounded-xl text-xs px-3.5 py-2.5 text-slate-300 focus:border-indigo-500 focus:outline-none onboarding-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1 onboarding-label">Mobile Number</label>
              <input
                type="tel"
                placeholder="10-digit number"
                value={mobile}
                onChange={e => setMobile(e.target.value)}
                className="w-full bg-slate-950/60 border border-slate-800 rounded-xl text-xs px-3.5 py-2.5 text-slate-300 focus:border-indigo-500 focus:outline-none onboarding-input"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-xl text-xs font-semibold hover:opacity-90 transition-all"
            >
              {loading ? <Loader2 className="animate-spin" size={14} /> : <>Begin Onboarding <ChevronRight size={14} /></>}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────
  // Loading
  // ─────────────────────────────────────────────
  if (loading && !appData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="animate-spin text-indigo-500" size={32} />
        <span className="text-xs text-slate-400 font-mono">Loading application…</span>
      </div>
    );
  }

  if (applicationId && !appData && applicationLoadError) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl border border-rose-500/30 bg-rose-950/20 p-6 text-center">
        <AlertCircle className="mx-auto mb-3 text-rose-400" size={28} />
        <h2 className="text-sm font-bold text-slate-100">Unable to load onboarding</h2>
        <p className="mt-2 text-xs text-slate-400">{applicationLoadError}</p>
        <button
          type="button"
          onClick={() => loadApplication(applicationId)}
          disabled={loading}
          className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Retrying…' : 'Retry'}
        </button>
      </div>
    );
  }

  if (applicationId && !appData) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-indigo-500" size={32} />
        <span className="text-xs text-slate-400 font-mono">Loading application…</span>
      </div>
    );
  }

  if (appData && configLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="animate-spin text-violet-500" size={32} />
        <span className="text-xs text-slate-400 font-mono">Loading form configuration…</span>
      </div>
    );
  }

  if (appData && !configLoading && configSections.length === 0) {
    return (
      <div className="max-w-lg mx-auto my-12">
        <div className="glass-card p-8 border border-amber-900/30 bg-amber-950/10 rounded-2xl text-center">
          <AlertCircle size={32} className="text-amber-400 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-200">No Form Configuration Found</h3>
          <p className="text-xs text-slate-400 mt-2">
            The HR Admin has not yet configured the onboarding form for your company.
            Please contact your HR team to set up the form in the Form Builder.
          </p>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────
  // Main wizard
  // ─────────────────────────────────────────────
  const currentSection = !isReviewStep ? configSections[step] : null;
  const sectionApproved = currentSection ? isSectionApproved(currentSection.id) : false;
  const sectionRemarks = currentSection && getSectionStatus(currentSection.id) === 'CHANGES_REQUESTED'
    ? getSectionRemarks(currentSection.id)
    : null;

  return (
    <div className="max-w-4xl mx-auto my-6 relative">
      {/* Back Button for HR Mode */}
      {hrMode && (
        <button 
          onClick={() => navigate('/onboarding')}
          className="absolute left-0 top-0 hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
        >
          <ArrowLeft size={14} /> Back to Queue
        </button>
      )}

      {/* Header */}
      <div className="text-center mb-6 pt-1 sm:pt-0">
        <h1 className="text-2xl font-bold onboarding-wizard-title">Onboarding Wizard</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {hrMode ? (useAuthStore.getState().user?.role === 'client_admin' || useAuthStore.getState().user?.role === 'supervisor' || useAuthStore.getState().user?.role === 'plant_manager' ? 'Supervisor Completion Mode' : 'HR Completion Mode') : 'Candidate Portal'} · Status:{' '}
          <span className="font-bold text-indigo-600 dark:text-indigo-400 uppercase font-mono">{appData?.status ?? 'DRAFT'}</span>
        </p>
      </div>

      {hrMode && (
        <div className="mb-6 p-4 rounded-2xl border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/20 flex flex-col sm:flex-row items-center gap-4 text-amber-800 dark:text-amber-200/90 shadow-inner">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-amber-600 dark:text-amber-500 shrink-0" size={20} />
            <div className="text-sm">
              <span className="font-bold">{useAuthStore.getState().user?.role === 'client_admin' || useAuthStore.getState().user?.role === 'supervisor' || useAuthStore.getState().user?.role === 'plant_manager' ? 'Supervisor Assistance Mode' : 'HR Assistance Mode'}.</span> You are completing this onboarding application on behalf of <strong className="text-amber-900 dark:text-amber-100">{appData?.candidateName}</strong>.
            </div>
          </div>
        </div>
      )}

      {!hrMode && appData?.status === 'HR_ASSISTANCE_REQUIRED' && (
        <div className="mb-6 p-6 rounded-2xl border border-slate-700 bg-slate-800 text-center shadow-lg">
          <div className="w-12 h-12 rounded-full bg-slate-700 flex items-center justify-center mx-auto mb-4 border border-slate-600">
            <Clock className="text-slate-300" size={24} />
          </div>
          <h2 className="text-lg font-bold text-slate-100 mb-2">Assistance Requested</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            You have requested HR assistance for your onboarding application. HR will review your request and help you complete the process.
          </p>
        </div>
      )}

      {!hrMode && ['SUBMITTED', 'UNDER_VERIFICATION', 'RESUBMITTED'].includes(appData?.status) && (
        <div className="mb-6 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-6 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-700/50 bg-emerald-900/40">
            <CheckCircle2 className="text-emerald-400" size={24} />
          </div>
          <h2 className="mb-2 text-lg font-bold text-emerald-100">
            {appData.status === 'UNDER_VERIFICATION' ? 'Application Under Verification' : 'Application Submitted'}
          </h2>
          <p className="mx-auto max-w-md text-sm text-emerald-200/70">
            {appData.status === 'UNDER_VERIFICATION'
              ? 'Your onboarding application has been submitted and HR is verifying your details.'
              : 'Your onboarding application has been submitted. HR will review your details and update you.'}
          </p>
        </div>
      )}

      {!hrMode && appData?.status === 'HR_COMPLETING' && !user?.isOnboardingCompleted && (
        <div className="mb-6 p-6 rounded-2xl border border-indigo-500/30 bg-indigo-950/20 text-center shadow-lg">
          <div className="w-12 h-12 rounded-full bg-indigo-900/50 flex items-center justify-center mx-auto mb-4 border border-indigo-700/50">
            {statusRefreshError
              ? <AlertCircle className="text-amber-400" size={24} />
              : <Clock className="text-indigo-400" size={24} />}
          </div>
          <h2 className="text-lg font-bold text-indigo-100 mb-2">HR is currently helping you</h2>
          <p className="text-sm text-indigo-200/70 max-w-md mx-auto">
            {statusRefreshError
              ? `Unable to refresh your onboarding status: ${statusRefreshError}. We will retry automatically.`
              : 'An HR representative is currently working on completing your onboarding application on your behalf. You will be notified once it is submitted.'}
          </p>
          {statusRefreshError && (
            <button
              type="button"
              onClick={() => refreshApplicationStatus()}
              disabled={statusRefreshing}
              className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {statusRefreshing ? 'Checking…' : 'Check status now'}
            </button>
          )}
        </div>
      )}

      {/* Hide the form content for candidate if they requested assistance */}
      {(!hrMode && ['HR_ASSISTANCE_REQUIRED', 'HR_COMPLETING'].includes(appData?.status) && !user?.isOnboardingCompleted) ? null : (
      <>
        {/* Step indicator header */}
        <div className="mb-8 z-10">
        <div
          ref={stepBarRef}
          className="flex items-center gap-2.5 p-3.5 overflow-x-auto glass-card bg-white/90 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 rounded-2xl onboarding-steps-container shadow-xl"
          style={{ scrollBehavior: 'smooth' }}
        >
          {configSections.map((sec, i) => {
            const isDone = step > i;
            const isActive = step === i;
            const approved = isSectionApproved(sec.id);
            const isChangesRequested = getSectionStatus(sec.id) === 'CHANGES_REQUESTED';
            const cleanTitle = sec.title?.replace(/^(?:Section\s+)?\d+(?:\.\d+)?\s*(?:[-\u2013]|\.)?\s*/i, '') ?? sec.id;

            return (
              <Fragment key={sec.id}>
                <button
                  ref={isActive ? activeStepBtnRef : null}
                  type="button"
                  onClick={() => setStep(i)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl shrink-0 cursor-pointer transition-all duration-200 focus:outline-none select-none ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/30 ring-2 ring-indigo-500/50 scale-[1.02] font-bold'
                      : approved
                      ? 'bg-emerald-100/90 text-emerald-900 border border-emerald-400/80 hover:bg-emerald-200/90 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700/60 dark:hover:bg-emerald-900/60 font-semibold'
                      : isChangesRequested
                      ? 'bg-amber-100/90 text-amber-900 border border-amber-400/80 hover:bg-amber-200/90 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700/60 dark:hover:bg-amber-900/60 font-semibold'
                      : isDone
                      ? 'bg-indigo-100/90 text-indigo-900 border border-indigo-300/80 hover:bg-indigo-200/90 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60 dark:hover:bg-indigo-900/60 font-semibold'
                      : 'bg-slate-100 text-slate-800 border border-slate-300/80 hover:bg-slate-200/90 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700/60 dark:hover:bg-slate-800 font-semibold'
                  }`}
                  title={`Step ${i + 1}: ${cleanTitle}`}
                >
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                      isActive
                        ? 'bg-white/25 text-white font-extrabold'
                        : approved
                        ? 'bg-emerald-200 text-emerald-950 dark:bg-emerald-500/25 dark:text-emerald-300 font-extrabold'
                        : isChangesRequested
                        ? 'bg-amber-200 text-amber-950 dark:bg-amber-500/25 dark:text-amber-300 font-extrabold'
                        : isDone
                        ? 'bg-indigo-200 text-indigo-950 dark:bg-indigo-500/25 dark:text-indigo-300 font-extrabold'
                        : 'bg-slate-200 text-slate-800 dark:bg-slate-700/70 dark:text-slate-300 font-extrabold'
                    }`}
                  >
                    <Check size={13} strokeWidth={3} />
                  </div>
                  
                  <span className="text-[11px] font-bold tracking-wide whitespace-nowrap">
                    {cleanTitle}
                  </span>


                </button>

                {i < configSections.length - 1 && (
                  <div className="w-3 h-0.5 bg-slate-300 dark:bg-slate-700 shrink-0 rounded-full onboarding-step-spacer" />
                )}
              </Fragment>
            );
          })}

          {/* Review step indicator */}
          <div className="w-3 h-0.5 bg-slate-300 dark:bg-slate-700 shrink-0 rounded-full onboarding-step-spacer" />
          <button
            ref={isReviewStep ? activeStepBtnRef : null}
            type="button"
            onClick={() => setStep(configSections.length)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl shrink-0 cursor-pointer transition-all duration-200 focus:outline-none select-none ${
              isReviewStep
                ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/30 ring-2 ring-purple-400/50 scale-[1.02] font-bold'
                : 'bg-slate-100 text-slate-800 border border-slate-300/80 hover:bg-slate-200/90 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700/60 dark:hover:bg-slate-800 font-semibold'
            }`}
            title="Final Review Step"
          >
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                isReviewStep ? 'bg-white/25 text-white font-extrabold' : 'bg-slate-200 text-slate-800 dark:bg-slate-700/70 dark:text-slate-300 font-extrabold'
              }`}
            >
              <CheckCircle2 size={13} />
            </div>
            <span className="text-[11px] font-bold tracking-wide whitespace-nowrap">
              Review
            </span>
          </button>
        </div>
      </div>

      {/* Main card */}
      <div className="glass-card p-6 border border-slate-800 bg-slate-900/30 rounded-2xl onboarding-main-card">

        {/* Global Changes Requested Banner */}
        {!isSubmitted && appData?.status === 'CHANGES_REQUESTED' && appData.sections?.some((s: any) => s.status === 'CHANGES_REQUESTED') && (
          <div className="p-5 rounded-2xl border border-amber-500/30 bg-amber-950/20 mb-6 onboarding-changes-banner">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-amber-500 shrink-0 mt-0.5 onboarding-changes-icon" size={18} />
              <div className="text-xs w-full">
                <span className="font-bold text-amber-400 text-sm block onboarding-changes-title">⚠️ Changes Requested</span>
                <span className="text-slate-300 mt-1 block onboarding-changes-text">
                  Please review the feedback from HR, update only the requested sections below, and resubmit your onboarding application.
                </span>
                
                <div className="mt-4 space-y-2.5">
                  {appData.sections
                    ?.filter((s: any) => s.status === 'CHANGES_REQUESTED')
                    .map((s: any) => {
                      const configSec = configSections.find(sec => (SECTION_STATUS_KEY[sec.id] ?? sec.id) === s.sectionType);
                      const title = configSec?.title?.replace(/^Section \d+(\.\d+)? - /i, '') ?? s.sectionType;
                      const stepIdx = configSections.findIndex(sec => (SECTION_STATUS_KEY[sec.id] ?? sec.id) === s.sectionType);
                      
                      return (
                        <div key={s.id} className="p-3 rounded-xl bg-black/20 border border-amber-500/10 flex justify-between items-start gap-4">
                          <div>
                            <span className="font-bold text-amber-300 block">{title}</span>
                            <span className="text-slate-400 block mt-1">Comment: <span className="italic text-slate-200">"{s.remarks || 'No comment provided'}"</span></span>
                          </div>
                          {stepIdx !== -1 && stepIdx !== step && (
                            <button
                              onClick={() => setStep(stepIdx)}
                              className="px-3 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-semibold rounded-lg text-[10px] uppercase tracking-wider shrink-0 transition-colors"
                            >
                              Go to Section
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Submitted banner */}
        {isSubmitted && !isReviewStep && (
          <div className="p-4 rounded-xl border border-indigo-900/30 bg-indigo-950/20 mb-6 flex items-start gap-3 onboarding-submitted-banner">
            <CheckCircle2 className="text-indigo-400 mt-0.5 shrink-0 onboarding-submitted-icon" size={16} />
            <div className="text-xs">
              <span className="font-bold text-slate-200 block onboarding-submitted-title">Application Under Verification</span>
              <span className="text-slate-400 block mt-1 onboarding-submitted-text">Your onboarding packet has been submitted and is locked. HR is verifying your documents.</span>
            </div>
          </div>
        )}

        {/* HR Remarks alert */}
        {!isSubmitted && !isReviewStep && sectionRemarks && (
          <div className="p-4 rounded-xl border border-amber-900/40 bg-amber-950/15 mb-6 flex items-start gap-3 onboarding-changes-banner">
            <AlertCircle className="text-amber-400 mt-0.5 shrink-0 onboarding-changes-icon" size={16} />
            <div className="text-xs">
              <span className="font-bold text-amber-400 block onboarding-changes-title">⚠️ Changes Requested</span>
              <div className="text-slate-300 mt-1 space-y-1 onboarding-changes-text">
                <span className="block font-medium text-slate-400">Comment:</span>
                <span className="block italic text-slate-200">"{sectionRemarks}"</span>
              </div>
            </div>
          </div>
        )}

        {/* Approved badge */}
        {sectionApproved && (
          <div className="p-3 rounded-xl border border-emerald-900/40 bg-emerald-950/15 mb-6 flex items-center gap-2 onboarding-approved-banner">
            <CheckCircle2 className="text-emerald-400 shrink-0 onboarding-approved-icon" size={14} />
            <span className="text-xs font-semibold text-emerald-400 onboarding-approved-text">This section has been approved by HR and is locked.</span>
          </div>
        )}

        {/* Step content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {/* ── Dynamic section steps ── */}
            {!isReviewStep && currentSection && (
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 onboarding-section-header">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-300 onboarding-section-title">{currentSection.title}</h3>
                    {getSectionStatus(currentSection.id) === 'CHANGES_REQUESTED' && (
                      <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[9px] font-bold text-amber-500 uppercase tracking-wider animate-pulse">
                        ⚠️ Changes Requested
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">
                    Step {step + 1} of {configSections.length}
                  </span>
                </div>

                <fieldset
                  disabled={sectionApproved || isSubmitted}
                  className="space-y-6"
                >
                  {currentSection.id === 'EDUCATION' ? (() => {
                    const configFormat = currentSection.fields.find((f: any) => f.key === 'educationQualification')?.format;
                    const activeQuals = configFormat ? configFormat.split(',').map((x: string) => x.trim()).filter(Boolean) : ['Below 10th', '10th', '12th', 'ITI', 'Diploma', 'Graduate', 'Post Graduate'];

                    return activeQuals.map((qual: string) => {
                      const showBoard = currentSection.fields.find((f: any) => f.key === 'educationBoard')?.enabled;
                      const showPassing = currentSection.fields.find((f: any) => f.key === 'educationPassingYear')?.enabled;
                      const showPercentage = currentSection.fields.find((f: any) => f.key === 'educationPercentage')?.enabled;
                      const showDoc = currentSection.fields.find((f: any) => f.key === 'educationDoc')?.enabled;

                      return (
                        <div key={qual} className="p-5 rounded-2xl border border-slate-800 bg-slate-950/30 space-y-4 onboarding-sub-card">
                          <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider">{qual} Details</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {showBoard && (
                              <div>
                                <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
                                  Board / University {currentSection.fields.find((f: any) => f.key === 'educationBoard')?.required && <span className="text-rose-400 ml-1">*</span>}
                                </label>
                                <input
                                  type="text"
                                  value={formData[`educationBoard_${qual}`] || ''}
                                  onChange={e => setFormData(prev => ({ ...prev, [`educationBoard_${qual}`]: e.target.value }))}
                                  placeholder="e.g. CBSE / State Board"
                                  className="w-full bg-slate-950/60 border border-slate-800 rounded-xl text-xs px-3.5 py-2.5 text-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all placeholder:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed onboarding-input"
                                />
                              </div>
                            )}
                            {showPassing && (
                              <div>
                                <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
                                  Passing Year {currentSection.fields.find((f: any) => f.key === 'educationPassingYear')?.required && <span className="text-rose-400 ml-1">*</span>}
                                </label>
                                <input
                                  type="number"
                                  value={formData[`educationPassingYear_${qual}`] || ''}
                                  onChange={e => setFormData(prev => ({ ...prev, [`educationPassingYear_${qual}`]: e.target.value }))}
                                  placeholder="YYYY"
                                  className="w-full bg-slate-950/60 border border-slate-800 rounded-xl text-xs px-3.5 py-2.5 text-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all placeholder:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed onboarding-input"
                                />
                              </div>
                            )}
                            {showPercentage && (
                              <div>
                                <label className="block text-xs font-medium text-slate-400 mb-1 onboarding-label">
                                  Percentage / CGPA {currentSection.fields.find((f: any) => f.key === 'educationPercentage')?.required && <span className="text-rose-400 ml-1">*</span>}
                                </label>
                                <input
                                  type="text"
                                  value={formData[`educationPercentage_${qual}`] || ''}
                                  onChange={e => setFormData(prev => ({ ...prev, [`educationPercentage_${qual}`]: e.target.value }))}
                                  placeholder="e.g. 85% or 8.5 CGPA"
                                  className="w-full bg-slate-950/60 border border-slate-800 rounded-xl text-xs px-3.5 py-2.5 text-slate-300 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all placeholder:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed onboarding-input"
                                />
                              </div>
                            )}
                            {showDoc && (() => {
                              const docKey = `educationDoc_${qual}`;
                              const fileUrl = formData[docKey] || '';
                              const fileName = formData[`educationDocName_${qual}`] || '';
                              const localFile = localFiles[docKey];
                              const isImg = localFile ? localFile.file.type.startsWith('image/') : (fileUrl && (fileUrl.endsWith('.jpg') || fileUrl.endsWith('.jpeg') || fileUrl.endsWith('.png')));

                              return (
                                <div className="flex flex-col gap-2">
                                  <label className="block text-xs font-medium text-slate-400 onboarding-label">
                                    Upload Degree/Certificate {currentSection.fields.find((f: any) => f.key === 'educationDoc')?.required && <span className="text-rose-400 ml-1">*</span>}
                                  </label>
                                  <div className="p-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/30 flex flex-col gap-3 onboarding-upload-box">
                                    {!(sectionApproved || isSubmitted) && (
                                      <div className="flex flex-wrap gap-2">
                                        <label className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-white font-semibold cursor-pointer transition-all">
                                          <Upload size={12} />
                                          Choose File
                                          <input
                                            type="file"
                                            onChange={e => {
                                              const file = e.target.files?.[0];
                                              if (file) handleFileSelect(file, docKey);
                                            }}
                                            className="hidden"
                                          />
                                        </label>
                                        <button
                                          type="button"
                                          onClick={() => startCamera(docKey)}
                                          className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-white font-semibold transition-all cursor-pointer onboarding-btn-secondary"
                                        >
                                          <Camera size={12} />
                                          Take Photo
                                        </button>
                                        {localFile && (
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveLocalFile(docKey)}
                                            className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-rose-950/40 border border-red-900/30 text-red-400 font-semibold hover:bg-rose-950/60 transition-all cursor-pointer onboarding-btn-danger"
                                          >
                                            Remove
                                          </button>
                                        )}
                                      </div>
                                    )}
                                    {localFile ? (
                                      <div className="flex flex-col gap-2 mt-1">
                                        <div className="flex items-center gap-2">
                                          <CheckCircle2 size={12} className="text-amber-400 shrink-0" />
                                          <span className="text-[10px] text-amber-400 font-mono truncate">{localFile.file.name} (Pending Save)</span>
                                        </div>
                                        {isImg && (
                                          <img
                                            src={localFile.previewUrl}
                                            alt={qual}
                                            className="w-16 h-16 object-cover rounded-lg border border-slate-800"
                                          />
                                        )}
                                      </div>
                                    ) : fileUrl ? (
                                      <div className="flex flex-col gap-2 mt-1">
                                        <div className="flex items-center gap-2">
                                          <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                                          <span className="text-[10px] text-emerald-400 font-mono truncate">{fileName || 'Uploaded Certificate'}</span>
                                        </div>
                                        {isImg && (
                                          <img
                                            src={fileUrl}
                                            alt={qual}
                                            className="w-16 h-16 object-cover rounded-lg border border-slate-800"
                                          />
                                        )}
                                      </div>
                                    ) : (
                                      <span className="text-[10px] text-slate-600 font-mono">No file selected</span>
                                    )}
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    });
                  })() : currentSection.id === 'DECLARATION' ? (() => {
                    return (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Step 11 – Declaration</h3>
                          <button
                            type="button"
                            onClick={() => {
                              const currentDateTime = (() => {
                                const now = new Date();
                                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                const dateNum = now.getDate();
                                const monthStr = months[now.getMonth()];
                                const year = now.getFullYear();
                                let hours = now.getHours();
                                const minutes = now.getMinutes().toString().padStart(2, '0');
                                const ampm = hours >= 12 ? 'PM' : 'AM';
                                hours = hours % 12;
                                hours = hours ? hours : 12;
                                return `${dateNum}-${monthStr}-${year} ${hours}:${minutes} ${ampm}`;
                              })();
                              const text = `Step 11 – Declaration\nField\tValue\nEmployee Declaration\tI declare that the information provided is true and correct.\nTerms & Conditions\tAccepted\nDigital Signature\t${formData.digital_signature || 'Rahul Sharma'}\nSubmission Date\t${formData.submission_date || currentDateTime}`;
                              navigator.clipboard.writeText(text);
                              addToast({ title: 'Copied', description: 'Declaration copied to clipboard.', variant: 'success' });
                            }}
                            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                            title="Copy to clipboard"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-copy"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                          </button>
                        </div>

                        <div className="overflow-x-auto border rounded-xl transition-colors onboarding-table-container"
                             style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
                          <table className="w-full text-xs text-left border-collapse">
                            <thead>
                              <tr className="border-b font-bold transition-colors onboarding-table-header"
                                  style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                                <th className="py-3 px-4 w-1/3">Field</th>
                                <th className="py-3 px-4">Value</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                              <tr className="transition-colors hover:bg-black/5">
                                <td className="py-3.5 px-4 font-bold" style={{ color: 'var(--text-primary)' }}>Employee Declaration</td>
                                <td className="py-3.5 px-4">
                                  <label className="flex items-center gap-2 cursor-pointer font-medium" style={{ color: 'var(--text-primary)' }}>
                                    <input 
                                      type="checkbox" 
                                      checked={formData.employee_declaration === 'true'}
                                      onChange={(e) => setFormData(prev => ({ ...prev, employee_declaration: e.target.checked ? 'true' : 'false' }))}
                                      disabled={sectionApproved || isSubmitted}
                                      className="w-4 h-4 rounded border-slate-400 bg-slate-100 dark:bg-slate-900 text-indigo-600 accent-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                    />
                                    <span>I declare that the information provided is true and correct.</span>
                                  </label>
                                </td>
                              </tr>
                              <tr className="transition-colors hover:bg-black/5">
                                <td className="py-3.5 px-4 font-bold" style={{ color: 'var(--text-primary)' }}>Terms & Conditions</td>
                                <td className="py-3.5 px-4">
                                  <label className="flex items-center gap-2 cursor-pointer font-medium" style={{ color: 'var(--text-primary)' }}>
                                    <input 
                                      type="checkbox" 
                                      checked={formData.terms_conditions === 'true'}
                                      onChange={(e) => setFormData(prev => ({ ...prev, terms_conditions: e.target.checked ? 'true' : 'false' }))}
                                      disabled={sectionApproved || isSubmitted}
                                      className="w-4 h-4 rounded border-slate-400 bg-slate-100 dark:bg-slate-900 text-indigo-600 accent-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                    />
                                    <span>Accepted</span>
                                  </label>
                                </td>
                              </tr>
                              <tr className="transition-colors hover:bg-black/5">
                                <td className="py-3.5 px-4 font-bold" style={{ color: 'var(--text-primary)' }}>Digital Signature</td>
                                <td className="py-3.5 px-4">
                                  <input 
                                    type="text"
                                    value={formData.digital_signature || ''}
                                    onChange={(e) => setFormData(prev => ({ ...prev, digital_signature: e.target.value }))}
                                    disabled={sectionApproved || isSubmitted}
                                    placeholder="Enter Digital Signature (e.g. Rahul Sharma)"
                                    className="w-full max-w-md p-2 rounded-lg border focus:border-indigo-500 outline-none font-semibold transition-colors onboarding-digital-input"
                                    style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                  />
                                </td>
                              </tr>
                              <tr className="transition-colors hover:bg-black/5">
                                <td className="py-3.5 px-4 font-bold" style={{ color: 'var(--text-primary)' }}>Submission Date</td>
                                <td className="py-3.5 px-4 font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>
                                  {formData.submission_date || (() => {
                                    const now = new Date();
                                    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                    const dateNum = now.getDate();
                                    const monthStr = months[now.getMonth()];
                                    const year = now.getFullYear();
                                    let hours = now.getHours();
                                    const minutes = now.getMinutes().toString().padStart(2, '0');
                                    const ampm = hours >= 12 ? 'PM' : 'AM';
                                    hours = hours % 12;
                                    hours = hours ? hours : 12;
                                    return `${dateNum}-${monthStr}-${year} ${hours}:${minutes} ${ampm}`;
                                  })()}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })() : currentSection.id === 'ADDRESS' ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
                      {/* Current Address Card */}
                      <div className="border border-slate-800 rounded-2xl p-5 bg-slate-900/10 flex flex-col gap-4">
                        <h4 className="text-xs font-bold text-slate-450 uppercase tracking-widest">Current Address</h4>
                        <div className="flex flex-col gap-4">
                          {currentSection.fields
                            .filter((f: any) => f.enabled && [
                              'currentAddressLine1', 'currentAddressLine2', 'currentLandmark',
                              'state', 'district', 'city', 'currentCountry', 'pincode'
                            ].includes(f.key))
                            .map((field: any) => renderField(field, sectionApproved))}
                        </div>
                      </div>

                      {/* Permanent Address Card */}
                      <div className="border border-slate-800 rounded-2xl p-5 bg-slate-900/10 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-slate-450 uppercase tracking-widest">Permanent Address</h4>
                          <label className="flex items-center gap-1.5 text-xs text-indigo-400 font-semibold cursor-pointer select-none">
                            <input 
                              type="checkbox" 
                              checked={formData.sameAsCurrent === 'true'} 
                              onChange={(e) => handleSameAsCurrentChange(e.target.checked)}
                              disabled={sectionApproved || isSubmitted}
                              className="w-3.5 h-3.5 rounded border-slate-800 bg-slate-950/60 text-indigo-600 focus:ring-indigo-500/20 cursor-pointer"
                            />
                            <span>Same as Current Address</span>
                          </label>
                        </div>
                        <div className="flex flex-col gap-4">
                          {currentSection.fields
                            .filter((f: any) => f.enabled && [
                              'permanentAddressLine1', 'permanentAddressLine2', 'permanentLandmark',
                              'permanentState', 'permanentDistrict', 'permanentCity', 'permanentCountry', 'permanentPincode'
                            ].includes(f.key))
                            .map((field: any) => renderField(field, sectionApproved || formData.sameAsCurrent === 'true'))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {currentSection.fields
                        .filter((f: any) => f.enabled)
                        .map((field: any) => renderField(field, sectionApproved))}
                    </div>
                  )}
                </fieldset>
              </div>
            )}

            {/* ── Review & Submit step ── */}
            {isReviewStep && (
              <div className="space-y-6">
                <h3 className="text-sm font-bold text-slate-300 border-b border-slate-800 pb-3 onboarding-review-title">
                  Final Review & Submit
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {configSections.map(sec => {
                    const approved = isSectionApproved(sec.id);
                    const enabledFields = sec.fields.filter((f: any) => f.enabled && f.type !== 'file');
                    const fileFields = sec.id === 'EDUCATION' ? [] : sec.fields.filter((f: any) => f.enabled && f.type === 'file');
                    return (
                      <div key={sec.id} className="bg-slate-950/30 p-4 rounded-xl border border-slate-800/40 space-y-2 onboarding-review-card">
                        <div className="flex items-center gap-2 mb-3">
                          <h4 className="font-bold text-indigo-400 uppercase tracking-wider text-[10px]">
                            {sec.title?.replace(/^Section \d+(\.\d+)? - /i, '') ?? sec.id}
                          </h4>
                          {approved && (
                            <span className="px-1.5 py-0.5 bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 rounded text-[8px] font-bold onboarding-badge-success">APPROVED</span>
                          )}
                        </div>
                        {sec.id === 'EDUCATION' ? (() => {
                          const configFormat = sec.fields.find((f: any) => f.key === 'educationQualification')?.format;
                          const activeQuals = configFormat ? configFormat.split(',').map((x: string) => x.trim()).filter(Boolean) : ['Below 10th', '10th', '12th', 'ITI', 'Diploma', 'Graduate', 'Post Graduate'];
                          const showBoard = sec.fields.find((f: any) => f.key === 'educationBoard')?.enabled;
                          const showPassing = sec.fields.find((f: any) => f.key === 'educationPassingYear')?.enabled;
                          const showPercentage = sec.fields.find((f: any) => f.key === 'educationPercentage')?.enabled;
                          const showDoc = sec.fields.find((f: any) => f.key === 'educationDoc')?.enabled;

                          return activeQuals.map((qual: string) => (
                            <div key={qual} className="border-t border-slate-800/60 pt-2 mt-2 first:border-0 first:pt-0 first:mt-0 onboarding-review-divider">
                              <span className="font-semibold text-indigo-400 text-[10px] block uppercase onboarding-review-sub-title">{qual}</span>
                              {showBoard && (
                                <div className="text-[11px] mt-0.5">
                                  <span className="text-slate-500 onboarding-review-label">Board/University: </span>
                                  <span className="text-slate-300 onboarding-review-value">{formData[`educationBoard_${qual}`] || '—'}</span>
                                </div>
                              )}
                              {showPassing && (
                                <div className="text-[11px]">
                                  <span className="text-slate-500 onboarding-review-label">Passing Year: </span>
                                  <span className="text-slate-300 onboarding-review-value">{formData[`educationPassingYear_${qual}`] || '—'}</span>
                                </div>
                              )}
                              {showPercentage && (
                                <div className="text-[11px]">
                                  <span className="text-slate-500 onboarding-review-label">Percentage/CGPA: </span>
                                  <span className="text-slate-300 onboarding-review-value">{formData[`educationPercentage_${qual}`] || '—'}</span>
                                </div>
                              )}
                              {showDoc && (
                                <div className="text-[11px] flex items-center gap-1.5 mt-0.5">
                                  <span className="text-slate-500 onboarding-review-label">Certificate: </span>
                                  {formData[`educationDoc_${qual}`] ? (
                                    <span className="text-emerald-400 onboarding-badge-text-success">✓ Uploaded</span>
                                  ) : (
                                    <span className="text-red-400 onboarding-badge-text-danger">✗ Missing</span>
                                  )}
                                </div>
                              )}
                            </div>
                          ));
                        })() : sec.id === 'DECLARATION' ? (
                          <div className="space-y-1.5 text-xs">
                            <div>
                              <span className="text-slate-500 onboarding-review-label">Employee Declaration: </span>
                              <span className="font-semibold text-slate-300 onboarding-review-value">{formData.employee_declaration === 'true' ? '☑ I declare that the information provided is true and correct.' : '☐ Not Declared'}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 onboarding-review-label">Terms & Conditions: </span>
                              <span className="font-semibold text-slate-300 onboarding-review-value">{formData.terms_conditions === 'true' ? '☑ Accepted' : '☐ Not Accepted'}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 onboarding-review-label">Digital Signature: </span>
                              <span className="font-semibold text-slate-300 onboarding-review-value">{formData.digital_signature || '—'}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 onboarding-review-label">Submission Date: </span>
                              <span className="font-semibold text-slate-300 font-mono onboarding-review-value">{formData.submission_date || '15-Jul-2026 10:35 AM'}</span>
                            </div>
                          </div>
                        ) : (
                          <>
                            {enabledFields.map((f: any) => (
                              <div key={f.key} className="text-xs">
                                <span className="text-slate-500 onboarding-review-label">{f.label}: </span>
                                <span className="font-semibold text-slate-300 onboarding-review-value">{formData[f.key] || '—'}</span>
                              </div>
                            ))}
                          </>
                        )}
                        {fileFields.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {fileFields.map((f: any) => {
                              if (f.key === 'aadhaarDoc') {
                                const uploadedFront = !!documents['AADHAAR_FRONT'] || !!localFiles['aadhaarDocFront'];
                                const uploadedBack = !!documents['AADHAAR_BACK'] || !!localFiles['aadhaarDocBack'];
                                return (
                                  <Fragment key={f.key}>
                                    <span
                                      className={`inline-flex items-center justify-center px-2 py-1 rounded-md text-[10px] font-medium shadow-sm border ${
                                        uploadedFront
                                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                          : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400'
                                      }`}
                                    >
                                      Aadhaar Front {uploadedFront ? '✓' : '✗'}
                                    </span>
                                    <span
                                      className={`inline-flex items-center justify-center px-2 py-1 rounded-md text-[10px] font-medium shadow-sm border ${
                                        uploadedBack
                                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                          : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400'
                                      }`}
                                    >
                                      Aadhaar Back {uploadedBack ? '✓' : '✗'}
                                    </span>
                                  </Fragment>
                                );
                              }
                              if (f.key === 'educationDoc') {
                                const uploaded = Object.keys(formData).some(k => k.startsWith('educationDoc_') && formData[k]) ||
                                                 Object.keys(localFiles).some(k => k.startsWith('educationDoc_') && localFiles[k]);
                                return (
                                  <span
                                    key={f.key}
                                    className={`inline-flex items-center justify-center px-2 py-1 rounded-md text-[10px] font-medium shadow-sm border ${
                                      uploaded
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                        : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400'
                                    }`}
                                  >
                                    {f.label} {uploaded ? '✓' : '✗'}
                                  </span>
                                );
                              }
                              const docType = FILE_DOC_TYPE_MAP[f.key] ?? f.key.toUpperCase();
                              const uploaded = !!documents[docType] || !!localFiles[f.key];
                              return (
                                <span
                                  key={f.key}
                                  className={`inline-flex items-center justify-center px-2 py-1 rounded-md text-[10px] font-medium shadow-sm border ${
                                    uploaded
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                                      : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400'
                                  }`}
                                >
                                  {f.label} {uploaded ? '✓' : '✗'}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {!isSubmitted && (
                  <button
                    onClick={handleSubmitApplication}
                    disabled={loading}
                    className="w-full flex justify-center items-center gap-2 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-xs font-semibold hover:opacity-90 transition-all"
                  >
                    {loading ? <Loader2 className="animate-spin" size={14} /> : hrMode ? 'Complete & Send for HR Approval' : 'Submit Onboarding Application'}
                  </button>
                )}

                {hrMode && appData?.status === 'SUBMITTED' && (
                  <div className="relative text-center py-6 px-4 bg-gradient-to-b from-emerald-50 to-white border border-emerald-100 rounded-2xl shadow-sm overflow-hidden mt-4">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 to-teal-400"></div>
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mb-3 shadow-sm ring-4 ring-emerald-50">
                      <CheckCircle2 size={24} strokeWidth={2.5} />
                    </div>
                    <h4 className="text-lg font-bold text-slate-800 mb-1">Application Submitted!</h4>
                    <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                      HR has been notified. We will review your file and update you shortly.
                    </p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      
      {/* Need HR Assistance Button */}
      {!hrMode && !isSubmitted && !['HR_ASSISTANCE_REQUIRED', 'HR_COMPLETING'].includes(appData?.status) && (
        <div className="flex justify-end mt-4 mb-2">
          <button
            onClick={() => setHrAssistanceModalOpen(true)}
            className="text-xs font-semibold text-slate-500 hover:text-amber-500 transition-colors flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-slate-800/50"
          >
            <AlertCircle size={14} /> Need HR Assistance?
          </button>
        </div>
      )}

      {/* Footer navigation */}
      <div className="flex items-center justify-between mt-6">
        <button
          onClick={() => setStep(s => Math.max(0, s - 1))}
          disabled={step === 0}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-40 transition-all bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-750"
        >
          <ArrowLeft size={14} /> Previous
        </button>

        <div className="flex items-center gap-2">
          {/* Save Draft button (only on non-review, non-submitted steps) */}
          {!isReviewStep && !isSubmitted && !sectionApproved && (
            <button
              onClick={() => handleSaveDraft(false)}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 transition-all disabled:opacity-40"
            >
              {loading ? <Loader2 className="animate-spin" size={12} /> : <Save size={12} />}
              Save Draft
            </button>
          )}

          {!isReviewStep && (
            <button
              onClick={() => {
                if (!isSubmitted && !sectionApproved) {
                  handleSaveDraft(true);
                } else {
                  setStep(s => Math.min(s + 1, totalSteps - 1));
                }
              }}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-90 transition-all disabled:opacity-40"
            >
              {loading ? <Loader2 className="animate-spin" size={12} /> : <>Next <ArrowRight size={14} /></>}
            </button>
          )}

          {isReviewStep && step > 0 && (
            <button
              onClick={() => setStep(s => s + 0)} // already at review
              className="text-xs text-slate-500 font-mono"
            >
              {/* Spacer */}
            </button>
          )}
        </div>
      </div>

      {/* Camera Capture Modal Overlay */}
      <AnimatePresence>
        {cameraActive && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0F172A] p-6 shadow-2xl text-slate-100 flex flex-col items-center gap-4"
            >
              <div className="flex items-center justify-between w-full pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-slate-200">Take Photo</h3>
                <button
                  onClick={stopCamera}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {cameraError && (
                <div className="w-full text-center text-xs text-red-400 bg-red-500/5 border border-red-500/20 p-2.5 rounded-lg">
                  {cameraError}
                </div>
              )}

              <div className="w-full rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden aspect-[4/3] flex items-center justify-center relative">
                {cameraPhotoUrl ? (
                  <img src={cameraPhotoUrl} alt="Captured" className="w-full h-full object-cover" />
                ) : (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                )}
                <canvas ref={canvasRef} className="hidden" />
              </div>

              {cameraPhotoUrl ? (
                <div className="flex gap-3 mt-2 w-full">
                  <button
                    type="button"
                    onClick={usePhoto}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 transition-colors text-white cursor-pointer"
                  >
                    Use Photo
                  </button>
                  <button
                    type="button"
                    onClick={retakePhoto}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-[#4F46E5] hover:bg-[#4338CA] transition-colors text-white cursor-pointer"
                  >
                    Retake Photo
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-750 transition-colors text-slate-350 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex gap-3 mt-2 w-full">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 transition-colors text-white cursor-pointer"
                  >
                    <Camera size={14} /> Capture Photo
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 transition-colors text-slate-350 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </>
      )}

      {/* HR Assistance Modal */}
      <AnimatePresence>
        {hrAssistanceModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-200">Request HR Assistance</h3>
                <button
                  onClick={() => setHrAssistanceModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-800"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleRequestAssistance} className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Reason for Assistance <span className="text-rose-400">*</span></label>
                  <select
                    value={hrAssistanceReason}
                    onChange={(e) => setHrAssistanceReason(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-xl text-xs px-3.5 py-2.5 text-slate-300 focus:border-indigo-500 focus:outline-none"
                    required
                  >
                    <option value="">— Select Reason —</option>
                    <option value="Issues uploading documents">Issues uploading documents</option>
                    <option value="Do not have required documents">Do not have required documents</option>
                    <option value="Information mismatch">Information mismatch</option>
                    <option value="Technical error">Technical error</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Additional Message (Optional)</label>
                  <textarea
                    value={hrAssistanceMessage}
                    onChange={(e) => setHrAssistanceMessage(e.target.value)}
                    placeholder="Briefly explain your issue..."
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-xl text-xs px-3.5 py-2.5 text-slate-300 focus:border-indigo-500 focus:outline-none min-h-[80px]"
                  />
                </div>

                <div className="flex gap-3 mt-2">
                  <button
                    type="submit"
                    disabled={hrAssistanceSubmitting || !hrAssistanceReason}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 transition-colors text-white disabled:opacity-50"
                  >
                    {hrAssistanceSubmitting ? <Loader2 className="animate-spin" size={14} /> : 'Submit Request'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHrAssistanceModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 transition-colors text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

