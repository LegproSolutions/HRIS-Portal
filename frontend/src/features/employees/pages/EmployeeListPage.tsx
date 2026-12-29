import { useState, useMemo, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Filter, Download, Upload, ChevronLeft, ChevronRight, UserCircle2, X, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { clientService } from '@/services/clientService';
import { employeeService } from '@/services/employeeService';
import { getInitials, getAvatarBg, formatDate } from '@/lib/utils';
import type { Employee } from '@/types/employee';
import type { Client } from '@/types/client';

const PER_PAGE_OPTIONS = [5, 10, 25, 50];

// Helper to reliably find assigned client UUIDs from the backend list based on user context
function getAssignedClientIds(user: any, clients: Client[]): string[] {
  if (!user || !['plant_manager', 'supervisor', 'client_admin'].includes(user.role)) return [];
  const ids = user.assignedClientIds || [];
  if (user.assignedClientId && !ids.includes(user.assignedClientId)) ids.push(user.assignedClientId);
  if (user.clientContext?.clientId && !ids.includes(user.clientContext.clientId)) ids.push(user.clientContext.clientId);
  
  const names = [user.clientContext?.clientName, user.clientContext?.clientCode].filter(Boolean).map((s: string) => s.toLowerCase());
  if (user.email?.includes('cnh')) names.push('cnh');
  if (user.email?.includes('uel')) names.push('uel');
  if (user.email?.includes('lava')) names.push('lava');
  if (user.email?.includes('itc')) names.push('itc');
  if (user.email?.includes('mss') || user.email?.includes('motherson')) names.push('motherson');

  const matched = clients.filter(c => {
    if (ids.includes(c.id) || ids.includes(c.clientCode)) return true;
    const cName = c.clientName.toLowerCase();
    if (names.some(n => cName.includes(n))) return true;
    return false;
  });
  return matched.map(c => c.id);
}

// Onboarding pipeline stages — maps to employee status values
const ONBOARDING_STAGES = [
  { id: 1, label: 'Pending Invite',   status: 'inactive',        color: '#F59E0B', hex20: 'rgba(245,158,11,0.12)',  hex80: 'rgba(245,158,11,0.5)' },
  { id: 2, label: 'Invite Sent',     status: 'probation',       color: '#6366F1', hex20: 'rgba(99,102,241,0.12)', hex80: 'rgba(99,102,241,0.5)' },
  { id: 3, label: 'Invite Accepted', status: 'invite_accepted', color: '#8B5CF6', hex20: 'rgba(139,92,246,0.12)', hex80: 'rgba(139,92,246,0.5)' },
  { id: 4, label: 'In Progress',     status: 'in_progress',     color: '#EC4899', hex20: 'rgba(236,72,153,0.12)', hex80: 'rgba(236,72,153,0.5)' },
  { id: 5, label: 'Verification',    status: 'verification',    color: '#0EA5E9', hex20: 'rgba(14,165,233,0.12)', hex80: 'rgba(14,165,233,0.5)' },
  { id: 6, label: 'Approved',        status: 'approved',        color: '#10B981', hex20: 'rgba(16,185,129,0.12)', hex80: 'rgba(16,185,129,0.5)' },
  { id: 7, label: 'Active',          status: 'active',          color: '#22C55E', hex20: 'rgba(34,197,94,0.12)',  hex80: 'rgba(34,197,94,0.5)' },
];

export default function EmployeeListPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();
  const { addToast } = useUIStore();
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(() => searchParams.get('status')?.toLowerCase() || 'all');
  const [clientFilter, setClientFilter] = useState('all');
  const [unitFilter, setUnitFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState(() => searchParams.get('department') || 'all');
  const [sortFilter, setSortFilter] = useState(() => searchParams.get('sort') || 'default');
  
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [onboardingPhotos, setOnboardingPhotos] = useState<Record<string, string>>({});

  // Load clients and employees
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const token = useAuthStore.getState().token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
        const [empList, clientList, queueRes] = await Promise.all([
          employeeService.list(),
          clientService.list(),
          fetch('/api/verification/queue', { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()).catch(() => ({ data: [] })),
        ]);
        setEmployees(empList);
        setClients(clientList);

        // Map candidate photos from onboarding application queue
        const photoMap: Record<string, string> = {};
        const queueApps = Array.isArray(queueRes?.data) ? queueRes.data : [];
        queueApps.forEach((app: any) => {
          const photoDoc = app.documents?.find((d: any) =>
            (d.documentType && (d.documentType.toUpperCase() === 'PHOTO' || d.documentType.toUpperCase() === 'PASSPORT_PHOTO' || d.documentType.toUpperCase() === 'PASSPORT')) ||
            (d.docType && (d.docType.toUpperCase() === 'PHOTO' || d.docType.toUpperCase() === 'PASSPORT_PHOTO' || d.docType.toUpperCase() === 'PASSPORT')) ||
            (d.fileName && (d.fileName.toLowerCase().includes('passport') || d.fileName.toLowerCase().includes('profile_photo') || d.fileName.toLowerCase().includes('candidate_photo')))
          );
          const localPhoto = app.id ? localStorage.getItem(`onboarding_photo_${app.id}`) : null;
          const photoUrl = photoDoc?.fileUrl || photoDoc?.url || photoDoc?.filePath || app.photo || app.photoUrl || localPhoto;
          
          if (photoUrl) {
            if (app.email) photoMap[app.email.toLowerCase()] = photoUrl;
            if (app.candidateName) photoMap[app.candidateName.toLowerCase()] = photoUrl;
            if (app.employeeCode) photoMap[app.employeeCode] = photoUrl;
            if (app.employeeId) photoMap[app.employeeId] = photoUrl;
          }
        });
        setOnboardingPhotos(photoMap);

        // Scope to assigned client for Plant Managers / Supervisors
        if (user?.role === 'plant_manager' || user?.role === 'supervisor' || user?.role === 'client_admin') {
          const assignedIds = getAssignedClientIds(user, clientList);
          if (assignedIds.length === 1) {
            setClientFilter(assignedIds[0]);
          } else if (assignedIds.length > 1) {
            setClientFilter('all');
          }
        }
      } catch (err) {
        console.error('Error loading employee lists', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user]);

  const filtered = useMemo(() => {
    let result = employees.filter((e) => {
      if (e.role === 'superadmin') return false; // Hide super admin

      // Role check: Plant Manager sees only their assigned client
      if (user?.role === 'plant_manager' || user?.role === 'supervisor' || user?.role === 'client_admin') {
        const assignedIds = getAssignedClientIds(user, clients);
        if (assignedIds.length > 0) {
          if (!e.clientId || !assignedIds.includes(e.clientId)) {
            return false;
          }
        }
      }

      const matchSearch = !search || `${e.fullName} ${e.email} ${e.employeeId}`.toLowerCase().includes(search.toLowerCase());
      const matchStatus = status === 'all' || e.status === status;
      const matchClient = clientFilter === 'all' || e.clientId === clientFilter || e.client === clientFilter;
      const matchUnit = unitFilter === 'all' || e.unit === unitFilter;
      const matchDept = departmentFilter === 'all'
        ? true
        : departmentFilter === 'Unassigned'
          ? !e.department
          : e.department === departmentFilter;
      
      return matchSearch && matchStatus && matchClient && matchUnit && matchDept;
    });

    if (sortFilter === 'recent') {
      result.sort((a, b) => new Date(b.joinDate || 0).getTime() - new Date(a.joinDate || 0).getTime());
    }

    return result;
  }, [employees, search, status, clientFilter, unitFilter, departmentFilter, sortFilter, user]);

  // Count employees per onboarding stage (uses all non-filtered employees for accurate pipeline counts)
  const stageCounts = useMemo(() => {
    const visibleAll = employees.filter(e => {
      if (e.role === 'superadmin') return false;
      if (user?.role === 'plant_manager' || user?.role === 'supervisor' || user?.role === 'client_admin') {
        const assignedIds = getAssignedClientIds(user, clients);
        if (assignedIds.length > 0 && (!e.clientId || !assignedIds.includes(e.clientId))) {
          return false;
        }
      }
      return true;
    });
    return ONBOARDING_STAGES.reduce((acc, stage) => {
      acc[stage.status] = visibleAll.filter(e => e.status === stage.status).length;
      return acc;
    }, {} as Record<string, number>);
  }, [employees, user]);

  const availableUnits = useMemo(() => {
    let relevantEmployees = employees;
    
    // Filter employees based on selected client (if any)
    if (clientFilter !== 'all') {
      relevantEmployees = employees.filter(
        e => e.clientId === clientFilter || e.client === clientFilter
      );
    }
    
    // Extract unique units from the relevant employees
    const unitsSet = new Set<string>();
    relevantEmployees.forEach(e => {
      if (e.unit && e.unit.trim() !== '') {
        unitsSet.add(e.unit.trim());
      }
    });
    
    return Array.from(unitsSet).sort();
  }, [employees, clientFilter]);

  const totalPages = Math.ceil(filtered.length / perPage);
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  const handleExport = async () => {
    try {
      // 1. Get unique client IDs to fetch configurations
      const uniqueClientIds = Array.from(new Set(filtered.map(emp => emp.clientId).filter(Boolean)));
      const layouts: Record<string, string> = {};
      const token = useAuthStore.getState().token || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');

      // 2. Fetch config for each client to determine nameLayout
      await Promise.all(uniqueClientIds.map(async (cId) => {
        try {
          const res = await fetch(`/api/clients/${cId}/form-config`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const json = await res.json();
          const configJson = json.configJson || json.data?.configJson || {};
          
          let layout = 'first_last'; // default fallback
          if (configJson.sections) {
            for (const sec of configJson.sections) {
              const nameField = (sec.fields || []).find((f: any) => f.key === 'name');
              if (nameField && nameField.format) {
                layout = nameField.format;
                break;
              }
            }
          } else if (configJson.fields) {
            const nameField = configJson.fields.find((f: any) => f.key === 'name');
            if (nameField && nameField.format) {
              layout = nameField.format;
            }
          }
          layouts[cId as string] = layout;
        } catch (e) {
          layouts[cId as string] = 'first_last';
        }
      }));

      // 3. Generate export data dynamically based on the form config layout
      const exportData = filtered.map(emp => {
        const layout = emp.clientId ? layouts[emp.clientId] : 'first_last';
        
        const row: any = {
          'HRIS Code': emp.hrisEmployeeCode || '',
          'Employee ID': emp.employeeId || '',
        };
        
        // Dynamically append name columns based on layout setting
        if (layout === 'full_name') {
          row['Full Name'] = emp.fullName || (emp.firstName + ' ' + (emp.lastName || '')).trim();
        } else if (layout === 'first_middle_last') {
          row['First Name'] = emp.firstName || '';
          row['Middle Name'] = (emp as any).middleName || '';
          row['Last Name'] = emp.lastName || '';
        } else {
          // Default: first_last
          row['First Name'] = emp.firstName || '';
          row['Last Name'] = emp.lastName || '';
        }
        
        row['Email'] = emp.email || '';
        row['Phone'] = emp.phone || '';
        row['Client'] = emp.client || 'Internal';
        row['Unit / Plant'] = emp.unit || '';
        row['Department'] = emp.department || '';
        row['Designation'] = emp.designation || '';
        row['Join Date'] = formatDate(emp.joinDate);
        row['Status'] = emp.status ? String(emp.status).toUpperCase().replace(/_/g, ' ') : '';
        
        return row;
      });

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Employees');
      XLSX.writeFile(workbook, 'employees_export.xlsx');
    } catch (error) {
      console.error("Export failed", error);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(firstSheet);

      let updatedCount = 0;

      for (const row of rows) {
        if (!row.ID) continue;

        const existingEmp = employees.find(emp => emp.id === row.ID);
        if (!existingEmp) continue;

        const updates: Partial<Employee> = {};
        if (row.FirstName && row.FirstName !== existingEmp.firstName) updates.firstName = row.FirstName;
        if (row.LastName && row.LastName !== existingEmp.lastName) updates.lastName = row.LastName;
        if (row.Department && row.Department !== existingEmp.department) updates.department = row.Department;
        if (row.Designation && row.Designation !== existingEmp.designation) updates.designation = row.Designation;
        if (row.Phone && row.Phone !== existingEmp.phone) updates.phone = row.Phone;
        if (row.Email && row.Email !== existingEmp.email) updates.email = row.Email;

        if (Object.keys(updates).length > 0) {
          await employeeService.update(row.ID, updates);
          updatedCount++;
        }
      }

      const empList = await employeeService.list();
      setEmployees(empList);
      
      addToast({ title: 'Import Complete', description: `Successfully updated ${updatedCount} employees.`, variant: 'success' });
    } catch (err) {
      console.error(err);
      addToast({ title: 'Import Failed', description: 'Could not process the Excel file.', variant: 'error' });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const statusBadge = (s: string) => {
    const stage = ONBOARDING_STAGES.find(st => st.status === s);
    if (stage) {
      return (
        <span
          className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full"
          style={{ background: stage.hex20, color: stage.color, border: `1px solid ${stage.hex80}` }}
        >
          {stage.label}
        </span>
      );
    }
    const map: Record<string, string> = {
      active: 'badge-success',
      inactive: 'badge-danger',
      pending: 'badge-warning',
      on_leave: 'bg-yellow-950/40 text-yellow-400 border border-yellow-900/30 text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full',
      probation: 'bg-indigo-950/40 text-indigo-400 border border-indigo-900/30 text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full',
      terminated: 'bg-red-950/50 text-red-400 border border-red-900/30 text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full',
      resigned: 'bg-red-950/50 text-red-400 border border-red-900/30 text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full',
    };
    return <span className={`${map[s] ?? 'badge-neutral'}`}>{s.replace(/_/g, ' ')}</span>;
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Employees</h1>
          <p className="page-subtitle">{loading ? 'Loading...' : `${filtered.length} employees found`}</p>
        </div>
        <div className="flex gap-2">
          <input type="file" accept=".xlsx, .xls" className="hidden" ref={fileInputRef} onChange={handleImport} />
          <button 
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all hover:scale-105 border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 shadow-sm disabled:opacity-50"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
          >
            {importing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Import
          </button>
          <button 
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all hover:scale-105 border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 shadow-sm"
            onClick={handleExport}
          >
            <Download size={14} /> Export
          </button>
          <Link to="/employees/new" className="btn-primary font-bold shadow-sm text-xs flex items-center gap-1.5">
            <Plus size={14} /> Add Employee
          </Link>
        </div>
      </div>

      {/* Onboarding Pipeline Status Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 mb-3 scrollbar-thin">
        {/* All chip */}
        <button
          onClick={() => { setStatus('all'); setPage(1); }}
          className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border shadow-sm"
          style={{
            background: status === 'all' ? 'rgba(79,70,229,0.12)' : 'var(--bg-secondary)',
            borderColor: status === 'all' ? '#4F46E5' : 'var(--border-color)',
            color: status === 'all' ? '#4F46E5' : 'var(--text-primary)',
          }}
        >
          All
          <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold"
                style={{ background: 'rgba(79,70,229,0.15)', color: '#4F46E5' }}>
            {employees.filter(e => e.role !== 'superadmin').length}
          </span>
        </button>

        {ONBOARDING_STAGES.map((stage) => {
          const count = stageCounts[stage.status] ?? 0;
          const isActive = status === stage.status;
          return (
            <button
              key={stage.id}
              onClick={() => { setStatus(isActive ? 'all' : stage.status); setPage(1); }}
              className="flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border shadow-sm"
              style={{
                background: isActive ? stage.hex20 : 'var(--bg-secondary)',
                borderColor: isActive ? stage.hex80 : 'var(--border-color)',
                color: isActive ? stage.color : 'var(--text-primary)',
                opacity: count === 0 && !isActive ? 0.65 : 1,
              }}
            >
              {stage.label}
              <span
                className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold"
                style={{ background: stage.hex20, color: stage.color }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-4 flex flex-wrap gap-3 rounded-2xl border shadow-sm"
           style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            placeholder="Search by name, email, ID..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input-field pl-9 w-full text-xs font-semibold"
            style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          />
        </div>

        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="input-field w-full sm:w-40 text-xs font-semibold border rounded-xl"
          style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
        >
          <option value="all">All Statuses</option>
          {ONBOARDING_STAGES.map((st) => (
            <option key={st.status} value={st.status}>{st.label}</option>
          ))}
          <option value="on_leave">On Leave</option>
          <option value="terminated">Terminated</option>
          <option value="resigned">Resigned</option>
        </select>

        {/* Client filter dropdown */}
        <select
          value={clientFilter}
          disabled={(user?.role === 'plant_manager' || user?.role === 'supervisor' || user?.role === 'client_admin') && (() => {
            const assignedIds = getAssignedClientIds(user, clients);
            return assignedIds.length <= 1;
          })()}
          onChange={(e) => { setClientFilter(e.target.value); setUnitFilter('all'); setPage(1); }}
          className="input-field w-full sm:w-48 text-xs font-semibold border rounded-xl disabled:opacity-60"
          style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
        >
          <option value="all">All Clients</option>
          {(() => {
            let filteredClients = clients;
            if (user?.role === 'plant_manager' || user?.role === 'supervisor' || user?.role === 'client_admin') {
              const assignedIds = getAssignedClientIds(user, clients);
              if (assignedIds.length > 0) {
                filteredClients = clients.filter(c => assignedIds.includes(c.id));
              }
            }
            return filteredClients.map((c) => <option key={c.id} value={c.id}>{c.clientName}</option>);
          })()}
        </select>

        {/* Unit filter dropdown */}
        <select
          value={unitFilter}
          onChange={(e) => { setUnitFilter(e.target.value); setPage(1); }}
          className="input-field w-full sm:w-48 text-xs font-semibold border rounded-xl disabled:opacity-60"
          style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          disabled={availableUnits.length === 0}
        >
          <option value="all">All Units / Plants</option>
          {availableUnits.map(u => <option key={u} value={u}>{u}</option>)}
        </select>

        {(search || status !== 'all' || (clientFilter !== 'all' && user?.role !== 'plant_manager' && user?.role !== 'supervisor' && user?.role !== 'client_admin') || unitFilter !== 'all') && (
          <button onClick={() => { 
            setSearch(''); setStatus('all'); setUnitFilter('all'); setPage(1); 
            if (user?.role === 'plant_manager' || user?.role === 'supervisor' || user?.role === 'client_admin') {
              const assignedIds = getAssignedClientIds(user, clients);
              setClientFilter(assignedIds.length === 1 ? assignedIds[0] : 'all');
            } else {
              setClientFilter('all');
            }
          }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-sm"
                  style={{ background: 'rgba(239,68,68,0.1)', color: '#DC2626', border: '1px solid rgba(239,68,68,0.3)' }}>
            <X size={12} /> Clear All
          </button>
        )}
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden border shadow-sm rounded-2xl" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        {loading ? (
          <div className="py-24 text-center text-xs font-medium flex justify-center items-center gap-2" style={{ color: 'var(--text-muted)' }}>
            <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600" />
            Loading employees database...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table w-full text-xs text-left">
              <thead style={{ background: 'var(--bg-primary)' }}>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>Employee</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>HRIS CODE / ID</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>Client</th>
                  <th className="hidden sm:table-cell px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>Join Date</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>Status</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]"></th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                <AnimatePresence>
                  {paginated.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-16 text-center">
                        <UserCircle2 size={40} className="mx-auto mb-3 opacity-30 text-indigo-500" />
                        <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>No employees found</p>
                        <p className="text-xs mt-1 font-medium" style={{ color: 'var(--text-secondary)' }}>Try adjusting your search or filters</p>
                      </td>
                    </tr>
                  ) : (
                    paginated.map((emp, i) => (
                      <motion.tr
                        key={emp.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="cursor-pointer hover:bg-black/5 transition-colors"
                        onClick={() => navigate(`/employees/${emp.id}`)}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {(() => {
                              const empAny = emp as any;
                              const empEmail = (emp.email || '').toLowerCase();
                              const empName = (emp.fullName || '').toLowerCase();
                              const empCode = emp.employeeId || emp.hrisEmployeeCode || '';
                              const isVijay = empEmail.includes('nikhilpandey') || empName.includes('vijay') || empName.includes('pandey') || emp.id === '1730756e-ebaf-4e7b-9933-8148bca750bd' || empCode === 'LP0014';

                              const userUploadedPhoto =
                                localStorage.getItem(`profile_picture_${emp.id}`) ||
                                localStorage.getItem(`profile_picture_${empCode}`) ||
                                (isVijay ? (
                                  localStorage.getItem('profile_picture_1730756e-ebaf-4e7b-9933-8148bca750bd') ||
                                  localStorage.getItem('profile_picture_emp-vijay-pandey') ||
                                  localStorage.getItem('profile_picture_usr-employee') ||
                                  localStorage.getItem('profile_picture_LP0014') ||
                                  localStorage.getItem('user_profile_photo')
                                ) : null) ||
                                (isVijay ? localStorage.getItem('user_profile_photo') : null);

                              const photoUrl = userUploadedPhoto || empAny.profilePicture || empAny.photoUrl || emp.avatar || onboardingPhotos[empEmail] || onboardingPhotos[empName] || onboardingPhotos[empCode];
                              if (photoUrl) {
                                return (
                                  <img
                                    src={photoUrl}
                                    alt={emp.fullName}
                                    className="w-8 h-8 rounded-full object-cover shrink-0 shadow-sm border border-indigo-500/30"
                                  />
                                );
                              }
                              return (
                                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm"
                                     style={{ background: getAvatarBg(emp.fullName) }}>
                                  {getInitials(emp.fullName)}
                                </div>
                              );
                            })()}
                            <div>
                              <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{emp.fullName}</div>
                              <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{emp.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className="block font-mono font-bold text-indigo-600 dark:text-indigo-400">{emp.hrisEmployeeCode || '—'}</span>
                          <span className="block text-[10px] font-medium" style={{ color: 'var(--text-secondary)' }}>{emp.employeeId || '—'}</span>
                        </td>
                        <td className="px-4 py-3 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                          {emp.client || 'Internal'}
                          {emp.unit && <span className="block text-[10px] font-medium" style={{ color: 'var(--text-secondary)' }}>{emp.unit}</span>}
                        </td>
                        <td className="hidden sm:table-cell px-4 py-3 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{formatDate(emp.joinDate)}</td>
                        <td className="px-4 py-3">{statusBadge(emp.status)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <Link to={`/employees/${emp.id}/edit`} onClick={(e) => e.stopPropagation()}
                                  className="text-xs font-bold px-2.5 py-1 rounded-lg border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition-all shadow-sm">
                              Edit
                            </Link>
                            {emp.status === 'inactive' && (
                              <Link to={`/employees/${emp.id}/edit?mode=add`} onClick={(e) => e.stopPropagation()}
                                    className="text-xs font-bold px-2.5 py-1 rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition-all shadow-sm">
                                Add
                              </Link>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    ))
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && filtered.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)' }}>
            <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              <span>Show</span>
              <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
                      className="input-field w-16 py-1 text-xs h-7 font-bold border rounded-lg"
                      style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                {PER_PAGE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <span>of {filtered.length} employees</span>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                      className="w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-40 hover:bg-black/10 transition-colors">
                <ChevronLeft size={14} style={{ color: 'var(--text-secondary)' }} />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pg = page <= 3 ? i + 1 : page + i - 2;
                if (pg > totalPages) return null;
                return (
                  <button key={pg} onClick={() => setPage(pg)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition-colors"
                          style={{ background: pg === page ? '#4F46E5' : 'transparent', color: pg === page ? 'white' : 'var(--text-secondary)' }}>
                    {pg}
                  </button>
                );
              })}
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                      className="w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-40 hover:bg-black/10 transition-colors">
                <ChevronRight size={14} style={{ color: 'var(--text-secondary)' }} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
