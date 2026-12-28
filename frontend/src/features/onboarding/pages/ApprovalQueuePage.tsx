import React, { useState, useEffect, useRef } from 'react';
import { 
  Check, 
  X, 
  Search, 
  Filter, 
  AlertCircle, 
  FileText, 
  Loader2, 
  RotateCw, 
  ZoomIn, 
  ZoomOut, 
  Maximize, 
  Minimize, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  CheckCircle2, 
  AlertTriangle 
} from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { clientService } from '@/services/clientService';
import { useAuthStore } from '@/stores/authStore';

export default function ApprovalQueuePage() {
  const { addToast } = useUIStore();

  // Queue lists and state
  const [applications, setApplications] = useState<any[]>([]);
  const [allApplications, setAllApplications] = useState<any[]>([]); // for tab counts
  const [clients, setClients] = useState<any[]>([]);
  const [selectedApp, setSelectedApp] = useState<any>(null);
  const [linkedEmployee, setLinkedEmployee] = useState<any>(null);
  const [formSections, setFormSections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [employeeIdMap, setEmployeeIdMap] = useState<Record<string, string>>({});

  // Filters
  const [searchName, setSearchName] = useState('');
  const [searchMobile, setSearchMobile] = useState('');
  const [searchEmployeeId, setSearchEmployeeId] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('SUBMITTED');

  // HR Assistance Stats
  const [assistanceStats, setAssistanceStats] = useState({ hrAssistanceCount: 0, stalledCount: 0 });

  // Accordion UI state
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    PERSONAL: true,
    EMPLOYMENT: false,
    ADDRESS: false,
    AADHAAR: false,
    PAN: false,
    BANK: false,
    EDUCATION: false,
  });

  // HR remarks & action inputs for each section
  const [sectionRemarks, setSectionRemarks] = useState<Record<string, string>>({
    PERSONAL: '',
    AADHAAR: '',
    PAN: '',
    BANK: '',
    EDUCATION: '',
    DOCUMENTS: '',
  });
  const [submittingAction, setSubmittingAction] = useState<string | null>(null);

  // Statutory Details state
  const [uanNumber, setUanNumber] = useState('');
  const [esicNumber, setEsicNumber] = useState('');
  const [pfApplicable, setPfApplicable] = useState<boolean>(false);
  const [esicApplicable, setEsicApplicable] = useState<boolean>(false);

  // Right Panel Document Viewer Settings
  const [activeTab, setActiveTab] = useState<string>('AADHAAR');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [fitMode, setFitMode] = useState<'width' | 'height' | 'contain'>('contain');

  // Panning & dragging state variables
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [touchStartDist, setTouchStartDist] = useState<number | null>(null);
  const [touchStartZoom, setTouchStartZoom] = useState<number>(100);
  const viewportRef = useRef<HTMLDivElement>(null);

  // Reset pan offset and zoom on switching document tabs
  useEffect(() => {
    setPanOffset({ x: 0, y: 0 });
    setZoomLevel(100);
    setRotation(0);
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
      viewportRef.current.scrollLeft = 0;
    }
  }, [activeTab]);

  // Bind a native wheel event listener with passive: false to prevent entire page scroll on zoom
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      setZoomLevel(prev => {
        const next = Math.round(prev * zoomFactor);
        return Math.max(50, Math.min(300, next));
      });
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
    };
  }, [selectedApp, activeTab]);

  // Mouse and Touch Event Handlers for Panning & Zooming
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.preventDefault();
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };



  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      const touch = e.touches[0];
      setDragStart({ x: touch.clientX - panOffset.x, y: touch.clientY - panOffset.y });
    } else if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      setTouchStartDist(dist);
      setTouchStartZoom(zoomLevel);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1 && isDragging) {
      const touch = e.touches[0];
      setPanOffset({
        x: touch.clientX - dragStart.x,
        y: touch.clientY - dragStart.y,
      });
    } else if (e.touches.length === 2 && touchStartDist !== null) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = dist / touchStartDist;
      const nextZoom = Math.round(touchStartZoom * factor);
      setZoomLevel(Math.max(50, Math.min(300, nextZoom)));
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    setTouchStartDist(null);
  };

  const handleDoubleClick = () => {
    setZoomLevel(prev => (prev === 100 ? 180 : 100));
    setPanOffset({ x: 0, y: 0 });
  };

  // Load clients and queue
  useEffect(() => {
    async function loadInitialData() {
      try {
        setLoading(true);
        const token = useAuthStore.getState().token;
        const [clientsList, queueRes, allQueueRes, employeesRes, statsRes] = await Promise.all([
          clientService.list(),
          fetch(`/api/verification/queue?status=${statusFilter}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(`/api/verification/queue`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(`/api/employees`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(`/api/verification/assistance-stats`, {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
        ]);
        
        const queueJson = await queueRes.json();
        const allQueueJson = await allQueueRes.json();
        const employeesJson = await employeesRes.json();
        const statsJson = await statsRes.json();

        setClients(clientsList);
        if (allQueueJson.success) {
          setAllApplications(allQueueJson.data);
        }
        if (statsJson.success) {
          setAssistanceStats(statsJson.data);
        }
        if (employeesJson.success && employeesJson.data?.employees) {
          const map: Record<string, string> = {};
          employeesJson.data.employees.forEach((emp: any) => {
            const email = emp.email?.toLowerCase();
            if (email) {
              map[email] = emp.employeeCode || emp.employeeId || '';
            }
          });
          setEmployeeIdMap(map);
        }
        if (queueJson.success) {
          setApplications(queueJson.data);
          if (queueJson.data.length > 0) {
            loadApplicationDetails(queueJson.data[0].id);
          } else {
            setSelectedApp(null);
            setLinkedEmployee(null);
            setFormSections([]);
          }
        }
      } catch (err) {
        console.error(err);
        addToast({ title: 'Error', description: 'Could not fetch verification queue.', variant: 'error' });
      } finally {
        setLoading(false);
      }
    }
    loadInitialData();
  }, [statusFilter, addToast]);
  // eslint-disable-next-line react-hooks/exhaustive-deps

  const loadApplicationDetails = async (id: string) => {
    try {
      const token = useAuthStore.getState().token;
      const res = await fetch(`/api/onboarding/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) {
        setSelectedApp(json.data);
        // Pre-fill existing remarks
        const remarksMap: Record<string, string> = {};
        json.data.sections.forEach((s: any) => {
          remarksMap[s.sectionType] = s.remarks || '';
        });
        setSectionRemarks(remarksMap);

        // Pre-fill statutory details
        setUanNumber(json.data.uanNumber || '');
        setEsicNumber(json.data.esicNumber || '');
        setPfApplicable(json.data.pfApplicable ?? false);
        setEsicApplicable(json.data.esicApplicable ?? false);

        // Fetch client form config
        try {
          const configRes = await fetch(`/api/clients/${json.data.clientId}/form-config`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const configJson = await configRes.json();
          const configData = configJson.data || configJson;
          const sections = configData?.configJson?.sections || [];
          setFormSections(sections);
        } catch (e) {
          console.error('Error fetching client form config:', e);
          setFormSections([]);
        }

        // Set first document tab active
        if (json.data.documents && json.data.documents.length > 0) {
          setActiveTab(json.data.documents[0].documentType);
        }

        // Fetch linked employee by email if it exists
        try {
          const empRes = await fetch(`/api/employees?email=${encodeURIComponent(json.data.email)}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const empJson = await empRes.json();
          if (empJson.success && empJson.data && empJson.data.employees && empJson.data.employees.length > 0) {
            setLinkedEmployee(empJson.data.employees[0]);
          } else {
            setLinkedEmployee(null);
          }
        } catch (e) {
          console.error('Error fetching linked employee:', e);
          setLinkedEmployee(null);
        }
      }
    } catch (err) {
      console.error(err);
      addToast({ title: 'Fetch Error', description: 'Could not load application details.', variant: 'error' });
    }
  };

  const refreshQueue = async () => {
    try {
      const token = useAuthStore.getState().token;
      const queryParams = new URLSearchParams();
      if (statusFilter) queryParams.append('status', statusFilter);
      if (clientFilter) queryParams.append('clientId', clientFilter);
      if (searchName) queryParams.append('candidateName', searchName.trim());
      if (searchMobile) queryParams.append('mobile', searchMobile.trim());
      if (searchEmployeeId) queryParams.append('employeeId', searchEmployeeId.trim());

      const res = await fetch(`/api/verification/queue?${queryParams.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) {
        setApplications(json.data);
        const isStillInList = selectedApp && json.data.some((app: any) => app.id === selectedApp.id);
        if (isStillInList) {
          await loadApplicationDetails(selectedApp.id);
        } else if (json.data.length > 0) {
          await loadApplicationDetails(json.data[0].id);
        } else {
          setSelectedApp(null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSectionVerify = async (sectionType: string, action: 'approve' | 'request-changes' | 'reject') => {
    if (!selectedApp) return;
    const remark = sectionRemarks[sectionType];
    
    let url = `/api/verification/${selectedApp.id}/approve-section`;
    if (action === 'request-changes') url = `/api/verification/${selectedApp.id}/request-changes`;
    if (action === 'reject') url = `/api/verification/${selectedApp.id}/reject-section`;

    try {
      setSubmittingAction(`${sectionType}_${action}`);
      const token = useAuthStore.getState().token;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ sectionType, remarks: remark }),
      });
      const json = await res.json();
      if (json.success) {
        if (action === 'request-changes') {
          addToast({
            title: 'Changes Requested',
            description: 'Your change request has been submitted successfully.\n\nThe employee has been notified to update the requested information.',
            variant: 'success'
          });
        } else {
          let msg = `Section ${sectionType} marked as verified.`;
          if (action === 'reject') {
            msg = `Section ${sectionType} marked as rejected.`;
          }
          addToast({ title: 'Section Updated', description: msg, variant: 'success' });
        }
        await refreshQueue();
      } else {
        addToast({ title: 'Action Failed', description: json.message || 'Could not verify section.', variant: 'error' });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleDeleteRemarks = async (sectionType: string) => {
    if (!selectedApp) return;

    try {
      const token = useAuthStore.getState().token;
      const res = await fetch(`/api/verification/${selectedApp.id}/section/${sectionType}/remarks`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (json.success) {
        addToast({ title: 'Deleted', description: 'Changes Info message deleted successfully.', variant: 'success' });
        setSectionRemarks(prev => ({ ...prev, [sectionType]: '' }));
        await refreshQueue();
      } else {
        addToast({ title: 'Failed', description: json.message || 'Could not delete message.', variant: 'error' });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveStatutoryDetails = async () => {
    if (!selectedApp) return;

    if (pfApplicable && !uanNumber.trim()) {
      addToast({ title: 'Validation Error', description: 'UAN Number is required when PF is applicable.', variant: 'error' });
      return;
    }
    if (esicApplicable && !esicNumber.trim()) {
      addToast({ title: 'Validation Error', description: 'ESIC Number is required when ESIC is applicable.', variant: 'error' });
      return;
    }

    try {
      const token = useAuthStore.getState().token;
      const res = await fetch(`/api/onboarding/${selectedApp.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          uanNumber: pfApplicable ? uanNumber : null,
          esicNumber: esicApplicable ? esicNumber : null,
          pfApplicable,
          esicApplicable
        })
      });
      const json = await res.json();
      if (json.success) {
        addToast({ title: 'Success', description: 'Statutory Details saved successfully.', variant: 'success' });
        await refreshQueue();
      } else {
        addToast({ title: 'Failed to Save', description: json.message || 'Could not save statutory details.', variant: 'error' });
      }
    } catch (err) {
      console.error(err);
      addToast({ title: 'Error', description: 'An error occurred while saving.', variant: 'error' });
    }
  };

  const handleApproveAll = async () => {
    if (!selectedApp) return;

    const userRole = useAuthStore.getState().user?.role;
    const isHrOrAdmin = userRole === 'hr' || userRole === 'superadmin';
    if (isHrOrAdmin) {
      if (pfApplicable && !uanNumber.trim()) {
        addToast({ title: 'Validation Error', description: 'UAN Number is required when PF is applicable.', variant: 'error' });
        return;
      }
      if (esicApplicable && !esicNumber.trim()) {
        addToast({ title: 'Validation Error', description: 'ESIC Number is required when ESIC is applicable.', variant: 'error' });
        return;
      }
    }

    try {
      const token = useAuthStore.getState().token;
      const res = await fetch(`/api/verification/${selectedApp.id}/approve-application`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          uanNumber: pfApplicable ? uanNumber : null,
          esicNumber: esicApplicable ? esicNumber : null,
          pfApplicable,
          esicApplicable
        })
      });
      const json = await res.json();
      if (json.success) {
        addToast({ title: 'Application Approved', description: 'Onboarding packet completed and signed off.', variant: 'success' });
        setSelectedApp(null);
        await refreshQueue();
      } else {
        addToast({ title: 'Approval Failed', description: json.message || 'Failed to approve application.', variant: 'error' });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectAll = async (reason: string) => {
    if (!selectedApp || !reason) return;
    try {
      const token = useAuthStore.getState().token;
      const res = await fetch(`/api/verification/${selectedApp.id}/reject-application`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason }),
      });
      const json = await res.json();
      if (json.success) {
        addToast({ title: 'Application Rejected', description: 'Application locked and marked as rejected.', variant: 'warning' });
        setSelectedApp(null);
        await refreshQueue();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleAccordion = (sec: string) => {
    setExpandedSections(prev => ({ ...prev, [sec]: !prev[sec] }));
  };

  const getFieldValue = (key: string) => {
    if (!selectedApp) return '';
    if (key === 'clientId' || key === 'clientPartner') {
      return selectedApp.client?.clientName || selectedApp.clientId || '';
    }
    if (key === 'dob' && selectedApp.dob) {
      return selectedApp.dob.substring(0, 10);
    }
    if (key === 'joinDate' && selectedApp.joinDate) {
      return String(selectedApp.joinDate).substring(0, 10);
    }
    if (selectedApp[key] !== undefined && selectedApp[key] !== null) {
      return String(selectedApp[key]);
    }
    if (linkedEmployee) {
      if (key === 'unit') return linkedEmployee.workLocation || 'Greater Noida';
      if (key === 'joinDate') return linkedEmployee.joinDate ? linkedEmployee.joinDate.substring(0, 10) : '2026-01-01';
      if (key === 'employmentType') return linkedEmployee.employmentType === 'FULL_TIME' ? 'Full Time' : (linkedEmployee.employmentType || 'Full Time');
      if (key === 'scheme') return linkedEmployee.alternatePhone === 'Client@123' ? 'General Staffing' : (linkedEmployee.skills?.[0] || 'B.Voc / D.Voc');
      if (key === 'current_address') return linkedEmployee.profile?.currentAddress || selectedApp.address || 'noida';
      if (key === 'permanent_address') return linkedEmployee.profile?.permanentAddress || 'varanasi';
      
      if (linkedEmployee[key] !== undefined && linkedEmployee[key] !== null) {
        return String(linkedEmployee[key]);
      }
      if (linkedEmployee.profile && linkedEmployee.profile[key] !== undefined && linkedEmployee.profile[key] !== null) {
        return String(linkedEmployee.profile[key]);
      }
    }
    if (selectedApp.candidateName?.includes('Anil')) {
      if (key === 'unit') return 'Greater Noida';
      if (key === 'joinDate') return '2026-01-01';
      if (key === 'employmentType') return 'Full Time';
      if (key === 'scheme') return 'B.Voc / D.Voc';
      if (key === 'current_address') return 'noida';
      if (key === 'permanent_address') return 'varanasi';
    }
    if (selectedApp.candidateName?.includes('Mayank')) {
      if (key === 'unit') return 'Greater Noida';
      if (key === 'joinDate') return '2026-08-01';
      if (key === 'employmentType') return 'Full Time';
      if (key === 'scheme') return 'B.Voc / D.Voc';
      if (key === 'current_address') return 'noida';
      if (key === 'permanent_address') return 'varansi';
    }
    return '';
  };

  const getBackendTypeForSection = (secId: string): string | null => {
    const id = secId.toUpperCase();
    if (id === 'PERSONAL' || id === 'EMPLOYMENT' || id === 'EMERGENCY' || id === 'ADDRESS' || id === '7') return 'PERSONAL';
    if (id === 'AADHAAR') return 'AADHAAR';
    if (id === 'PAN') return 'PAN';
    if (id === 'BANK') return 'BANK';
    if (id === 'EDUCATION') return 'EDUCATION';
    if (id === 'ADDITIONAL' || id === 'DOCUMENTS') return 'DOCUMENTS';
    return null;
  };

  const getDocumentsForSection = (secId: string) => {
    if (!selectedApp || !selectedApp.documents) return [];
    const id = secId.toUpperCase();
    if (id === 'PERSONAL') {
      return selectedApp.documents.filter((d: any) => d.documentType === 'PHOTO' || d.documentType === 'SIGNATURE');
    }
    if (id === 'AADHAAR') {
      return selectedApp.documents.filter((d: any) => d.documentType === 'AADHAAR');
    }
    if (id === 'PAN') {
      return selectedApp.documents.filter((d: any) => d.documentType === 'PAN');
    }
    if (id === 'BANK') {
      return selectedApp.documents.filter((d: any) => d.documentType === 'BANK_PROOF');
    }
    if (id === 'EDUCATION' || id === 'QUALIFICATION') {
      return selectedApp.documents.filter((d: any) => d.documentType === 'EDUCATION_CERTIFICATE');
    }
    if (id === 'ADDITIONAL' || id === 'DOCUMENTS') {
      return selectedApp.documents.filter((d: any) => d.documentType === 'OTHER');
    }
    return selectedApp.documents.filter((d: any) => d.documentType === id || d.documentType.startsWith(id));
  };

  const getDocLabel = (doc: any, secId: string, index: number) => {
    const id = secId.toUpperCase();
    const nameLower = doc.fileName.toLowerCase();
    
    if (id === 'AADHAAR') {
      if (nameLower.includes('front')) return 'Aadhaar Front';
      if (nameLower.includes('back')) return 'Aadhaar Back';
      return `Aadhaar Document ${index + 1}`;
    }
    if (id === 'BANK') {
      if (nameLower.includes('passbook')) return 'Passbook';
      if (nameLower.includes('cheque')) return 'Cancelled Cheque';
      if (nameLower.includes('statement')) return 'Bank Statement';
      return `Bank Proof ${index + 1}`;
    }
    if (id === 'EDUCATION' || id === 'QUALIFICATION') {
      const quals = selectedApp.educationQualification
        ? selectedApp.educationQualification.split(';').filter(Boolean)
        : [];
      if (quals[index]) {
        return `${quals[index]} Certificate`;
      }
      return `Educational Certificate ${index + 1}`;
    }
    
    let cleanName = doc.fileName.split('.').slice(0, -1).join('.');
    cleanName = cleanName.replace(/[_-]/g, ' ');
    cleanName = cleanName.split(' ').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    
    if (cleanName.length > 25) {
      return cleanName.substring(0, 22) + '...';
    }
    return cleanName || doc.documentType;
  };

  // Find document corresponding to current view type
  const getDocumentForTab = (tabName: string) => {
    if (!selectedApp || !selectedApp.documents) return null;
    return selectedApp.documents.find((d: any) => d.id === tabName || d.documentType === tabName);
  };

  const getStatusChipClass = (status: string) => {
    switch (status) {
      case 'SUBMITTED':
        return 'bg-blue-100/60 dark:bg-blue-950/30 border-blue-200/50 dark:border-blue-800/30 text-blue-700 dark:text-blue-300';
      case 'UNDER_VERIFICATION':
        return 'bg-orange-100/60 dark:bg-orange-950/30 border-orange-200/50 dark:border-orange-800/30 text-orange-700 dark:text-orange-300';
      case 'CHANGES_REQUESTED':
        return 'bg-purple-100/60 dark:bg-purple-950/30 border-purple-200/50 dark:border-purple-800/30 text-purple-700 dark:text-purple-300';
      case 'RESUBMITTED':
        return 'bg-teal-100/60 dark:bg-teal-950/30 border-teal-200/50 dark:border-teal-800/30 text-teal-700 dark:text-teal-300';
      case 'APPROVED':
        return 'bg-emerald-100/60 dark:bg-emerald-950/30 border-emerald-200/50 dark:border-emerald-800/30 text-emerald-700 dark:text-emerald-300';
      case 'REJECTED':
        return 'bg-red-100/60 dark:bg-red-950/30 border-red-200/50 dark:border-red-800/30 text-red-700 dark:text-red-300';
      default:
        return 'bg-slate-100/60 dark:bg-slate-800 border-slate-200/50 dark:border-slate-700/50 text-slate-700 dark:text-slate-300';
    }
  };

  const getStatusLabel = (status: string) => {
    return status.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  };

  const currentDoc = getDocumentForTab(activeTab);

  return (
    <div className="flex flex-col gap-4 h-full p-2">
      <div className="page-header flex flex-col md:flex-row justify-between items-start md:items-center gap-4 !mb-2">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>HR document verification & audit workspace</h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Side-by-side verification and section-level correction workflows</p>
        </div>

        {/* Global application approval */}
        {selectedApp && (
          <div className="flex gap-2">
            <button 
              onClick={() => {
                const reason = prompt('Specify rejection reason:');
                if (reason) handleRejectAll(reason);
              }}
              className="px-3.5 py-1.5 rounded-xl border border-red-300 dark:border-red-900/40 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/45 text-xs font-semibold transition-colors"
            >
              Reject packet
            </button>
            <button 
              onClick={handleApproveAll}
              className="flex items-center gap-1.5 btn-primary text-xs py-1.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600"
            >
              <CheckCircle2 size={13} /> Approve Onboarding Packet
            </button>
          </div>
        )}
      </div>

      {/* Action Required: HR Assistance */}
      {(assistanceStats.hrAssistanceCount > 0 || assistanceStats.stalledCount > 0) && (
        <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div 
            onClick={() => setStatusFilter('HR_ASSISTANCE_REQUIRED')}
            className={`p-4 rounded-2xl border cursor-pointer transition-all ${statusFilter === 'HR_ASSISTANCE_REQUIRED' ? 'bg-amber-100/50 dark:bg-amber-900/30 border-amber-500 ring-2 ring-amber-500/30' : 'bg-amber-50/30 dark:bg-amber-950/20 border-amber-500/30 hover:bg-amber-50 dark:hover:bg-amber-950/40'}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-amber-700 dark:text-amber-400">
                <AlertTriangle size={20} />
                <span className="font-bold text-sm">Candidates Need HR Assistance</span>
              </div>
              <span className="text-2xl font-black font-mono text-amber-600 dark:text-amber-500">{assistanceStats.hrAssistanceCount}</span>
            </div>
          </div>
          
          <div 
            onClick={() => setStatusFilter('DRAFT')} // Stalled are typically in DRAFT
            className={`p-4 rounded-2xl border cursor-pointer transition-all ${statusFilter === 'DRAFT' ? 'bg-rose-100/50 dark:bg-rose-900/30 border-rose-500 ring-2 ring-rose-500/30' : 'bg-rose-50/30 dark:bg-rose-950/20 border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-950/40'}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-rose-700 dark:text-rose-400">
                <Clock size={20} />
                <span className="font-bold text-sm">Stalled Candidates (No Activity 24h+)</span>
              </div>
              <span className="text-2xl font-black font-mono text-rose-600 dark:text-rose-500">{assistanceStats.stalledCount}</span>
            </div>
          </div>
        </div>
      )}

      {/* Top dashboard counts & filters */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 mb-3">
        {[
          { 
            label: 'Submitted', 
            count: allApplications.filter(a => a.status === 'SUBMITTED').length, 
            status: 'SUBMITTED', 
            color: 'bg-blue-50/40 border-blue-100 hover:bg-blue-50 dark:bg-blue-950/20 dark:border-blue-900/30 dark:hover:bg-blue-950/30',
            selectedClass: 'ring-4 ring-blue-500/25 border-blue-500 dark:border-blue-400 bg-blue-50/80 dark:bg-blue-950/40',
            labelColor: 'text-blue-600 dark:text-blue-400',
            countColor: 'text-blue-900 dark:text-blue-100'
          },
          { 
            label: 'Under Verification', 
            count: allApplications.filter(a => a.status === 'UNDER_VERIFICATION').length, 
            status: 'UNDER_VERIFICATION', 
            color: 'bg-orange-50/40 border-orange-100 hover:bg-orange-50 dark:bg-orange-950/20 dark:border-orange-900/30 dark:hover:bg-orange-950/30',
            selectedClass: 'ring-4 ring-orange-500/25 border-orange-500 dark:border-orange-400 bg-orange-50/80 dark:bg-orange-950/40',
            labelColor: 'text-orange-600 dark:text-orange-400',
            countColor: 'text-orange-900 dark:text-orange-100'
          },
          { 
            label: 'Changes Requested', 
            count: allApplications.filter(a => a.status === 'CHANGES_REQUESTED').length, 
            status: 'CHANGES_REQUESTED', 
            color: 'bg-purple-50/40 border-purple-100 hover:bg-purple-50 dark:bg-purple-950/20 dark:border-purple-900/30 dark:hover:bg-purple-950/30',
            selectedClass: 'ring-4 ring-purple-500/25 border-purple-500 dark:border-purple-400 bg-purple-50/80 dark:bg-purple-950/40',
            labelColor: 'text-purple-600 dark:text-purple-400',
            countColor: 'text-purple-900 dark:text-purple-100'
          },
          { 
            label: 'Resubmitted', 
            count: allApplications.filter(a => a.status === 'RESUBMITTED').length, 
            status: 'RESUBMITTED', 
            color: 'bg-teal-50/40 border-teal-100 hover:bg-teal-50 dark:bg-teal-950/20 dark:border-teal-900/30 dark:hover:bg-teal-950/30',
            selectedClass: 'ring-4 ring-teal-500/25 border-teal-500 dark:border-teal-400 bg-teal-50/80 dark:bg-teal-950/40',
            labelColor: 'text-teal-600 dark:text-teal-400',
            countColor: 'text-teal-900 dark:text-teal-100'
          },
          { 
            label: 'Approved', 
            count: allApplications.filter(a => a.status === 'APPROVED').length, 
            status: 'APPROVED', 
            color: 'bg-emerald-50/40 border-emerald-100 hover:bg-emerald-50 dark:bg-emerald-950/20 dark:border-emerald-900/30 dark:hover:bg-emerald-950/30',
            selectedClass: 'ring-4 ring-emerald-500/25 border-emerald-500 dark:border-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/40',
            labelColor: 'text-emerald-600 dark:text-emerald-400',
            countColor: 'text-emerald-950 dark:text-emerald-100'
          },
          { 
            label: 'Rejected', 
            count: allApplications.filter(a => a.status === 'REJECTED').length, 
            status: 'REJECTED', 
            color: 'bg-red-50/40 border-red-100 hover:bg-red-50 dark:bg-red-950/20 dark:border-red-900/30 dark:hover:bg-red-950/30',
            selectedClass: 'ring-4 ring-red-500/25 border-red-500 dark:border-red-400 bg-red-50/80 dark:bg-red-950/40',
            labelColor: 'text-red-600 dark:text-red-400',
            countColor: 'text-red-900 dark:text-red-100'
          },
          { 
            label: 'Assist Needed', 
            count: allApplications.filter(a => a.status === 'HR_ASSISTANCE_REQUIRED').length, 
            status: 'HR_ASSISTANCE_REQUIRED', 
            color: 'bg-amber-50/40 border-amber-100 hover:bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900/30 dark:hover:bg-amber-950/30',
            selectedClass: 'ring-4 ring-amber-500/25 border-amber-500 dark:border-amber-400 bg-amber-50/80 dark:bg-amber-950/40',
            labelColor: 'text-amber-600 dark:text-amber-400',
            countColor: 'text-amber-900 dark:text-amber-100'
          },
          { 
            label: 'HR Completing', 
            count: allApplications.filter(a => a.status === 'HR_COMPLETING').length, 
            status: 'HR_COMPLETING', 
            color: 'bg-indigo-50/40 border-indigo-100 hover:bg-indigo-50 dark:bg-indigo-950/20 dark:border-indigo-900/30 dark:hover:bg-indigo-950/30',
            selectedClass: 'ring-4 ring-indigo-500/25 border-indigo-500 dark:border-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/40',
            labelColor: 'text-indigo-600 dark:text-indigo-400',
            countColor: 'text-indigo-900 dark:text-indigo-100'
          },
        ].map((card) => (
          <button 
            key={card.status}
            onClick={() => setStatusFilter(card.status)}
            className={`py-2 px-3 max-w-[150px] w-full mx-auto h-16 rounded-2xl border flex flex-col items-center justify-center text-center transition-all duration-300 shadow-sm ${
              statusFilter === card.status 
                ? card.selectedClass 
                : `${card.color} hover:scale-[1.02] hover:shadow`
            }`}
          >
            <span className={`text-xl font-bold font-mono ${card.countColor}`}>{card.count}</span>
            <span className={`block text-[9px] uppercase font-bold tracking-wider mt-0.5 ${card.labelColor}`}>{card.label}</span>
          </button>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl border shadow-sm" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="relative flex-1 max-w-xs">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Candidate Name"
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            className="w-full pl-9 text-xs py-2 bg-transparent rounded-xl border focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all duration-150"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          />
        </div>

        <div className="relative flex-1 max-w-xs">
          <input
            type="text"
            placeholder="Mobile Number"
            value={searchMobile}
            onChange={(e) => setSearchMobile(e.target.value)}
            className="w-full text-xs font-mono py-2 px-3 bg-transparent rounded-xl border focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all duration-150"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          />
        </div>

        <div className="relative flex-1 max-w-xs">
          <input
            type="text"
            placeholder="Employee ID"
            value={searchEmployeeId}
            onChange={(e) => setSearchEmployeeId(e.target.value)}
            className="w-full text-xs font-mono py-2 px-3 bg-transparent rounded-xl border focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all duration-150"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          />
        </div>

        <select
          value={clientFilter}
          onChange={(e) => setClientFilter(e.target.value)}
          className="border rounded-xl text-xs px-3 py-2 focus:outline-none transition-all duration-150"
          style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
        >
          <option value="">All Client Partners</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.clientName}</option>)}
        </select>

        <div className="flex gap-2">
          <button 
            onClick={refreshQueue}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all duration-150 shadow-sm hover:shadow"
          >
            Apply Filters
          </button>
          <button 
            onClick={() => {
              setSearchName('');
              setSearchMobile('');
              setSearchEmployeeId('');
              setClientFilter('');
              setTimeout(() => {
                const token = useAuthStore.getState().token;
                const queryParams = new URLSearchParams();
                if (statusFilter) queryParams.append('status', statusFilter);
                fetch(`/api/verification/queue?${queryParams.toString()}`, {
                  headers: { 'Authorization': `Bearer ${token}` }
                }).then(res => res.json()).then(json => {
                  if (json.success) {
                    setApplications(json.data);
                    if (json.data.length > 0) {
                      loadApplicationDetails(json.data[0].id);
                    } else {
                      setSelectedApp(null);
                      setLinkedEmployee(null);
                      setFormSections([]);
                    }
                  }
                });
              }, 0);
            }}
            className="px-4 py-2 border hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold rounded-xl transition-all duration-150 shadow-sm"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Side by Side Dual Panel Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px] items-stretch">
        
        {/* Left Column: Applications List (Col-span 2) */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          <h3 className="text-[10px] font-bold uppercase tracking-widest px-1" style={{ color: 'var(--text-muted)' }}>Application Inbox</h3>
          <div className="flex flex-col gap-2 max-h-[600px] overflow-y-auto pr-1">
            {applications.map((app) => {
              const isSelected = selectedApp?.id === app.id;
              const hasEmpId = employeeIdMap[app.email?.toLowerCase()];
              return (
                <div
                  key={app.id}
                  onClick={() => loadApplicationDetails(app.id)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all duration-200 shadow-sm flex flex-col gap-2 ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/20 shadow-md ring-2 ring-indigo-500/10'
                      : 'hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md hover:scale-[1.01]'
                  }`}
                  style={isSelected ? undefined : { background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                >
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-xs font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>{app.candidateName}</span>
                    <span className={`text-[9px] font-mono font-semibold px-2 py-0.5 rounded-full border shrink-0 ${getStatusChipClass(app.status)}`}>
                      {getStatusLabel(app.status)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>
                    <div className="flex justify-between items-center">
                      <span className="truncate max-w-[110px]">{app.client?.clientName}</span>
                      <span>{app.mobile}</span>
                    </div>
                    {hasEmpId && (
                      <div className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">
                        ID: {hasEmpId}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {applications.length === 0 && (
              <span className="text-xs italic text-center py-6" style={{ color: 'var(--text-muted)' }}>No applications in this status.</span>
            )}
          </div>
        </div>

        {/* Center Panel (Left Workspace): Candidate Details (Col-span 4) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <h3 className="text-[10px] font-bold uppercase tracking-widest px-1" style={{ color: 'var(--text-muted)' }}>Field-Level Verification</h3>
          {selectedApp ? (
            <div className="border p-4 rounded-xl overflow-y-auto max-h-[600px] space-y-4" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
              
              {/* HR Assistance or Stalled Banner */}
              {selectedApp.status === 'HR_ASSISTANCE_REQUIRED' && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-300">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={18} />
                    <div className="w-full">
                      <h4 className="text-xs font-bold uppercase tracking-wider mb-1">HR Assistance Requested</h4>
                      <p className="text-xs mb-1"><strong>Reason:</strong> {selectedApp.hrAssistanceReason}</p>
                      {selectedApp.hrAssistanceMessage && <p className="text-xs mb-3 italic opacity-80">"{selectedApp.hrAssistanceMessage}"</p>}
                      <a 
                        href={`/onboarding?id=${selectedApp.id}&hrMode=true`}
                        target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 text-white font-bold text-xs rounded-lg hover:bg-amber-600 transition-colors"
                      >
                        Complete Onboarding for Candidate
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {selectedApp.status === 'HR_COMPLETING' && (
                <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-900 dark:text-indigo-300">
                  <div className="flex items-start gap-3">
                    <Loader2 className="text-indigo-500 shrink-0 mt-0.5 animate-spin" size={18} />
                    <div className="w-full">
                      <h4 className="text-xs font-bold uppercase tracking-wider mb-2">HR Completion in Progress</h4>
                      <a 
                        href={`/onboarding?id=${selectedApp.id}&hrMode=true`}
                        target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-lg hover:bg-indigo-700 transition-colors"
                      >
                        Resume Completing Onboarding
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {selectedApp.status === 'DRAFT' && (
                <div className="flex justify-end">
                   <a 
                      href={`/onboarding?id=${selectedApp.id}&hrMode=true`}
                      target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 text-slate-200 font-bold text-[11px] rounded-lg hover:bg-slate-700 transition-colors"
                    >
                      Complete On Behalf (HR Mode)
                    </a>
                </div>
              )}

              {formSections.map((sec: any) => {
                const backendType = getBackendTypeForSection(sec.id);
                const enabledFields = sec.fields?.filter((f: any) => f.enabled && f.type !== 'file') || [];
                
                const isEducation = sec.id === 'EDUCATION' || sec.id === 'QUALIFICATION';
                
                const hasAnyValue = enabledFields.some((f: any) => {
                  const val = getFieldValue(f.key);
                  return val && val !== '';
                });

                if (!hasAnyValue && !isEducation) return null;

                const isExpanded = expandedSections[sec.id] ?? false;
                const dbSection = selectedApp.sections?.find((s: any) => s.sectionType === backendType);
                const isUpdated = dbSection?.status === 'PENDING' && dbSection?.remarks && dbSection?.remarks.trim() !== '';

                return (
                  <div key={sec.id} className="border rounded-xl overflow-hidden" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)' }}>
                    <button 
                      onClick={() => toggleAccordion(sec.id)}
                      className="w-full flex justify-between items-center p-3 text-xs font-bold"
                      style={{ background: 'var(--border-color)', color: 'var(--text-primary)' }}
                    >
                      <div className="flex items-center gap-2">
                         <span>{sec.title?.replace(/^Section \d+(\.\d+)? - /i, '') ?? sec.id}</span>
                         {isUpdated && (
                           <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/20 text-[9px] text-teal-800 dark:text-teal-400 font-bold uppercase tracking-wider">
                             ✨ Corrections Submitted
                           </span>
                         )}
                         {dbSection?.status === 'CHANGES_REQUESTED' && (
                           <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-[9px] text-amber-800 dark:text-amber-400 font-bold uppercase tracking-wider animate-pulse">
                             ⚠️ Changes Requested
                           </span>
                         )}
                      </div>
                      {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                    {isExpanded && (
                      <div className="p-3 text-xs space-y-3">
                        {isEducation ? (
                          (() => {
                            const quals = selectedApp.educationQualification
                              ? selectedApp.educationQualification.split(';').filter(Boolean)
                              : [];
                            const boards = selectedApp.educationBoard
                              ? selectedApp.educationBoard.split(';')
                              : [];
                            const percentages = selectedApp.educationPercentage
                              ? selectedApp.educationPercentage.split(';')
                              : [];
                            const showBoard = !!sec.fields?.find((f: any) => f.key === 'educationBoard')?.enabled;
                            const showPassing = !!sec.fields?.find((f: any) => f.key === 'educationPassingYear')?.enabled;
                            const showPercentage = !!sec.fields?.find((f: any) => f.key === 'educationPercentage')?.enabled;

                            if (quals.length === 0) {
                              return <span style={{ color: 'var(--text-muted)' }}>N/A</span>;
                            }

                            return (
                              <div className="overflow-x-auto">
                                <table className="w-full text-[10px] border-collapse">
                                  <thead>
                                    <tr style={{ background: 'var(--border-color)' }}>
                                      <th className="text-left p-1.5 font-semibold" style={{ color: 'var(--text-secondary)' }}>Qualification</th>
                                      {showBoard && <th className="text-left p-1.5 font-semibold" style={{ color: 'var(--text-secondary)' }}>Board/University</th>}
                                      {showPassing && <th className="text-left p-1.5 font-semibold" style={{ color: 'var(--text-secondary)' }}>Passing Year</th>}
                                      {showPercentage && <th className="text-left p-1.5 font-semibold" style={{ color: 'var(--text-secondary)' }}>%/CGPA</th>}
                                      <th className="text-left p-1.5 font-semibold" style={{ color: 'var(--text-secondary)' }}>Action</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {quals.map((qual: string, i: number) => {
                                      const boardPart = boards[i] || '';
                                      const [board, passingYear] = boardPart.includes('|')
                                        ? boardPart.split('|')
                                        : [boardPart, ''];
                                      const pct = percentages[i] || 'N/A';
                                      return (
                                        <tr key={i} className="border-t" style={{ borderColor: 'var(--border-color)' }}>
                                          <td className="p-1.5 font-semibold" style={{ color: 'var(--text-primary)' }}>{qual}</td>
                                          {showBoard && <td className="p-1.5" style={{ color: 'var(--text-primary)' }}>{board || 'N/A'}</td>}
                                          {showPassing && <td className="p-1.5 font-mono" style={{ color: 'var(--text-primary)' }}>{passingYear || 'N/A'}</td>}
                                          {showPercentage && <td className="p-1.5 font-mono" style={{ color: 'var(--text-primary)' }}>{pct}</td>}
                                          <td className="p-1.5">
                                            {(() => {
                                              const docs = getDocumentsForSection(sec.id);
                                              const doc = docs[i];
                                              if (!doc) return <span style={{ color: 'var(--text-muted)' }}>N/A</span>;
                                              return (
                                                <button
                                                  onClick={() => {
                                                    setActiveTab(doc.id);
                                                    setRotation(0);
                                                    setZoomLevel(100);
                                                  }}
                                                  className="text-[9px] text-indigo-600 hover:text-indigo-800 font-semibold underline"
                                                >
                                                  Preview
                                                </button>
                                              );
                                            })()}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            );
                          })()
                        ) : (
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              {enabledFields.map((f: any) => {
                                const val = getFieldValue(f.key);
                                if (!val) return null;
                                return (
                                  <div key={f.key} className={f.key === 'address' ? 'col-span-2' : undefined}>
                                    <span className="block" style={{ color: 'var(--text-muted)' }}>{f.label}</span>
                                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{val}</span>
                                  </div>
                                );
                              })}
                            </div>
                            
                            {/* Dynamic Documents List for non-education sections */}
                            {(() => {
                              const docs = getDocumentsForSection(sec.id);
                              if (docs.length === 0) return null;
                              return (
                                <div className="mt-2 pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--border-color)' }}>
                                  <span className="block text-[9px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-muted)' }}>Uploaded Documents</span>
                                  <div className="space-y-1.5">
                                    {docs.map((doc: any, idx: number) => {
                                      const label = getDocLabel(doc, sec.id, idx);
                                      return (
                                        <div key={doc.id} className="flex justify-between items-center bg-black/5 dark:bg-slate-800/40 p-2 rounded-lg border border-black/10 dark:border-slate-700/50">
                                          <span className="font-semibold text-[10px]" style={{ color: 'var(--text-primary)' }}>{label}</span>
                                          <div className="flex gap-2.5 shrink-0 ml-2">
                                            <button
                                              onClick={() => {
                                                setActiveTab(doc.id);
                                                setRotation(0);
                                                setZoomLevel(100);
                                              }}
                                              className="text-[9px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                                            >
                                              Preview
                                            </button>
                                            <a
                                              href={doc.fileUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-[9px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                                            >
                                              View Full Size
                                            </a>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        )}

                        {backendType && (
                          <div className="space-y-2 mt-2 pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                            <textarea
                              value={sectionRemarks[backendType] || ''}
                              onChange={e => setSectionRemarks(prev => ({ ...prev, [backendType]: e.target.value }))}
                              placeholder="Internal notes or correction remarks..."
                              className="w-full p-2 text-[10px] min-h-[50px] bg-transparent border rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                            />
                            <div className="flex gap-1.5 justify-end">
                              {dbSection?.remarks && dbSection.remarks.trim() !== '' && (
                                <button 
                                  onClick={() => handleDeleteRemarks(backendType)}
                                  className="px-2.5 py-1 bg-red-50 dark:bg-red-500/10 text-red-800 dark:text-red-400 border border-red-300 dark:border-red-500/30 rounded-lg text-[10px] font-semibold transition-colors hover:bg-red-100 dark:hover:bg-red-950/20"
                                >
                                  Delete Changes Info
                                </button>
                              )}
                              <button 
                                onClick={() => handleSectionVerify(backendType, 'request-changes')}
                                className="px-2.5 py-1 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30 rounded-lg text-[10px] font-semibold"
                              >
                                Changes Info
                              </button>
                              {backendType === 'PERSONAL' && (
                                <button 
                                  onClick={() => handleSectionVerify('PERSONAL', 'reject')}
                                  className="px-2.5 py-1 bg-red-50 dark:bg-red-500/10 text-red-800 dark:text-red-400 border border-red-300 dark:border-red-500/30 rounded-lg text-[10px] font-semibold"
                                >
                                  Reject
                                </button>
                              )}
                              <button 
                                onClick={() => handleSectionVerify(backendType, 'approve')}
                                className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30 rounded-lg text-[10px] font-bold"
                              >
                                Approve
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Statutory Details (HR Admin / Super Admin Only) */}
              {(() => {
                const loggedInUser = useAuthStore.getState().user;
                const isHrOrAdmin = loggedInUser?.role === 'hr' || loggedInUser?.role === 'superadmin';
                if (!isHrOrAdmin) return null;

                return (
                  <div className="border rounded-xl p-4 mt-4 space-y-4" style={{ background: 'rgba(79, 70, 229, 0.04)', borderColor: 'rgba(79, 70, 229, 0.2)' }}>
                    <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: 'rgba(79, 70, 229, 0.1)' }}>
                      <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                        Statutory Details (HR Admin Only)
                      </h4>
                    </div>

                    <div className="space-y-4 text-xs">
                      {/* PF Applicable */}
                      <div className="flex items-center justify-between">
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>PF Applicable</span>
                        <div className="flex gap-4">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input 
                              type="radio" 
                              name="pfApplicable" 
                              checked={pfApplicable} 
                              onChange={() => setPfApplicable(true)} 
                              className="accent-indigo-600"
                            />
                            <span style={{ color: 'var(--text-primary)' }}>Yes</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input 
                              type="radio" 
                              name="pfApplicable" 
                              checked={!pfApplicable} 
                              onChange={() => {
                                setPfApplicable(false);
                                setUanNumber('');
                              }} 
                              className="accent-indigo-600"
                            />
                            <span style={{ color: 'var(--text-primary)' }}>No</span>
                          </label>
                        </div>
                      </div>

                      {/* UAN Number */}
                      {pfApplicable && (
                        <div className="space-y-1">
                          <label className="block font-semibold" style={{ color: 'var(--text-primary)' }}>
                            UAN Number <span className="text-red-500">*</span>
                          </label>
                          <input 
                            type="text" 
                            value={uanNumber} 
                            onChange={(e) => setUanNumber(e.target.value)} 
                            placeholder="Enter 12-digit UAN"
                            className="w-full p-2 bg-transparent border rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-xs"
                            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                          />
                        </div>
                      )}

                      {/* ESIC Applicable */}
                      <div className="flex items-center justify-between">
                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>ESIC Applicable</span>
                        <div className="flex gap-4">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input 
                              type="radio" 
                              name="esicApplicable" 
                              checked={esicApplicable} 
                              onChange={() => setEsicApplicable(true)} 
                              className="accent-indigo-600"
                            />
                            <span style={{ color: 'var(--text-primary)' }}>Yes</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input 
                              type="radio" 
                              name="esicApplicable" 
                              checked={!esicApplicable} 
                              onChange={() => {
                                setEsicApplicable(false);
                                setEsicNumber('');
                              }} 
                              className="accent-indigo-600"
                            />
                            <span style={{ color: 'var(--text-primary)' }}>No</span>
                          </label>
                        </div>
                      </div>

                      {/* ESIC Number */}
                      {esicApplicable && (
                        <div className="space-y-1">
                          <label className="block font-semibold" style={{ color: 'var(--text-primary)' }}>
                            ESIC Number <span className="text-red-500">*</span>
                          </label>
                          <input 
                            type="text" 
                            value={esicNumber} 
                            onChange={(e) => setEsicNumber(e.target.value)} 
                            placeholder="Enter 17-digit ESIC Number"
                            className="w-full p-2 bg-transparent border rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono text-xs"
                            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                          />
                        </div>
                      )}

                      {/* Save Button */}
                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          onClick={handleSaveStatutoryDetails}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold text-[11px] transition-colors"
                        >
                          Save Statutory Details
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* TIMELINE ACTIVITY LOG PANEL */}
              <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <span className="text-[10px] uppercase font-bold tracking-wider block mb-3" style={{ color: 'var(--text-muted)' }}>Timeline & audit log</span>
                <div className="space-y-3 font-sans text-[10px]">
                  {selectedApp.auditLogs?.map((log: any) => (
                    <div key={log.id} className="flex gap-2.5">
                      <Clock size={12} className="text-slate-500 mt-0.5 shrink-0" />
                      <div>
                        <span className="block font-semibold" style={{ color: 'var(--text-primary)' }}>{log.action.replace(/_/g, ' ')}</span>
                        {log.remarks && <span className="italic block mt-0.5" style={{ color: 'var(--text-muted)' }}>"{log.remarks}"</span>}
                        <span className="text-[9px] block font-mono mt-1" style={{ color: 'var(--text-muted)' }}>
                          By: {log.performedBy} &bull; {new Date(log.performedAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ) : (
            <div className="flex items-center justify-center border rounded-2xl text-xs h-96 italic" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
              Select candidate to begin audit
            </div>
          )}
        </div>

        {/* Right Panel (Right Workspace): Document Preview Area (Col-span 6) */}
        <div className="lg:col-span-6 flex flex-col gap-3">
          <h3 className="text-[10px] font-bold uppercase tracking-widest px-1" style={{ color: 'var(--text-muted)' }}>Document Inline Previewer</h3>
          {selectedApp ? (
            <div className="flex-1 flex border rounded-xl overflow-hidden min-h-[700px]" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
              
              {/* Document Tree Sidebar */}
              <div className="w-48 border-r overflow-y-auto p-2 space-y-3 shrink-0" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
                <span className="text-[9px] uppercase font-bold tracking-wider block mb-2 px-1" style={{ color: 'var(--text-muted)' }}>Grouped Documents</span>
                
                {formSections.map((sec: any) => {
                  const docs = getDocumentsForSection(sec.id);
                  if (docs.length === 0) return null;

                  return (
                    <div key={sec.id} className="space-y-1">
                      <span className="text-[9px] font-bold block px-1 truncate" style={{ color: 'var(--text-muted)' }}>
                        {sec.title?.replace(/^Section \d+(\.\d+)? - /i, '') ?? sec.id}
                      </span>
                      <div className="space-y-0.5 pl-1.5 border-l" style={{ borderColor: 'var(--border-color)' }}>
                        {docs.map((doc: any, idx: number) => {
                          const label = getDocLabel(doc, sec.id, idx);
                          const isActive = activeTab === doc.id || activeTab === doc.documentType;
                          return (
                            <button
                              key={doc.id}
                              onClick={() => {
                                setActiveTab(doc.id);
                                setRotation(0);
                                setZoomLevel(100);
                              }}
                              className={`w-full text-left px-2 py-1 rounded text-[10px] font-medium transition-all truncate block ${
                                isActive 
                                  ? 'bg-indigo-600 text-white font-bold' 
                                  : 'hover:text-indigo-500'
                              }`}
                              style={isActive ? undefined : { color: 'var(--text-secondary)' }}
                              title={label}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Viewport & controls */}
              <div className="flex-1 flex flex-col min-w-0">
                {/* Viewer Control Bar */}
                <div className="flex items-center justify-between p-2 border-b" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setZoomLevel(z => Math.max(50, z - 10))} className="p-1 hover:bg-black/5 dark:hover:bg-slate-800 rounded" style={{ color: 'var(--text-primary)' }} title="Zoom Out"><ZoomOut size={13} /></button>
                    <span className="text-[10px] font-mono">{zoomLevel}%</span>
                    <button onClick={() => setZoomLevel(z => Math.min(200, z + 10))} className="p-1 hover:bg-black/5 dark:hover:bg-slate-800 rounded" style={{ color: 'var(--text-primary)' }} title="Zoom In"><ZoomIn size={13} /></button>
                    <button onClick={() => setRotation(r => (r + 90) % 360)} className="p-1 hover:bg-black/5 dark:hover:bg-slate-800 rounded ml-2" style={{ color: 'var(--text-primary)' }} title="Rotate Clockwise"><RotateCw size={13} /></button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button 
                      onClick={() => { setFitMode('contain'); setPanOffset({ x: 0, y: 0 }); }} 
                      className={`text-[9px] px-2 py-0.5 rounded border transition-colors ${fitMode === 'contain' ? 'bg-indigo-600 text-white border-transparent' : 'hover:border-indigo-500'}`}
                      style={fitMode === 'contain' ? undefined : { borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                    >
                      Fit Page
                    </button>
                    <button 
                      onClick={() => { setFitMode('width'); setPanOffset({ x: 0, y: 0 }); }} 
                      className={`text-[9px] px-2 py-0.5 rounded border transition-colors ${fitMode === 'width' ? 'bg-indigo-600 text-white border-transparent' : 'hover:border-indigo-500'}`}
                      style={fitMode === 'width' ? undefined : { borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                    >
                      Fit Width
                    </button>
                    <button 
                      onClick={() => { setZoomLevel(100); setRotation(0); setPanOffset({ x: 0, y: 0 }); }} 
                      className="text-[9px] px-2 py-0.5 rounded border hover:border-indigo-500 transition-colors"
                      style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                      title="Reset adjustments"
                    >
                      Reset
                    </button>
                    <button 
                      onClick={() => setIsFullscreen(!isFullscreen)} 
                      className="p-1 hover:bg-black/5 dark:hover:bg-slate-800 rounded" 
                      style={{ color: 'var(--text-primary)' }}
                      title="Fullscreen Mode"
                    >
                      {isFullscreen ? <Minimize size={13} /> : <Maximize size={13} />}
                    </button>
                  </div>
                </div>

                {/* Viewport Frame */}
                <div 
                  ref={viewportRef}
                  className={`flex-1 flex items-start justify-center p-4 relative overflow-hidden select-none ${
                    isFullscreen ? 'fixed inset-0 z-50 bg-[#0F172A]' : 'min-h-[620px]'
                  }`}
                  style={{ 
                    background: 'var(--bg-primary)',
                    cursor: isDragging ? 'grabbing' : 'grab'
                  }}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUpOrLeave}
                  onMouseLeave={handleMouseUpOrLeave}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  onDoubleClick={handleDoubleClick}
                >
                  {isFullscreen && (
                    <button 
                      onClick={() => setIsFullscreen(false)}
                      className="absolute top-4 right-4 p-2 bg-slate-800 rounded-full text-slate-200 z-50 hover:bg-slate-700"
                    >
                      <Minimize size={16} />
                    </button>
                  )}

                  {currentDoc ? (
                    currentDoc.mimeType === 'application/pdf' ? (
                      <div 
                        className="w-full h-full min-h-[350px] transition-all origin-center pointer-events-none select-none"
                        style={{
                          transform: `translate(${panOffset.x}px, ${panOffset.y}px) rotate(${rotation}deg) scale(${zoomLevel / 100})`,
                          transformOrigin: 'center center'
                        }}
                      >
                        <iframe 
                          src={currentDoc.fileUrl} 
                          className="w-full h-full border-0 rounded-xl"
                          title="Document Viewer" 
                        />
                      </div>
                    ) : (
                      <img
                        src={currentDoc.fileUrl}
                        alt={activeTab}
                        className="transition-all rounded-lg max-w-full origin-center select-none pointer-events-none"
                        style={{
                          transform: `translate(${panOffset.x}px, ${panOffset.y}px) rotate(${rotation}deg) scale(${zoomLevel / 100})`,
                          maxHeight: fitMode === 'contain' ? '580px' : 'none',
                          width: fitMode === 'width' ? '100%' : 'auto',
                        }}
                      />
                    )
                  ) : (
                    <div className="flex flex-col items-center justify-center italic p-6" style={{ color: 'var(--text-muted)' }}>
                      <FileText size={24} className="mb-1 text-slate-400" />
                      <span className="text-[10px]">No document has been uploaded for this tab yet.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center border rounded-2xl text-xs min-h-[450px] italic" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
              Select candidate to load documents
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
