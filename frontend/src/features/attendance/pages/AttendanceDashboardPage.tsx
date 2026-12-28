import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import { Clock, ChevronLeft, ChevronRight, CheckCircle2, XCircle, Power, Percent, AlertTriangle, Users, BarChart3, Timer, Download, Building, FileText, Search, AlertCircle, CalendarDays } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { clientService } from '@/services/clientService';
import { employeeService } from '@/services/employeeService';
import { getInitials, getAvatarBg } from '@/lib/utils';
import type { Client } from '@/types/client';
import type { Employee } from '@/types/employee';
import { api } from '@/services/api';

const getStatusDetails = (status: string) => {
  const s = status?.toUpperCase() || '';
  if (s === 'PRESENT') {
    return {
      label: 'Present',
      short: 'P',
      emoji: '✅',
      classes: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    };
  }
  if (s === 'ABSENT') {
    return {
      label: 'Absent',
      short: 'A',
      emoji: '❌',
      classes: 'bg-red-500/20 text-red-305 border-red-500/30',
    };
  }
  if (s === 'HALF_DAY') {
    return {
      label: 'Half Day',
      short: 'HD',
      emoji: '🟡',
      classes: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    };
  }
  if (s === 'LATE') {
    return {
      label: 'Late',
      short: 'LATE',
      emoji: '🟡',
      classes: 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30',
    };
  }
  if (s.includes('LEAVE') || s === 'ON_LEAVE') {
    return {
      label: 'Leave',
      short: 'L',
      emoji: '🟢',
      classes: 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    };
  }
  if (s === 'HOLIDAY') {
    return {
      label: 'Holiday',
      short: 'H',
      emoji: '🔵',
      classes: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    };
  }
  if (s === 'WEEKEND' || s === 'WEEKLY_OFF') {
    return {
      label: 'Weekly Off',
      short: 'WO',
      emoji: '⚪',
      classes: 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-[var(--border-color)]',
    };
  }
  if (s === 'WORK_FROM_HOME' || s === 'WFH') {
    return {
      label: 'Work From Home',
      short: 'WFH',
      emoji: '🟣',
      classes: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    };
  }
  if (s === 'ON_DUTY') {
    return {
      label: 'On Duty',
      short: 'OD',
      emoji: '🟠',
      classes: 'bg-orange-500/20 text-orange-350 border-orange-500/30',
    };
  }
  return {
    label: 'No Log',
    short: '-',
    emoji: '⚪',
    classes: 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] border border-[var(--border-color)]',
  };
};

export default function AttendanceDashboardPage() {
  const { user } = useAuthStore();
  const [searchParams] = useSearchParams();

  if (user?.role === 'employee') {
    return <EmployeeAttendanceView user={user} />;
  }

  const { addToast } = useUIStore();
  const isSupervisor = user?.role === 'supervisor' || user?.role === 'manager' || user?.role === 'teamlead';
  const isGlobalAdmin = ['super_admin', 'superadmin', 'hr_admin', 'hr', 'payroll_admin', 'payroll'].includes(user?.role || '');
  const hideFilters = !isGlobalAdmin;

  const [clients, setClients] = useState<Client[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('all');
  const [attendanceTypeFilter, setAttendanceTypeFilter] = useState<'INTERNAL' | 'EXTERNAL'>('INTERNAL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  // Additional Filter States
  const [selectedPlant, setSelectedPlant] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedDesignation, setSelectedDesignation] = useState<string>('all');
  const [showLowAttendance, setShowLowAttendance] = useState<boolean>(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [selectedDayDetail, setSelectedDayDetail] = useState<any>(null);
  const [calendarFilter, setCalendarFilter] = useState<string | null>(() => {
    const s = searchParams.get('status')?.toLowerCase();
    if (s === 'present') return 'Present';
    if (s === 'absent') return 'Absent';
    if (s === 'late') return 'Late / Half Day';
    if (s === 'leave') return 'Leave';
    if (s === 'not_marked') return 'Absent'; // Fallback or distinct
    return null;
  });
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  // Correction & Lock States
  const [activeTab, setActiveTab] = useState<'register' | 'corrections' | 'lock'>('register');
  const [correctionRequests, setCorrectionRequests] = useState<any[]>([]);
  const [loadingCorrections, setLoadingCorrections] = useState(false);
  const [lockLog, setLockLog] = useState<any>(null);
  const [isLocked, setIsLocked] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Derive unique plants and departments from loaded employees
  const plants = useMemo(() => {
    const units = employees.map(e => e.unit || e.location).filter(Boolean) as string[];
    return Array.from(new Set(units));
  }, [employees]);

  const departments = useMemo(() => {
    const deps = employees.map(e => (e.department as any)?.name || e.department).filter(Boolean) as string[];
    return Array.from(new Set(deps)).sort();
  }, [employees]);

  const designations = useMemo(() => {
    const desigs = employees.map(e => (e.designation as any)?.name || e.designation).filter(Boolean) as string[];
    return Array.from(new Set(desigs)).sort();
  }, [employees]);

  // Filtered employees list based on Client, Plant, Department, Search and Supervisor role
  const filteredEmployees = useMemo(() => {
    let list = employees;

    // Filter by supervisor role
    if (user?.role === 'supervisor' || user?.role === 'manager' || user?.role === 'teamlead') {
      const supervisorEmp = employees.find(e => e.email === user.email);
      const assignedClientId = user.assignedClientId; // Supervisor's assigned client
      
      if (supervisorEmp) {
        list = list.filter(e => {
          // Keep supervisor themselves OR employees matching both Client and Manager
          if (e.id === supervisorEmp.id) return true;
          
          const matchesManager = e.reportingManagerId === supervisorEmp.id;
          const matchesClient = assignedClientId ? e.clientId === assignedClientId : !e.clientId;
          
          return matchesManager && matchesClient;
        });
      }
    }

    // Filter by Client Admin / Plant Manager role (if not a direct supervisor but restricted to a client)
    if (!isSupervisor && hideFilters && user?.assignedClientId) {
      list = list.filter(e => e.clientId === user.assignedClientId);
    }

    // Filter by Type (Internal vs External) - skip for restricted roles
    if (!hideFilters) {
      if (attendanceTypeFilter === 'INTERNAL') {
        list = list.filter(e => e.attendanceSource === 'INTERNAL' || (!e.attendanceSource && !e.clientId));
      } else if (attendanceTypeFilter === 'EXTERNAL') {
        list = list.filter(e => e.attendanceSource === 'CLIENT_UPLOAD' || e.clientId);
        if (selectedClientId !== 'all') {
          list = list.filter(e => e.clientId === selectedClientId);
        }
      }
    }

    // Filter by Plant
    if (selectedPlant !== 'all') {
      list = list.filter(e => e.unit === selectedPlant || e.location === selectedPlant);
    }

    // Filter by Department
    if (selectedDepartment !== 'all') {
      list = list.filter(e => ((e.department as any)?.name || e.department) === selectedDepartment);
    }

    // Filter by Designation
    if (selectedDesignation !== 'all') {
      list = list.filter(e => ((e.designation as any)?.name || e.designation) === selectedDesignation);
    }

    // Filter by Low Attendance Alert (< 15 days present)
    if (showLowAttendance) {
      const presentCounts: Record<string, number> = {};
      records.forEach(r => {
        const empId = r.employeeId || r.employee?.id;
        if (!empId) return;
        const s = r.status?.toUpperCase() || '';
        if (['PRESENT', 'WORK_FROM_HOME', 'ON_DUTY'].includes(s)) {
          presentCounts[empId] = (presentCounts[empId] || 0) + 1;
        }
      });
      list = list.filter(e => (presentCounts[e.id] || 0) < 15);
    }

    // Filter by Search Query
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(e =>
        e.fullName.toLowerCase().includes(q) ||
        (e.employeeId && e.employeeId.toLowerCase().includes(q))
      );
    }

    return list;
  }, [employees, user, attendanceTypeFilter, selectedClientId, selectedPlant, selectedDepartment, selectedDesignation, showLowAttendance, search, records, hideFilters]);

  // Pre-select employee - removed to not force selection on list view
  useEffect(() => {
    if (filteredEmployees.length > 0 && !selectedEmployeeId && viewMode === 'calendar') {
      setSelectedEmployeeId(filteredEmployees[0].id);
    }
  }, [filteredEmployees, selectedEmployeeId, viewMode]);

  const selectedEmployee = useMemo(() => {
    return employees.find(e => e.id === selectedEmployeeId);
  }, [employees, selectedEmployeeId]);

  const monthlySummaries = useMemo(() => {
    return filteredEmployees.map(emp => {
      let present = 0, absent = 0, late = 0, leaves = 0;
      const empRecords = records.filter(r => r.employeeId === emp.id || r.employee?.id === emp.id);
      empRecords.forEach(r => {
        const s = r.status?.toUpperCase() || '';
        if (['PRESENT', 'WORK_FROM_HOME', 'ON_DUTY'].includes(s)) present++;
        else if (s === 'ABSENT') absent++;
        else if (['LATE', 'HALF_DAY'].includes(s)) late++;
        else if (s.includes('LEAVE') || s === 'ON_LEAVE') leaves++;
      });
      return { employee: emp, present, absent, late, leaves, total: empRecords.length };
    });
  }, [filteredEmployees, records]);

  const totalPages = Math.ceil(monthlySummaries.length / perPage);
  const currentPage = Math.min(page, Math.max(1, totalPages));
  const paginatedSummaries = monthlySummaries.slice((currentPage - 1) * perPage, currentPage * perPage);

  useEffect(() => {
    setPage(1);
  }, [search, selectedClientId, attendanceTypeFilter, selectedPlant, selectedDepartment, selectedDesignation, showLowAttendance]);

  // Records for the currently selected employee this month
  const selectedEmpRecords = useMemo(() => {
    if (!selectedEmployeeId) return [];
    return records.filter(r =>
      r.employeeId === selectedEmployeeId || r.employee?.id === selectedEmployeeId
    );
  }, [records, selectedEmployeeId]);

  // Per-employee KPI stats for the calendar header
  const calendarStats = useMemo(() => {
    let present = 0, absent = 0, late = 0, leaves = 0, holidays = 0, weekOffs = 0, workingDays = 0, overtime = 0;
    const daysInMonth = new Date(year, month, 0).getDate();
    
    selectedEmpRecords.forEach(r => {
      if (r.overtimeHours && Number(r.overtimeHours) > 0) {
        overtime += Number(r.overtimeHours);
      }
      const s = r.status?.toUpperCase() || '';
      if (['PRESENT', 'WORK_FROM_HOME', 'ON_DUTY'].includes(s)) present++;
      else if (s === 'ABSENT') absent++;
      else if (['LATE', 'HALF_DAY'].includes(s)) late++;
      else if (s.includes('LEAVE') || s === 'ON_LEAVE') leaves++;
      else if (['HOLIDAY'].includes(s)) holidays++;
      else if (['WEEKEND', 'WEEKLY_OFF'].includes(s)) weekOffs++;
      
      if (!['HOLIDAY', 'WEEKEND', 'WEEKLY_OFF'].includes(s)) workingDays++;
    });
    
    // If workingDays is 0, just use the days of month minus weekends as an estimate if needed, 
    // or just calculate based on actual records if they exist.
    const attendancePercent = workingDays > 0 ? ((present + (late * 0.5)) / workingDays * 100).toFixed(2) : '0.00';

    return [
      { label: 'Present', value: present, icon: CheckCircle2, color: '#10B981', bg: 'rgba(16,185,129,0.12)', filterTag: 'Present' },
      { label: 'Absent', value: absent, icon: XCircle, color: '#EF4444', bg: 'rgba(239,68,68,0.12)', filterTag: 'Absent' },
      { label: 'Leave', value: leaves, icon: Timer, color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)', filterTag: 'Leave' },
      { label: 'Half Day', value: late, icon: AlertTriangle, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', filterTag: 'Late / Half Day' },
      { label: 'Holiday', value: holidays, icon: CalendarDays, color: '#0EA5E9', bg: 'rgba(14,165,233,0.12)', filterTag: 'Holidays/Offs' },
      { label: 'Weekly Off', value: weekOffs, icon: Power, color: '#64748B', bg: 'rgba(100,116,139,0.12)', filterTag: 'Holidays/Offs' },
      { label: 'Overtime (Hrs)', value: Number(overtime.toFixed(1)), icon: Clock, color: '#EC4899', bg: 'rgba(236,72,153,0.12)', filterTag: 'Overtime' },
      { label: 'Attendance %', value: `${attendancePercent}%`, subtitle: `(${present} / ${workingDays} Working Days)`, icon: Percent, color: '#10B981', bg: 'rgba(16,185,129,0.05)', isPercent: true, filterTag: null },
    ];
  }, [selectedEmpRecords, year, month]);

  const getMonthName = (m: number): string => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[m - 1] || '';
  };

  const handleDateChange = (dateStr: string) => {
    setSelectedDate(dateStr);
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      setMonth(d.getMonth() + 1);
      setYear(d.getFullYear());
    }
  };

  const loadLockAndCorrections = async () => {
    try {
      const lockRes = await api.get('/attendance/lock-status', { params: { month, year } });
      setLockLog(lockRes.data.data?.log || null);
      setIsLocked(lockRes.data.data?.locked || false);

      setLoadingCorrections(true);
      const corrRes = await api.get('/attendance/corrections');
      setCorrectionRequests(corrRes.data.data?.requests || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingCorrections(false);
    }
  };

  // Load clients, employees, and attendance records
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [clientList, employeeList, recordsRes] = await Promise.all([
          clientService.list(),
          employeeService.list(),
          api.get('/attendance/records', {
            params: {
              'date[gte]': new Date(year, month - 1, 1).toISOString(),
              'date[lte]': new Date(year, month, 0, 23, 59, 59).toISOString(),
              attendanceType: hideFilters ? 'ALL' : attendanceTypeFilter,
              ...(selectedClientId !== 'all' ? { clientId: selectedClientId } : {}),
              limit: 5000,
            }
          }),
        ]);
        setClients(clientList);
        setEmployees(employeeList);
        setRecords(recordsRes.data.data?.records || []);

        // Pre-select for Plant Managers
        if (user?.role === 'plant_manager' || user?.role === 'supervisor') {
          const assigned = user.assignedClientId;
          if (assigned) {
            setSelectedClientId(assigned);
          }
        }

        await loadLockAndCorrections();
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user, month, year, attendanceTypeFilter, selectedClientId]);

  // Build the display list from real validated DB records (attendance uploaded by Payroll Manager)
  const attendanceList = useMemo(() => {
    const formatTime = (t: string | Date | null | undefined) => {
      if (!t) return '—';
      try { return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
      catch { return '—'; }
    };

    // Filter DB records that match the selected date
    const targetDateStr = selectedDate;

    // Select records from DB matching date and attendanceType filter
    let filteredRecords = records.filter(r => {
      const rDateStr = new Date(r.date).toISOString().split('T')[0];
      if (rDateStr !== targetDateStr) return false;

      if (hideFilters) return true;

      const empSource = r.employee?.attendanceSource;
      if (attendanceTypeFilter === 'INTERNAL') {
        return empSource === 'INTERNAL' || (!empSource && !r.employee?.clientId);
      } else {
        return empSource === 'CLIENT_UPLOAD' || r.employee?.clientId;
      }
    });

    // Filter by client if selected
    if (!hideFilters && attendanceTypeFilter === 'EXTERNAL' && selectedClientId !== 'all') {
      filteredRecords = filteredRecords.filter(r =>
        r.employee?.clientId === selectedClientId
      );
    }

    // Supervisor scoping
    if (user?.role === 'supervisor' || user?.role === 'manager' || user?.role === 'teamlead') {
      const supervisorEmp = employees.find(e => e.email === user.email);
      if (supervisorEmp) {
        filteredRecords = filteredRecords.filter(r =>
          r.employee?.managerId === supervisorEmp.id ||
          r.employee?.reportingManagerId === supervisorEmp.id
        );
      }
    }

    // Text search
    if (search) {
      const q = search.toLowerCase();
      filteredRecords = filteredRecords.filter(r => {
        const name = (r.employee?.fullName || r.employee?.displayName || '').toLowerCase();
        const empId = (r.employee?.employeeId || r.employee?.employeeCode || '').toLowerCase();
        return name.includes(q) || empId.includes(q);
      });
    }

    // Map into display format
    return filteredRecords.map(r => {
      const emp = r.employee || {};
      const fullName = emp.fullName || emp.displayName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Unknown';
      const employeeId = emp.employeeId || emp.employeeCode || emp.id || '';

      let attendanceStatus: 'present' | 'absent' | 'late' | 'leave' = 'present';
      const dbStatus = r.status?.toUpperCase() || '';
      if (dbStatus === 'PRESENT' || dbStatus === 'WORK_FROM_HOME' || dbStatus === 'ON_DUTY') {
        attendanceStatus = 'present';
      } else if (dbStatus === 'ABSENT') {
        attendanceStatus = 'absent';
      } else if (dbStatus === 'LATE' || dbStatus === 'HALF_DAY') {
        attendanceStatus = 'late';
      } else if (dbStatus.includes('LEAVE') || dbStatus === 'ON_LEAVE') {
        attendanceStatus = 'leave';
      }

      return {
        id: r.id,
        employeeId,
        fullName,
        client: emp.clientId || '',
        attendanceSource: emp.attendanceSource || 'INTERNAL',
        attendanceStatus,
        checkIn: formatTime(r.checkIn),
        checkOut: formatTime(r.checkOut),
        workingHours: r.workingHours ? Number(r.workingHours) : 0,
        overtime: r.overtimeHours ? Number(r.overtimeHours) : 0,
        shift: r.shift || 'General Shift',
        remarks: r.remarks || '',
        status: r.status,
        // Raw fields for external column mapping
        rawRecord: r,
        rawEmployee: emp,
      };
    });
  }, [records, selectedDate, attendanceTypeFilter, selectedClientId, search, employees, user]);

  // Aggregate stats
  const stats = useMemo(() => {
    let present = 0, late = 0, absent = 0, leave = 0, holidays = 0, overtime = 0;
    attendanceList.forEach(a => {
      if (a.attendanceStatus === 'present') present++;
      else if (a.attendanceStatus === 'late') late++;
      else if (a.attendanceStatus === 'absent') absent++;
      else if (a.attendanceStatus === 'leave') leave++;
      
      const s = a.status?.toUpperCase() || '';
      if (['HOLIDAY', 'WEEKEND', 'WEEKLY_OFF'].includes(s)) holidays++;
      
      if (a.overtime && a.overtime > 0) overtime += a.overtime;
    });

    return [
      { label: 'Present', value: present, icon: CheckCircle2, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
      { label: 'Absent', value: absent, icon: XCircle, color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
      { label: 'Late Arrived', value: late, icon: AlertTriangle, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
      { label: 'Approved Leave', value: leave, icon: Timer, color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
      { label: 'Holidays/Offs', value: holidays, icon: CalendarDays, color: '#0EA5E9', bg: 'rgba(14,165,233,0.12)' },
      { label: 'Overtime (Hrs)', value: overtime, icon: Clock, color: '#F43F5E', bg: 'rgba(244,63,94,0.12)' },
    ];
  }, [attendanceList]);

  // Correction Requests & Locks
  const handleUpdateCorrection = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    const hrRemarksInput = document.getElementById(`remarks-${id}`) as HTMLInputElement;
    const hrRemarks = hrRemarksInput?.value || '';

    try {
      await api.put(`/attendance/corrections/${id}`, { status, hrRemarks });
      addToast({
        title: `Request ${status === 'APPROVED' ? 'Approved' : 'Rejected'}`,
        description: 'Attendance correction status has been updated.',
        variant: 'success'
      });
      await loadLockAndCorrections();
      // Re-load records to reflect changes immediately
      const recordsRes = await api.get('/attendance/records', {
        params: {
          'date[gte]': new Date(year, month - 1, 1).toISOString(),
          'date[lte]': new Date(year, month, 0, 23, 59, 59).toISOString(),
          limit: 5000,
        }
      });
      setRecords(recordsRes.data.data?.records || []);
    } catch (err: any) {
      console.error(err);
      addToast({
        title: 'Error',
        description: err.response?.data?.message || 'Failed to update request status',
        variant: 'error'
      });
    }
  };

  const handleLockAttendance = async () => {
    try {
      await api.post('/attendance/lock', {
        month,
        year,
        payrollCycle: 'Regular Monthly Cycle'
      });
      addToast({
        title: 'Attendance Locked',
        description: 'Attendance records locked successfully. Payroll draft created.',
        variant: 'success'
      });
      await loadLockAndCorrections();
    } catch (err: any) {
      console.error(err);
      addToast({
        title: 'Lock Failed',
        description: err.response?.data?.message || 'Failed to lock attendance',
        variant: 'error'
      });
    }
  };

  // Simulate Export
  const handleExportCSV = () => {
    const clientName = clients.find(c => c.id === selectedClientId)?.clientName || 'All_Clients';
    const csvContent = "data:text/csv;charset=utf-8," 
      + ["Name,Employee ID,Check In,Check Out,Shift,Working Hours,Overtime,Status"]
        .concat(attendanceList.map(a => `${a.fullName},${a.employeeId},${a.checkIn},${a.checkOut},${a.shift},${a.workingHours.toFixed(2)},${a.overtime.toFixed(2)},${a.attendanceStatus}`))
        .join("\n");
        
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Attendance_${clientName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({ title: 'Export Successful', description: `Attendance register exported for ${clientName}`, variant: 'success' });
  };

  const cv = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
  };
  const iv = {
    hidden: { opacity: 0, y: 12 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };

  return (

    <motion.div variants={cv} initial="hidden" animate="visible" className="flex flex-col gap-6">
      {/* Header */}
      <motion.div variants={iv} className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Attendance Register</h1>
          <p className="page-subtitle">{getMonthName(month)} {year} — Monthly Attendance Calendar</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 btn-primary text-xs px-3.5 py-2 font-semibold bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
          >
            <Download size={14} /> Export Register
          </button>
          <Link to="/attendance/timesheets" className="btn-primary flex items-center gap-2 text-xs font-semibold px-4 py-2">
            <BarChart3 size={14} /> Monthly Sheets
          </Link>
        </div>
      </motion.div>

      {/* Filter and Scoping controls */}
      <motion.div variants={iv} className="glass-card bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl p-4 flex flex-col gap-3">
        {/* Row 1: Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              placeholder="Search employee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field w-full pl-9 text-xs"
            />
          </div>

          {!hideFilters && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)] font-semibold">Type:</span>
              <select
                value={attendanceTypeFilter}
                onChange={(e) => {
                  setAttendanceTypeFilter(e.target.value as 'INTERNAL' | 'EXTERNAL');
                  setSelectedClientId('all');
                }}
                className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3 py-1.5 text-[var(--text-primary)] outline-none"
              >
                <option value="INTERNAL">Internal</option>
                <option value="EXTERNAL">External</option>
              </select>
            </div>
          )}

          {!hideFilters && attendanceTypeFilter === 'EXTERNAL' && (
            <div className="flex items-center gap-2">
              <Building size={12} className="text-[var(--text-secondary)]" />
              <select
                value={selectedClientId}
                disabled={user?.role === 'plant_manager' || user?.role === 'supervisor' || user?.role === 'client_admin'}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3 py-1.5 text-[var(--text-primary)] disabled:opacity-60"
              >
                <option value="all">All Clients</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.clientName}</option>)}
              </select>
            </div>
          )}

          {!hideFilters && plants.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)] font-semibold">Plant:</span>
              <select
                value={selectedPlant}
                onChange={(e) => setSelectedPlant(e.target.value)}
                className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3 py-1.5 text-[var(--text-primary)] outline-none"
              >
                <option value="all">All Plants</option>
                {plants.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          )}

          {departments.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)] font-semibold">Dept:</span>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3 py-1.5 text-[var(--text-primary)] outline-none"
              >
                <option value="all">All Departments</option>
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          )}

          {designations.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-secondary)] font-semibold">Desig:</span>
              <select
                value={selectedDesignation}
                onChange={(e) => setSelectedDesignation(e.target.value)}
                className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3 py-1.5 text-[var(--text-primary)] outline-none"
              >
                <option value="all">All Designations</option>
                {designations.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-secondary)] font-semibold">Month:</span>
            <input
              type="month"
              value={`${year}-${month.toString().padStart(2, '0')}`}
              max={new Date().toISOString().slice(0, 7)}
              onChange={(e) => {
                if (e.target.value) {
                  const [y, m] = e.target.value.split('-');
                  setYear(parseInt(y, 10));
                  setMonth(parseInt(m, 10));
                }
              }}
              className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3 py-1.5 text-[var(--text-primary)] outline-none"
            />
          </div>

          <div className="flex items-center gap-2 ml-2 border-l border-[var(--border-color)] pl-4">
            <label className="flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={showLowAttendance}
                onChange={(e) => setShowLowAttendance(e.target.checked)}
                className="rounded border-[var(--border-color)] bg-[var(--bg-primary)] text-rose-600 dark:text-rose-500 focus:ring-rose-500 focus:ring-offset-slate-900"
              />
              Low Attendance (&lt;15 Days)
            </label>
          </div>
        </div>
      </motion.div>

      {/* Tab Navigation for HR / Payroll admin */}
      <motion.div variants={iv} className="flex border-b border-[var(--border-color)] bg-[var(--bg-primary)] p-1 rounded-xl">
        <button
          onClick={() => setActiveTab('register')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'register' ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Attendance Calendar
        </button>
        <button
          onClick={() => setActiveTab('corrections')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
            activeTab === 'corrections' ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Correction Requests
          {correctionRequests.filter(r => r.status === 'PENDING').length > 0 && (
            <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              {correctionRequests.filter(r => r.status === 'PENDING').length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('lock')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'lock' ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          Verification & Lock
        </button>
      </motion.div>

      {isLocked && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-4 rounded-xl bg-rose-950/20 border border-rose-900/40 flex items-start gap-3">
          <AlertCircle className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" size={16} />
          <div>
            <h4 className="text-xs font-bold text-rose-700 dark:text-rose-300">Attendance Period Locked</h4>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Attendance records for {getMonthName(month)} {year} are locked. No edits or correction requests are permitted. Payroll draft calculation has been automatically generated.
            </p>
          </div>
        </motion.div>
      )}

      {activeTab === 'register' && viewMode === 'list' && (
        <motion.div variants={iv} className="glass-card overflow-hidden">
          <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-secondary)] flex justify-between items-center">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">Attendance Summary — {getMonthName(month)} {year}</h2>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">Showing {filteredEmployees.length} employees</p>
            </div>
          </div>
          
          {loading ? (
            <div className="py-24 text-center text-[var(--text-secondary)] text-xs flex justify-center items-center gap-2">
              <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600" />
              Loading records...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee Name</th>
                    <th>ID / Code</th>
                    <th>Department</th>
                    <th>Designation</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Late / Half Day</th>
                    <th>Leave</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedSummaries.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-[var(--text-secondary)] italic text-xs">
                        No employees found matching the filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedSummaries.map((summary) => (
                      <tr key={summary.employee.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: getAvatarBg(summary.employee.fullName) }}>
                              {getInitials(summary.employee.fullName)}
                            </div>
                            <div>
                              <span className="text-xs font-bold text-[var(--text-primary)] block">{summary.employee.fullName}</span>
                              <span className="text-[10px] text-[var(--text-secondary)] block">{(summary.employee as any).attendanceSource === 'CLIENT_UPLOAD' ? 'External' : 'Internal'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="text-xs text-[var(--text-secondary)] font-mono">
                          <div className="flex flex-col">
                            <span className="text-indigo-600 dark:text-indigo-400 font-bold" title="HRIS Employee Code">{(summary.employee as any).hrisEmployeeCode || '—'}</span>
                            <span className="text-[10px] text-[var(--text-secondary)]" title="Client Employee Code">{(summary.employee as any).employeeId || (summary.employee as any).employeeCode || '—'}</span>
                          </div>
                        </td>
                        <td className="text-xs text-[var(--text-secondary)]">{((summary.employee as any).department?.name || (summary.employee as any).department) || '—'}</td>
                        <td className="text-xs text-[var(--text-secondary)]">{((summary.employee as any).designation?.name || (summary.employee as any).designation) || '—'}</td>
                        <td>
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold">{summary.present}</span>
                        </td>
                        <td>
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-red-500/20 text-red-400 text-xs font-bold">{summary.absent}</span>
                        </td>
                        <td>
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-yellow-500/20 text-yellow-400 text-xs font-bold">{summary.late}</span>
                        </td>
                        <td>
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-bold">{summary.leaves}</span>
                        </td>
                        <td>
                          <button
                            onClick={() => {
                              setSelectedEmployeeId(summary.employee.id);
                              setViewMode('calendar');
                            }}
                            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            View Calendar
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && monthlySummaries.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-[var(--border-color)]">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span>Show</span>
                <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
                        className="input-field w-16 py-1 text-xs h-7">
                  {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                <span>of {monthlySummaries.length} employees</span>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
                        className="w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-40 hover:bg-black/10 transition-colors">
                  <ChevronLeft size={14} className="text-[var(--text-secondary)]" />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pg = currentPage <= 3 ? i + 1 : currentPage + i - 2;
                  if (pg > totalPages) return null;
                  return (
                    <button key={pg} onClick={() => setPage(pg)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-medium transition-colors"
                            style={{ background: pg === currentPage ? '#4F46E5' : 'transparent', color: pg === currentPage ? 'white' : 'var(--text-secondary)' }}>
                      {pg}
                    </button>
                  );
                })}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
                        className="w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-40 hover:bg-black/10 transition-colors">
                  <ChevronRight size={14} className="text-[var(--text-secondary)]" />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {activeTab === 'register' && viewMode === 'calendar' && (
        <div className="flex flex-col gap-6">
          {/* Header & Controls */}
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setViewMode('list')}
                className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors px-3 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)]"
              >
                <ChevronLeft size={16} /> Back
              </button>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                {getMonthName(month)} {year} – Attendance Calendar
              </h2>
            </div>
            
            <div className="flex items-center gap-3">
              <button onClick={() => { const d = new Date(); setMonth(d.getMonth()+1); setYear(d.getFullYear()); }} className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] px-4 py-2 border border-[var(--border-color)] bg-[var(--bg-secondary)] rounded-lg hover:bg-[var(--bg-primary)] shadow-sm transition-all">
                <CalendarDays size={16} /> Today
              </button>
              
              <div className="flex items-center border border-[var(--border-color)] rounded-lg bg-[var(--bg-secondary)] shadow-sm">
                <button onClick={() => setMonth(m => m === 1 ? 12 : m - 1)} className="p-2 hover:bg-[var(--bg-primary)] text-[var(--text-secondary)] rounded-l-lg"><ChevronLeft size={16}/></button>
                <select value={month} onChange={e => setMonth(Number(e.target.value))} className="bg-transparent text-sm font-semibold outline-none px-2 text-[var(--text-primary)] appearance-none cursor-pointer">
                  {Array.from({length: 12}, (_, i) => (<option key={i+1} value={i+1}>{getMonthName(i+1)}</option>))}
                </select>
                <select value={year} onChange={e => setYear(Number(e.target.value))} className="bg-transparent text-sm font-semibold outline-none px-2 text-[var(--text-primary)] appearance-none cursor-pointer border-l border-[var(--border-color)]">
                  {Array.from({length: 5}, (_, i) => (<option key={i} value={new Date().getFullYear() - 2 + i}>{new Date().getFullYear() - 2 + i}</option>))}
                </select>
                <button onClick={() => setMonth(m => m === 12 ? 1 : m + 1)} className="p-2 hover:bg-[var(--bg-primary)] text-[var(--text-secondary)] rounded-r-lg border-l border-[var(--border-color)]"><ChevronRight size={16}/></button>
              </div>
            </div>
          </div>

          {/* Summary Cards Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2 lg:gap-3">
            {calendarStats.map((s) => (
              <div 
                key={s.label} 
                onClick={() => {
                  if (s.filterTag) {
                    setCalendarFilter(prev => prev === s.filterTag ? '' : s.filterTag);
                  }
                }}
                className={`flex items-center gap-2 p-3 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-sm transition-all ${
                  s.filterTag ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''
                } ${calendarFilter === s.filterTag ? 'ring-2 ring-indigo-500 shadow-md' : ''} ${calendarFilter && s.filterTag && calendarFilter !== s.filterTag ? 'opacity-40 grayscale' : ''}`}
              >
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: s.bg }}>
                  <s.icon size={16} style={{ color: s.color }} />
                </div>
                <div>
                  <div className="text-xs text-[var(--text-secondary)] font-medium">{s.label}</div>
                  <div className={`text-xl font-bold ${s.isPercent ? 'text-emerald-600 dark:text-emerald-500' : 'text-[var(--text-primary)]'}`}>{s.value}</div>
                  {s.subtitle && <div className="text-[10px] text-[var(--text-muted)] leading-tight">{s.subtitle}</div>}
                </div>
              </div>
            ))}
          </div>

          {/* Filter & Employee Selection Row */}
          <div className="flex items-center justify-between flex-wrap gap-4 py-1">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-[var(--text-secondary)]">Employee</span>
              <div className="px-4 py-2 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg text-sm font-semibold text-[var(--text-primary)] shadow-sm">
                {selectedEmployee ? `${selectedEmployee.fullName} (${(selectedEmployee as any).employeeId || 'N/A'})` : 'No employee selected'}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-[var(--text-secondary)]">Status Filter</span>
              <select
                value={calendarFilter || ''}
                onChange={(e) => setCalendarFilter(e.target.value || null)}
                className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg text-sm px-4 py-2 font-medium text-[var(--text-primary)] outline-none shadow-sm cursor-pointer"
              >
                <option value="">All</option>
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="Late / Half Day">Half Day</option>
                <option value="Leave">Leave</option>
                <option value="Holidays/Offs">Holiday / Weekly Off</option>
              </select>
            </div>
          </div>

          {/* Calendar & Sidebar Layout */}
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            
            {/* Left: Calendar Grid */}
            <div className="flex-1 w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl p-6 shadow-sm">
              <div className="grid grid-cols-7 gap-4 mb-4">
                {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(d => (
                  <div key={d} className="text-center text-xs font-bold text-[var(--text-secondary)] tracking-wider">
                    {d}
                  </div>
                ))}
              </div>

              {(() => {
                const daysInMonth = new Date(year, month, 0).getDate();
                const firstDayIndex = new Date(year, month - 1, 1).getDay();
                const weeks = [];
                let currentWeek = [];

                // Pad start
                const prevMonthDays = new Date(year, month - 1, 0).getDate();
                for (let i = firstDayIndex - 1; i >= 0; i--) {
                  currentWeek.push({ dayNum: prevMonthDays - i, isCurrentMonth: false });
                }

                // Days
                for (let d = 1; d <= daysInMonth; d++) {
                  if (currentWeek.length === 7) { weeks.push(currentWeek); currentWeek = []; }
                  const matchedRecord = selectedEmpRecords.find(r => {
                    const rDate = new Date(r.date);
                    return rDate.getUTCDate() === d && rDate.getUTCMonth() + 1 === month && rDate.getUTCFullYear() === year;
                  });
                  currentWeek.push({ dayNum: d, record: matchedRecord, isCurrentMonth: true });
                }

                // Pad end
                let nextDay = 1;
                while (currentWeek.length < 7) currentWeek.push({ dayNum: nextDay++, isCurrentMonth: false });
                weeks.push(currentWeek);

                const todayUTC = new Date();

                return (
                  <div className="flex flex-col gap-4">
                    {weeks.map((week, wIdx) => (
                      <div key={wIdx} className="grid grid-cols-7 gap-4">
                        {week.map((day, dIdx) => {
                          if (!day.isCurrentMonth) {
                            return (
                              <div key={dIdx} className="min-h-[100px] p-3 rounded-2xl flex flex-col justify-start opacity-40">
                                <span className="text-sm font-semibold text-[var(--text-disabled)]">{day.dayNum}</span>
                              </div>
                            );
                          }

                          const rec = day.record;
                          const st = rec?.status?.toUpperCase() || '';
                          
                          // Modern minimal status colors
                          let bgClass = 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)]';
                          let fgClass = 'text-[var(--text-primary)]';
                          let icon = '';
                          
                          if (rec) {
                            if (['PRESENT'].includes(st)) { bgClass = 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/30'; fgClass = 'text-emerald-700 dark:text-emerald-400'; icon = '✅'; }
                            else if (st === 'ABSENT') { bgClass = 'bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/30'; fgClass = 'text-rose-700 dark:text-rose-400'; icon = '❌'; }
                            else if (['LATE', 'HALF_DAY'].includes(st)) { bgClass = 'bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/30'; fgClass = 'text-amber-700 dark:text-amber-400'; icon = '🟡'; }
                            else if (st.includes('LEAVE') || st === 'ON_LEAVE') { bgClass = 'bg-purple-50 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/30'; fgClass = 'text-purple-700 dark:text-purple-400'; icon = '🟣'; }
                            else if (st === 'HOLIDAY') { bgClass = 'bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/30'; fgClass = 'text-blue-700 dark:text-blue-400'; icon = '🔵'; }
                            else if (['WEEKEND', 'WEEKLY_OFF'].includes(st)) { bgClass = 'bg-gray-100 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/50'; fgClass = 'text-gray-700 dark:text-gray-400'; icon = '⚪'; }
                            else if (st === 'WORK_FROM_HOME') { bgClass = 'bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/30'; fgClass = 'text-indigo-700 dark:text-indigo-400'; icon = '🟦'; }
                            else if (st === 'ON_DUTY') { bgClass = 'bg-orange-50 dark:bg-orange-950/40 border border-orange-100 dark:border-orange-900/30'; fgClass = 'text-orange-700 dark:text-orange-400'; icon = '🟠'; }
                          }

                          const isToday = todayUTC.getUTCDate() === day.dayNum && todayUTC.getUTCMonth() + 1 === month && todayUTC.getUTCFullYear() === year;
                          const isSelected = selectedDayDetail?.day === day.dayNum;
                          
                          const isFilteredOut = calendarFilter && (() => {
                            if (!rec && calendarFilter !== 'Absent') return true;
                            if (calendarFilter === 'Present') return !['PRESENT', 'WORK_FROM_HOME', 'ON_DUTY'].includes(st);
                            if (calendarFilter === 'Absent') return st !== 'ABSENT';
                            if (calendarFilter === 'Late / Half Day') return !['LATE', 'HALF_DAY'].includes(st);
                            if (calendarFilter === 'Leave') return !st.includes('LEAVE') && st !== 'ON_LEAVE';
                            if (calendarFilter === 'Holidays/Offs') return !['HOLIDAY', 'WEEKEND', 'WEEKLY_OFF'].includes(st);
                            if (calendarFilter === 'Overtime') return !(rec?.overtimeHours && Number(rec.overtimeHours) > 0);
                            return false;
                          })();

                          return (
                            <div
                              key={dIdx}
                              onClick={() => {
                                const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day.dayNum).padStart(2, '0')}`;
                                setSelectedDayDetail({ day: day.dayNum, dateStr, record: rec, employee: selectedEmployee });
                              }}
                              className={`relative min-h-[100px] p-3 rounded-2xl flex flex-col transition-all cursor-pointer ${bgClass} hover:shadow-md hover:-translate-y-0.5 ${isSelected ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-[var(--bg-secondary)]' : ''} ${isToday && !isSelected ? 'ring-2 ring-blue-500/50 ring-offset-1 ring-offset-[var(--bg-secondary)]' : ''} ${isFilteredOut ? 'opacity-20 grayscale pointer-events-none' : ''}`}
                            >
                              {isToday && (
                                <div className="absolute -top-2.5 -right-2.5 bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm z-10">
                                  Today
                                </div>
                              )}
                              
                              <span className={`text-sm font-bold ${isToday ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--text-primary)]'}`}>
                                {day.dayNum}
                              </span>
                              
                              <div className="mt-auto pt-2">
                                {rec ? (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-sm">{icon}</span>
                                    <span className={`text-xs font-semibold ${fgClass}`}>
                                      {rec.status.replace(/_/g, ' ')}
                                    </span>
                                  </div>
                                ) : (
                                  null
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Bottom Legend */}
              <div className="mt-8 pt-6 border-t border-[var(--border-color)] flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                {[
                  { icon: '🟢', label: 'Present' }, { icon: '🔴', label: 'Absent' },
                  { icon: '🟡', label: 'Half Day' }, { icon: '🟣', label: 'Leave' },
                  { icon: '🔵', label: 'Holiday' }, { icon: '⚪', label: 'Weekly Off' },
                  { icon: '🟠', label: 'On Duty' }, { icon: '🟦', label: 'WFH' },
                ].map(l => (
                  <span key={l.label} className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                    <span className="text-sm">{l.icon}</span>{l.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Right: Details Panel */}
            <div className="w-full lg:w-80 shrink-0 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-sm flex flex-col overflow-hidden sticky top-6">
              {selectedDayDetail ? (
                <>
                  <div className="p-5 border-b border-[var(--border-color)] flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {new Date(selectedDayDetail.dateStr + 'T00:00:00').toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
                      })}
                    </h3>
                    <button onClick={() => setSelectedDayDetail(null)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                      <XCircle size={20} />
                    </button>
                  </div>

                  <div className="p-5 flex flex-col gap-5">
                    {(() => {
                      const rec = selectedDayDetail.record;
                      const emp = selectedDayDetail.employee as any;
                      const st = rec?.status?.toUpperCase() || '';
                      
                      let bgClass = 'bg-[var(--bg-primary)] border-[var(--border-color)]';
                      let fgClass = 'text-[var(--text-primary)]';
                      let icon = '⚪';
                      
                      if (rec) {
                        if (['PRESENT'].includes(st)) { bgClass = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-900/30'; fgClass = 'text-emerald-700 dark:text-emerald-400'; icon = '🟢'; }
                        else if (st === 'ABSENT') { bgClass = 'bg-rose-50 dark:bg-rose-950/40 border-rose-100 dark:border-rose-900/30'; fgClass = 'text-rose-700 dark:text-rose-400'; icon = '🔴'; }
                        else if (['LATE', 'HALF_DAY'].includes(st)) { bgClass = 'bg-amber-50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-900/30'; fgClass = 'text-amber-700 dark:text-amber-400'; icon = '🟡'; }
                        else if (st.includes('LEAVE') || st === 'ON_LEAVE') { bgClass = 'bg-purple-50 dark:bg-purple-950/40 border-purple-100 dark:border-purple-900/30'; fgClass = 'text-purple-700 dark:text-purple-400'; icon = '🟣'; }
                        else if (st === 'HOLIDAY') { bgClass = 'bg-blue-50 dark:bg-blue-950/40 border-blue-100 dark:border-blue-900/30'; fgClass = 'text-blue-700 dark:text-blue-400'; icon = '🔵'; }
                        else if (['WEEKEND', 'WEEKLY_OFF'].includes(st)) { bgClass = 'bg-gray-100 dark:bg-slate-800/60 border-gray-200 dark:border-slate-700/50'; fgClass = 'text-gray-700 dark:text-gray-400'; icon = '⚪'; }
                        else if (st === 'WORK_FROM_HOME') { bgClass = 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/30'; fgClass = 'text-indigo-700 dark:text-indigo-400'; icon = '🟦'; }
                        else if (st === 'ON_DUTY') { bgClass = 'bg-orange-50 dark:bg-orange-950/40 border-orange-100 dark:border-orange-900/30'; fgClass = 'text-orange-700 dark:text-orange-400'; icon = '🟠'; }
                      }

                      return (
                        <>
                          <div className={`flex items-center gap-3 p-4 rounded-xl border ${bgClass}`}>
                            <span className="text-2xl">{icon}</span>
                            <div>
                              <div className={`text-sm font-bold ${fgClass}`}>{rec ? rec.status.replace(/_/g, ' ') : 'No Data'}</div>
                            </div>
                          </div>

                          <div className="space-y-4 text-sm mt-2">
                            <div>
                              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Remarks</div>
                              <div className="text-[var(--text-primary)]">{rec?.remarks || '—'}</div>
                            </div>
                            
                            <div>
                              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Overtime</div>
                              <div className="text-[var(--text-primary)]">{rec?.overtimeHours ? `${Number(rec.overtimeHours).toFixed(1)} Hours` : '—'}</div>
                            </div>
                            
                            <div>
                              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Status Source</div>
                              <div className="text-[var(--text-primary)]">
                                {emp?.attendanceSource === 'CLIENT_UPLOAD' ? 'Excel Import' : 'System Marked'}
                              </div>
                            </div>

                            <div className="pt-4 border-t border-[var(--border-color)]">
                              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Uploaded By</div>
                              <div className="text-[var(--text-primary)]">{rec?.createdBy || 'Payroll Manager'}</div>
                            </div>

                            <div>
                              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Uploaded On</div>
                              <div className="text-[var(--text-primary)]">
                                {rec?.createdAt ? new Date(rec.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                              </div>
                            </div>
                          </div>
                        </>
                      );
                    })()}

                  </div>
                  <div className="p-5 border-t border-[var(--border-color)] bg-[var(--bg-primary)]">
                    <button onClick={() => setViewMode('list')} className="w-full py-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:bg-[var(--border-color)] text-sm font-semibold text-[var(--text-primary)] transition-colors">
                      View Employee Monthly Summary
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-8 flex flex-col items-center justify-center text-center h-full opacity-60">
                  <CalendarDays size={48} className="text-[var(--text-muted)] mb-4" />
                  <h4 className="text-base font-bold text-[var(--text-primary)] mb-2">No Date Selected</h4>
                  <p className="text-sm text-[var(--text-secondary)]">Click on any date in the calendar to view detailed attendance info.</p>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
      {activeTab === 'corrections' && (
        <motion.div variants={iv} className="glass-card overflow-hidden">
          <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Attendance Correction Requests</h2>
          </div>
          {loadingCorrections ? (
            <div className="py-24 text-center text-[var(--text-secondary)] text-xs flex justify-center items-center gap-2">
              <span className="animate-spin rounded-full h-4.5 w-4.5 border-b-2 border-indigo-600" />
              Loading requests...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Date</th>
                    <th>Issue</th>
                    <th>Correct Status</th>
                    <th>Employee Remarks</th>
                    <th>HR Remarks & Action</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {correctionRequests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-[var(--text-secondary)] italic text-xs">
                        No correction requests found.
                      </td>
                    </tr>
                  ) : (
                    correctionRequests.map((req) => {
                      const emp = req.employee || employees.find(e => e.id === req.employeeId) || {} as any;
                      const empName = emp.fullName || emp.displayName || 'Unknown Employee';
                      const empCode = emp.employeeId || emp.employeeCode || emp.id || '—';
                      return (
                      <tr key={req.id}>
                        <td>
                          <div>
                            <span className="text-xs font-bold text-[var(--text-primary)] block">{empName}</span>
                            <span className="text-[10px] text-[var(--text-secondary)] block">{empCode}</span>
                          </div>
                        </td>
                        <td className="text-xs text-[var(--text-secondary)]">
                          {new Date(req.date).toLocaleDateString('en-IN')}
                        </td>
                        <td className="text-xs text-[var(--text-primary)]">
                          {req.issue}
                        </td>
                        <td className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          {req.correctStatus}
                        </td>
                        <td className="text-xs text-[var(--text-secondary)] italic max-w-xs truncate">
                          {req.remarks}
                        </td>
                        <td>
                          {req.status === 'PENDING' ? (
                            <div className="flex items-center gap-2 py-1">
                              <input
                                type="text"
                                placeholder="HR notes..."
                                id={`remarks-${req.id}`}
                                className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-lg text-xs px-2.5 py-1 text-[var(--text-primary)] w-44 outline-none focus:border-indigo-500"
                              />
                              <button
                                onClick={() => handleUpdateCorrection(req.id, 'APPROVED')}
                                className="text-[10px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1 rounded-lg"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleUpdateCorrection(req.id, 'REJECTED')}
                                className="text-[10px] bg-rose-600 hover:bg-rose-500 text-white font-bold px-3 py-1 rounded-lg"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-[var(--text-secondary)] italic">
                              {req.hrRemarks || 'No remarks provided.'}
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase ${
                            req.status === 'APPROVED' ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-900/30' :
                            req.status === 'REJECTED' ? 'bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-900/30' :
                            'bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-900/30'
                          }`}>
                            {req.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}

      {activeTab === 'lock' && (
        <motion.div variants={iv} className="glass-card p-6 flex flex-col gap-6">
          <div className="flex items-center gap-2 pb-4 border-b border-[var(--border-color)]">
            <Clock className="text-indigo-600 dark:text-indigo-400" size={18} />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Attendance Verification & Monthly Lock</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider">Verification Checklist</h3>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl">
                  <div className="flex items-center gap-2">
                    {correctionRequests.filter(r => r.status === 'PENDING').length === 0 ? (
                      <CheckCircle2 className="text-emerald-600 dark:text-emerald-400" size={16} />
                    ) : (
                      <AlertTriangle className="text-rose-600 dark:text-rose-400" size={16} />
                    )}
                    <span className="text-xs text-[var(--text-primary)]">Pending Correction Requests</span>
                  </div>
                  <span className={`text-xs font-mono font-bold ${correctionRequests.filter(r => r.status === 'PENDING').length === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {correctionRequests.filter(r => r.status === 'PENDING').length} Pending
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl">
                  <div className="flex items-center gap-2">
                    <Users className="text-indigo-600 dark:text-indigo-400" size={16} />
                    <span className="text-xs text-[var(--text-primary)]">Active Employee Count</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                    {employees.length} Associates
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="text-cyan-400" size={16} />
                    <span className="text-xs text-[var(--text-primary)]">Final Working Days</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                    26 Days
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5 bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-2xl flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-bold text-[var(--text-primary)]">Attendance Lock Panel</h4>
                <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                  Locking attendance prevents any manual registers, check-ins/outs, or employee correction submissions.
                  <strong> The monthly payroll draft calculation will be generated automatically upon locking.</strong>
                </p>
              </div>

              <div className="mt-6 pt-6 border-t border-[var(--border-color)]">
                {isLocked ? (
                  <div className="space-y-2">
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5 animate-pulse">
                      <CheckCircle2 size={14} /> Attendance Locked
                    </div>
                    <div className="text-[10px] text-[var(--text-secondary)]">
                      Locked by <strong>{lockLog?.lockedBy?.email || 'System'}</strong> on {lockLog?.lockDate ? new Date(lockLog.lockDate).toLocaleString('en-IN') : '—'}
                    </div>
                  </div>
                ) : (
                  <button
                    disabled={correctionRequests.filter(r => r.status === 'PENDING').length > 0}
                    onClick={handleLockAttendance}
                    className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 disabled:bg-[var(--bg-secondary)] disabled:text-[var(--text-secondary)] text-white text-xs font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-1.5"
                  >
                    Lock Attendance for {getMonthName(month)} {year}
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

function EmployeeAttendanceView({ user }: { user: any }) {
  const { addToast } = useUIStore();
  const [employee, setEmployee] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  // Correction Request States
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [correctionDate, setCorrectionDate] = useState('');
  const [correctionIssue, setCorrectionIssue] = useState('Incorrect status');
  const [correctionStatus, setCorrectionStatus] = useState('PRESENT');
  const [correctionRemarks, setCorrectionRemarks] = useState('');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);
  const [myCorrections, setMyCorrections] = useState<any[]>([]);
  const [isLocked, setIsLocked] = useState(false);
  const [selectedEmpDayDetail, setSelectedEmpDayDetail] = useState<any>(null);
  const [calendarFilter, setCalendarFilter] = useState<string | null>(null);

  const loadMyData = async () => {
    try {
      const lockRes = await api.get('/attendance/lock-status', { params: { month, year } });
      setIsLocked(lockRes.data.data?.locked || false);

      const corrRes = await api.get('/attendance/corrections');
      setMyCorrections(corrRes.data.data?.requests || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const empRes = await api.get(`/employees`, { params: { email: user.email } });
        const emp = empRes.data.data?.employees?.[0];
        setEmployee(emp);

        if (emp) {
          // Pad month/day helper
          const pad = (n: number) => String(n).padStart(2, '0');
          const dateGte = `${year}-${pad(month)}-01T00:00:00.000Z`;
          const dateLte = `${year}-${pad(month)}-${pad(new Date(year, month, 0).getDate())}T23:59:59.999Z`;

          const recordsRes = await api.get('/attendance/records', {
            params: {
              employeeId: emp.id,
              'date[gte]': dateGte,
              'date[lte]': dateLte,
              limit: 100,
            }
          });
          const fetchedRecords = recordsRes.data.data?.records || [];
          // Sort ascending by attendance date safely without timezone drifts
          fetchedRecords.sort((a: any, b: any) => {
            const aParts = a.date.split('T')[0].split('-').map(Number);
            const bParts = b.date.split('T')[0].split('-').map(Number);
            const aVal = aParts[0] * 10000 + aParts[1] * 100 + aParts[2];
            const bVal = bParts[0] * 10000 + bParts[1] * 100 + bParts[2];
            return aVal - bVal;
          });
          setRecords(fetchedRecords);

          // If employee obj doesn't have client relation, pull it from the first record
          if (!emp.client && fetchedRecords.length > 0 && fetchedRecords[0].employee?.client) {
            setEmployee({ ...emp, client: fetchedRecords[0].employee.client });
          }
        }

        await loadMyData();
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user, month, year]);


  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctionDate) {
      addToast({ title: 'Validation Error', description: 'Please select a date.', variant: 'error' });
      return;
    }

    try {
      setSubmittingCorrection(true);
      await api.post('/attendance/corrections', {
        date: correctionDate,
        issue: correctionIssue,
        correctStatus: correctionStatus,
        remarks: correctionRemarks
      });
      addToast({ title: 'Request Submitted', description: 'Attendance correction request submitted to HR.', variant: 'success' });
      setShowCorrectionModal(false);
      setCorrectionDate('');
      setCorrectionRemarks('');
      await loadMyData();
    } catch (err: any) {
      console.error(err);
      addToast({
        title: 'Submission Failed',
        description: err.response?.data?.message || 'Failed to submit correction request',
        variant: 'error'
      });
    } finally {
      setSubmittingCorrection(false);
    }
  };

  const stats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let leaves = 0;
    let holidays = 0;
    let overtime = 0;

    records.forEach(r => {
      const status = r.status?.toUpperCase();
      if (['PRESENT', 'LATE', 'HALF_DAY', 'WORK_FROM_HOME', 'ON_DUTY'].includes(status)) {
        present++;
      } else if (status === 'ABSENT') {
        absent++;
      } else if (status === 'ON_LEAVE' || status.includes('LEAVE')) {
        leaves++;
      } else if (['HOLIDAY', 'WEEKEND', 'WEEKLY_OFF'].includes(status)) {
        holidays++;
      }
      if (r.overtimeHours) {
        overtime += Number(r.overtimeHours);
      }
    });

    return {
      present,
      absent,
      leaves,
      holidays,
      workingDays: records.length,
      overtime: Number(overtime.toFixed(1))
    };
  }, [records]);

  const getMonthName = (m: number): string => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[m - 1] || '';
  };

  const getStatusBadgeClass = (status: string) => {
    const s = status?.toUpperCase() || '';
    if (['PRESENT', 'ON_DUTY', 'WORK_FROM_HOME'].includes(s)) return 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    if (['LATE', 'HALF_DAY'].includes(s)) return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
    if (s === 'ABSENT') return 'bg-red-500/20 text-red-300 border-red-500/30';
    if (s.includes('LEAVE')) return 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border-indigo-500/30';
    return 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border-[var(--border-color)]';
  };

  if (loading) {
    return (
      <div className="py-32 text-center text-[var(--text-secondary)] text-xs flex justify-center items-center gap-2">
        <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600" />
        Loading your attendance records...
      </div>
    );
  }

  const isClientUpload = employee?.attendanceSource === 'CLIENT_UPLOAD';

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title text-[var(--text-primary)]">My Attendance Register</h1>
          <p className="page-subtitle text-[var(--text-secondary)]">View your monthly shift times, working hours, and clock history</p>
        </div>
        <div className="flex gap-2 items-center flex-wrap">
          <button
            onClick={() => setShowCorrectionModal(true)}
            disabled={isLocked}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-[var(--bg-secondary)] disabled:text-[var(--text-secondary)] text-white text-xs font-bold rounded-xl shadow transition-colors"
          >
            Request Correction
          </button>
          {/* Month Navigation */}
          <div className="flex items-center gap-1 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-1 py-0.5">
            <button
              onClick={() => { if (month === 1) { setMonth(12); setYear((y: number) => y - 1); } else setMonth((m: number) => m - 1); }}
              className="p-1.5 rounded-lg hover:bg-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-xs font-bold text-[var(--text-primary)] px-2 min-w-[110px] text-center">{getMonthName(month)} {year}</span>
            <button
              onClick={() => { if (month === 12) { setMonth(1); setYear((y: number) => y + 1); } else setMonth((m: number) => m + 1); }}
              className="p-1.5 rounded-lg hover:bg-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ChevronRight size={14} />
            </button>
          </div>
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3 py-1.5 text-[var(--text-primary)] outline-none"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={m}>{getMonthName(m)}</option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3 py-1.5 text-[var(--text-primary)] outline-none"
          >
            {[2024, 2025, 2026, 2027, 2028].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {isClientUpload && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-900/40 flex items-start gap-3"
        >
          <AlertCircle className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" size={16} />
          <div>
            <h4 className="text-xs font-bold text-indigo-700 dark:text-indigo-300">Attendance Source: Client Attendance</h4>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Your attendance is recorded by the client and is imported monthly into the portal. You cannot mark check-in/out through the HRMS portal directly.
            </p>
          </div>
        </motion.div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Present Days', filterTag: 'Present', value: stats.present, color: '#10B981', bg: 'rgba(16,185,129,0.1)' },
          { label: 'Absent Days', filterTag: 'Absent', value: stats.absent, color: '#EF4444', bg: 'rgba(239,68,68,0.1)' },
          { label: 'Leaves Taken', filterTag: 'Leave', value: stats.leaves, color: '#6366F1', bg: 'rgba(99,102,241,0.1)' },
          { label: 'Holidays/Offs', filterTag: 'Holidays/Offs', value: stats.holidays, color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
          { label: 'Total Logs', filterTag: null, value: stats.workingDays, color: '#06B6D4', bg: 'rgba(6,182,212,0.1)' },
          { label: 'Overtime (Hrs)', filterTag: 'Overtime', value: stats.overtime, color: '#EC4899', bg: 'rgba(236,72,153,0.1)' }
        ].map(s => (
          <div 
            key={s.label} 
            onClick={() => s.filterTag && setCalendarFilter(prev => prev === s.filterTag ? null : s.filterTag)}
            className={`glass-card p-4 text-center flex flex-col items-center transition-all duration-300 ${s.filterTag ? 'cursor-pointer' : ''} ${calendarFilter === s.filterTag ? 'ring-2 ring-indigo-500 scale-105 shadow-lg' : calendarFilter && s.filterTag ? 'opacity-40 grayscale scale-95' : s.filterTag ? 'hover:scale-[1.02]' : ''}`}
          >
            <span className="text-[10px] text-[var(--text-secondary)] block font-medium uppercase tracking-wider mb-1.5">{s.label}</span>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-2" style={{ background: s.bg }}>
              <span className="text-sm font-bold" style={{ color: s.color }}>{s.value}</span>
            </div>
          </div>
        ))}
      </div>

          {/* Calendar & Sidebar Layout */}
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            
            {/* Left: Calendar Grid */}
            <div className="flex-1 w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl p-6 shadow-sm">
              <div className="grid grid-cols-7 gap-4 mb-4">
                {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(d => (
                  <div key={d} className="text-center text-xs font-bold text-[var(--text-secondary)] tracking-wider">
                    {d}
                  </div>
                ))}
              </div>

              {(() => {
                const daysInMonth = new Date(year, month, 0).getDate();
                const firstDayIndex = new Date(year, month - 1, 1).getDay();
                const weeks = [];
                let currentWeek = [];

                // Pad start
                const prevMonthDays = new Date(year, month - 1, 0).getDate();
                for (let i = firstDayIndex - 1; i >= 0; i--) {
                  currentWeek.push({ dayNum: prevMonthDays - i, isCurrentMonth: false });
                }

                // Days
                for (let d = 1; d <= daysInMonth; d++) {
                  if (currentWeek.length === 7) { weeks.push(currentWeek); currentWeek = []; }
                  const matchedRecord = records.find(r => {
                    const rDate = new Date(r.date);
                    return rDate.getUTCDate() === d && rDate.getUTCMonth() + 1 === month && rDate.getUTCFullYear() === year;
                  });
                  currentWeek.push({ dayNum: d, record: matchedRecord, isCurrentMonth: true });
                }

                // Pad end
                let nextDay = 1;
                while (currentWeek.length < 7) currentWeek.push({ dayNum: nextDay++, isCurrentMonth: false });
                weeks.push(currentWeek);

                const todayUTC = new Date();

                return (
                  <div className="flex flex-col gap-4">
                    {weeks.map((week, wIdx) => (
                      <div key={wIdx} className="grid grid-cols-7 gap-4">
                        {week.map((day, dIdx) => {
                          if (!day.isCurrentMonth) {
                            return (
                              <div key={dIdx} className="min-h-[100px] p-3 rounded-2xl flex flex-col justify-start opacity-40">
                                <span className="text-sm font-semibold text-[var(--text-disabled)]">{day.dayNum}</span>
                              </div>
                            );
                          }

                          const rec = day.record;
                          const st = rec?.status?.toUpperCase() || '';
                          
                          // Modern minimal status colors
                          let bgClass = 'bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)]';
                          let fgClass = 'text-[var(--text-primary)]';
                          let icon = '';
                          
                          if (rec) {
                            if (['PRESENT'].includes(st)) { bgClass = 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/30'; fgClass = 'text-emerald-700 dark:text-emerald-400'; icon = '✅'; }
                            else if (st === 'ABSENT') { bgClass = 'bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/30'; fgClass = 'text-rose-700 dark:text-rose-400'; icon = '❌'; }
                            else if (['LATE', 'HALF_DAY'].includes(st)) { bgClass = 'bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/30'; fgClass = 'text-amber-700 dark:text-amber-400'; icon = '🟡'; }
                            else if (st.includes('LEAVE') || st === 'ON_LEAVE') { bgClass = 'bg-purple-50 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/30'; fgClass = 'text-purple-700 dark:text-purple-400'; icon = '🟣'; }
                            else if (st === 'HOLIDAY') { bgClass = 'bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/30'; fgClass = 'text-blue-700 dark:text-blue-400'; icon = '🔵'; }
                            else if (['WEEKEND', 'WEEKLY_OFF'].includes(st)) { bgClass = 'bg-gray-100 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/50'; fgClass = 'text-gray-700 dark:text-gray-400'; icon = '⚪'; }
                            else if (st === 'WORK_FROM_HOME') { bgClass = 'bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/30'; fgClass = 'text-indigo-700 dark:text-indigo-400'; icon = '🟦'; }
                            else if (st === 'ON_DUTY') { bgClass = 'bg-orange-50 dark:bg-orange-950/40 border border-orange-100 dark:border-orange-900/30'; fgClass = 'text-orange-700 dark:text-orange-400'; icon = '🟠'; }
                          }

                          const isToday = todayUTC.getUTCDate() === day.dayNum && todayUTC.getUTCMonth() + 1 === month && todayUTC.getUTCFullYear() === year;
                          const isSelected = selectedEmpDayDetail?.day === day.dayNum;
                          
                          const isFilteredOut = calendarFilter && (() => {
                            if (!rec && calendarFilter !== 'Absent') return true;
                            if (calendarFilter === 'Present') return !['PRESENT', 'WORK_FROM_HOME', 'ON_DUTY'].includes(st);
                            if (calendarFilter === 'Absent') return st !== 'ABSENT';
                            if (calendarFilter === 'Late / Half Day') return !['LATE', 'HALF_DAY'].includes(st);
                            if (calendarFilter === 'Leave') return !st.includes('LEAVE') && st !== 'ON_LEAVE';
                            if (calendarFilter === 'Holidays/Offs') return !['HOLIDAY', 'WEEKEND', 'WEEKLY_OFF'].includes(st);
                            if (calendarFilter === 'Overtime') return !(rec?.overtimeHours && Number(rec.overtimeHours) > 0);
                            return false;
                          })();

                          return (
                            <div
                              key={dIdx}
                              onClick={() => {
                                const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day.dayNum).padStart(2, '0')}`;
                                setSelectedEmpDayDetail({ day: day.dayNum, dateStr, record: rec, employee: employee });
                              }}
                              className={`relative min-h-[100px] p-3 rounded-2xl flex flex-col transition-all cursor-pointer ${bgClass} hover:shadow-md hover:-translate-y-0.5 ${isSelected ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-[var(--bg-secondary)]' : ''} ${isToday && !isSelected ? 'ring-2 ring-blue-500/50 ring-offset-1 ring-offset-[var(--bg-secondary)]' : ''} ${isFilteredOut ? 'opacity-20 grayscale pointer-events-none' : ''}`}
                            >
                              {isToday && (
                                <div className="absolute -top-2.5 -right-2.5 bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm z-10">
                                  Today
                                </div>
                              )}
                              
                              <span className={`text-sm font-bold ${isToday ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--text-primary)]'}`}>
                                {day.dayNum}
                              </span>
                              
                              <div className="mt-auto pt-2">
                                {rec ? (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-sm">{icon}</span>
                                    <span className={`text-xs font-semibold ${fgClass}`}>
                                      {rec.status.replace(/_/g, ' ')}
                                    </span>
                                  </div>
                                ) : (
                                  null
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Bottom Legend */}
              <div className="mt-8 pt-6 border-t border-[var(--border-color)] flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                {[
                  { icon: '🟢', label: 'Present' }, { icon: '🔴', label: 'Absent' },
                  { icon: '🟡', label: 'Half Day' }, { icon: '🟣', label: 'Leave' },
                  { icon: '🔵', label: 'Holiday' }, { icon: '⚪', label: 'Weekly Off' },
                  { icon: '🟠', label: 'On Duty' }, { icon: '🟦', label: 'WFH' },
                ].map(l => (
                  <span key={l.label} className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                    <span className="text-sm">{l.icon}</span>{l.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Right: Details Panel */}
            <div className="w-full lg:w-80 shrink-0 bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl shadow-sm flex flex-col overflow-hidden sticky top-6">
              {selectedEmpDayDetail ? (
                <>
                  <div className="p-5 border-b border-[var(--border-color)] flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {new Date(selectedEmpDayDetail.dateStr + 'T00:00:00').toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'long', year: 'numeric', weekday: 'long'
                      })}
                    </h3>
                    <button onClick={() => setSelectedEmpDayDetail(null)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
                      <XCircle size={20} />
                    </button>
                  </div>

                  <div className="p-5 flex flex-col gap-5">
                    {(() => {
                      const rec = selectedEmpDayDetail.record;
                      const emp = selectedEmpDayDetail.employee as any;
                      const st = rec?.status?.toUpperCase() || '';
                      
                      let bgClass = 'bg-[var(--bg-primary)] border-[var(--border-color)]';
                      let fgClass = 'text-[var(--text-primary)]';
                      let icon = '⚪';
                      
                      if (rec) {
                        if (['PRESENT'].includes(st)) { bgClass = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-900/30'; fgClass = 'text-emerald-700 dark:text-emerald-400'; icon = '🟢'; }
                        else if (st === 'ABSENT') { bgClass = 'bg-rose-50 dark:bg-rose-950/40 border-rose-100 dark:border-rose-900/30'; fgClass = 'text-rose-700 dark:text-rose-400'; icon = '🔴'; }
                        else if (['LATE', 'HALF_DAY'].includes(st)) { bgClass = 'bg-amber-50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-900/30'; fgClass = 'text-amber-700 dark:text-amber-400'; icon = '🟡'; }
                        else if (st.includes('LEAVE') || st === 'ON_LEAVE') { bgClass = 'bg-purple-50 dark:bg-purple-950/40 border-purple-100 dark:border-purple-900/30'; fgClass = 'text-purple-700 dark:text-purple-400'; icon = '🟣'; }
                        else if (st === 'HOLIDAY') { bgClass = 'bg-blue-50 dark:bg-blue-950/40 border-blue-100 dark:border-blue-900/30'; fgClass = 'text-blue-700 dark:text-blue-400'; icon = '🔵'; }
                        else if (['WEEKEND', 'WEEKLY_OFF'].includes(st)) { bgClass = 'bg-gray-100 dark:bg-slate-800/60 border-gray-200 dark:border-slate-700/50'; fgClass = 'text-gray-700 dark:text-gray-400'; icon = '⚪'; }
                        else if (st === 'WORK_FROM_HOME') { bgClass = 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/30'; fgClass = 'text-indigo-700 dark:text-indigo-400'; icon = '🟦'; }
                        else if (st === 'ON_DUTY') { bgClass = 'bg-orange-50 dark:bg-orange-950/40 border-orange-100 dark:border-orange-900/30'; fgClass = 'text-orange-700 dark:text-orange-400'; icon = '🟠'; }
                      }

                      return (
                        <>
                          <div className={`flex items-center gap-3 p-4 rounded-xl border ${bgClass}`}>
                            <span className="text-2xl">{icon}</span>
                            <div>
                              <div className={`text-sm font-bold ${fgClass}`}>{rec ? rec.status.replace(/_/g, ' ') : 'No Data'}</div>
                            </div>
                          </div>

                          <div className="space-y-4 text-sm mt-2">
                            <div>
                              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Remarks</div>
                              <div className="text-[var(--text-primary)]">{rec?.remarks || '—'}</div>
                            </div>
                            
                            <div>
                              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Overtime</div>
                              <div className="text-[var(--text-primary)]">{rec?.overtimeHours ? `${Number(rec.overtimeHours).toFixed(1)} Hours` : '—'}</div>
                            </div>
                            
                            <div>
                              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Status Source</div>
                              <div className="text-[var(--text-primary)]">
                                {emp?.attendanceSource === 'CLIENT_UPLOAD' ? 'Excel Import' : 'System Marked'}
                              </div>
                            </div>

                            <div className="pt-4 border-t border-[var(--border-color)]">
                              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Uploaded By</div>
                              <div className="text-[var(--text-primary)]">{rec?.createdBy || 'Payroll Manager'}</div>
                            </div>

                            <div>
                              <div className="text-xs font-semibold text-[var(--text-secondary)] mb-1">Uploaded On</div>
                              <div className="text-[var(--text-primary)]">
                                {rec?.createdAt ? new Date(rec.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                              </div>
                            </div>
                          </div>
                        </>
                      );
                    })()}

                  </div>
                  <div className="p-5 border-t border-[var(--border-color)] bg-[var(--bg-primary)]">
                    
                  </div>
                </>
              ) : (
                <div className="p-8 flex flex-col items-center justify-center text-center h-full opacity-60">
                  <CalendarDays size={48} className="text-[var(--text-muted)] mb-4" />
                  <h4 className="text-base font-bold text-[var(--text-primary)] mb-2">No Date Selected</h4>
                  <p className="text-sm text-[var(--text-secondary)]">Click on any date in the calendar to view detailed attendance info.</p>
                </div>
              )}
            </div>

          </div>

      {/* Correction Requests Section */}
      <div className="glass-card overflow-hidden mt-6">
        <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-secondary)] flex justify-between items-center">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">My Correction Requests Log</h2>
        </div>
        <div className="overflow-x-auto">
          {(() => {
            const filteredCorrections = myCorrections.filter((corr) => {
              if (!corr.date) return false;
              const d = new Date(corr.date);
              return (d.getMonth() + 1) === month && d.getFullYear() === year;
            });

            return (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Issue Category</th>
                    <th>Status Requested</th>
                    <th>Reason/Remarks</th>
                    <th>HR Comments</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCorrections.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[var(--text-secondary)] italic text-xs">
                        No correction requests submitted for this month.
                      </td>
                    </tr>
                  ) : (
                    filteredCorrections.map((corr) => (
                      <tr key={corr.id}>
                        <td className="text-xs font-mono text-[var(--text-primary)]">{new Date(corr.date).toLocaleDateString('en-IN')}</td>
                        <td className="text-xs text-[var(--text-primary)]">{corr.issue}</td>
                        <td className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">{corr.correctStatus}</td>
                        <td className="text-xs text-[var(--text-secondary)] italic max-w-xs truncate">{corr.remarks}</td>
                        <td className="text-xs text-[var(--text-secondary)] italic">{corr.hrRemarks || '—'}</td>
                        <td>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase ${
                            corr.status === 'APPROVED' ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-900/30' :
                            corr.status === 'REJECTED' ? 'bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-900/30' :
                            'bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-900/30'
                          }`}>
                            {corr.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            );
          })()}
        </div>
      </div>

      {/* Request Correction Modal */}
      {showCorrectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-primary)] backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center pb-2 border-b border-[var(--border-color)]">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">Submit Attendance Correction</h3>
              <button onClick={() => setShowCorrectionModal(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                &times;
              </button>
            </div>

            <form onSubmit={handleCorrectionSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-[var(--text-secondary)]">Date to Correct</label>
                <input
                  type="date"
                  required
                  value={correctionDate}
                  onChange={(e) => setCorrectionDate(e.target.value)}
                  className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3.5 py-2 text-[var(--text-primary)] w-full outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-[var(--text-secondary)]">Attendance Issue</label>
                <select
                  value={correctionIssue}
                  onChange={(e) => setCorrectionIssue(e.target.value)}
                  className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3.5 py-2 text-[var(--text-primary)] w-full outline-none focus:border-indigo-500"
                >
                  {(!employee || (employee.attendanceSource !== 'CLIENT_UPLOAD' && !employee.clientId)) ? (
                    <>
                      <option value="Incorrect status">Incorrect status</option>
                      <option value="Missed check-in">Missed check-in</option>
                      <option value="Missed check-out">Missed check-out</option>
                      <option value="Incorrect working hours">Incorrect working hours</option>
                      <option value="Other">Other</option>
                    </>
                  ) : (
                    <>
                      <option value="Incorrect status">Incorrect status</option>
                      <option value="Wrongly marked Absent">Wrongly marked Absent</option>
                      <option value="Overtime not counted">Overtime not counted</option>
                      <option value="Wrong shift uploaded">Wrong shift uploaded</option>
                      <option value="Other">Other</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-[var(--text-secondary)]">Correct Attendance Status</label>
                <select
                  value={correctionStatus}
                  onChange={(e) => setCorrectionStatus(e.target.value)}
                  className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3.5 py-2 text-[var(--text-primary)] w-full outline-none focus:border-indigo-500"
                >
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="HALF_DAY">Half Day</option>
                  <option value="ON_LEAVE">On Leave</option>
                  <option value="HOLIDAY">Holiday</option>
                  <option value="WEEKLY_OFF">Weekly Off</option>
                  {employee && (employee.attendanceSource === 'CLIENT_UPLOAD' || employee.clientId) && (
                    <option value="OVERTIME">Overtime</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-[var(--text-secondary)]">Detailed Remarks / Reason</label>
                <textarea
                  required
                  value={correctionRemarks}
                  onChange={(e) => setCorrectionRemarks(e.target.value)}
                  placeholder="Explain the correction request details..."
                  rows={3}
                  className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-xl text-xs px-3.5 py-2 text-[var(--text-primary)] w-full outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowCorrectionModal(false)}
                  className="px-4 py-2 bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCorrection}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow disabled:opacity-50"
                >
                  {submittingCorrection ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
