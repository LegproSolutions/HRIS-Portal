import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User, CalendarDays, Clock, FileText, Bell, AlertTriangle,
  Briefcase, Building2, MapPin, AlertCircle,
  CheckCircle2, ArrowUpRight, ChevronRight, Calendar,
  Wallet, HeadphonesIcon, RefreshCw, Award,
} from 'lucide-react';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { formatDate, formatRelativeTime, getInitials } from '@/lib/utils';

const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06 } } };
const iv = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } } };
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { cls: string; label: string }> = {
    APPROVED:    { cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20', label: 'Approved'    },
    PENDING:     { cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',         label: 'Pending'     },
    REJECTED:    { cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',             label: 'Rejected'    },
    OPEN:        { cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',             label: 'Open'        },
    RESOLVED:    { cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20', label: 'Resolved'    },
    IN_PROGRESS: { cls: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',     label: 'In Progress' },
    PROCESSED:   { cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20', label: 'Processed'   },
    DRAFT:       { cls: 'bg-slate-500/10 text-slate-500 border-slate-500/20',                             label: 'Draft'       },
  };
  const c = cfg[status?.toUpperCase()] ?? { cls: 'bg-slate-500/10 text-slate-500 border-slate-500/20', label: status };
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${c.cls}`}>{c.label}</span>;
}

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200 dark:bg-slate-700 ${className}`} />;
}

function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto pb-12 space-y-5">
      <div className="rounded-2xl p-6 md:p-8" style={{ background: 'rgba(79,70,229,0.08)', border: '1px solid var(--border-color)' }}>
        <div className="flex items-center gap-5">
          <Skeleton className="w-20 h-20 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-48" />
            <div className="flex gap-3 mt-1">
              <Skeleton className="h-3 w-20" /><Skeleton className="h-3 w-20" /><Skeleton className="h-3 w-20" />
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1,2,3,4].map(i => (
          <div key={i} className="glass-card p-5 space-y-3">
            <Skeleton className="h-4 w-24" /><Skeleton className="h-8 w-16" /><Skeleton className="h-3 w-20" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[1,2].map(i => (
          <div key={i} className="glass-card p-6 space-y-4">
            <div className="flex justify-between"><Skeleton className="h-4 w-32" /><Skeleton className="h-4 w-16" /></div>
            <Skeleton className="h-16 w-full rounded-xl" />
            <div className="grid grid-cols-4 gap-2">{[1,2,3,4].map(j => <Skeleton key={j} className="h-14 rounded-xl" />)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionEmpty({ icon: Icon, message }: { icon: React.ElementType; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <Icon size={28} className="mb-2 opacity-25" style={{ color: 'var(--text-secondary)' }} />
      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{message}</p>
    </div>
  );
}

export default function EmployeeDashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (user && user.role !== 'employee') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  if (user && user.role !== 'employee') {
    return null;
  }

  const fetchDashboard = async () => {
    setError(false); setLoading(true);
    try { const res = await api.get('/dashboard/employee'); setData(res.data.data); }
    catch { setError(true); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchDashboard(); }, []);

  const { employee = {}, attendance = [], leaveBalances = [], notifications = [], documents = [], latestPayroll, joiningLetter, leaveRequests = [], tickets = [] } = data ?? {};

  const currentMonthAttendance = useMemo(() => {
    if (!attendance.length) return [];
    const now = new Date();
    return attendance.filter((a: any) => { const d = new Date(a.date); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
  }, [attendance]);

  const attSummary = useMemo(() => {
    const present = currentMonthAttendance.filter((a: any) => a.status === 'PRESENT').length;
    const absent  = currentMonthAttendance.filter((a: any) => a.status === 'ABSENT').length;
    const leave   = currentMonthAttendance.filter((a: any) => ['ON_LEAVE','SICK_LEAVE','CASUAL_LEAVE'].includes(a.status)).length;
    const wOff    = currentMonthAttendance.filter((a: any) => ['WEEKLY_OFF','WEEKEND'].includes(a.status)).length;
    const holiday = currentMonthAttendance.filter((a: any) => a.status === 'HOLIDAY').length;
    const working = currentMonthAttendance.length - wOff - holiday;
    const pct     = working > 0 ? Math.round((present / working) * 100) : 0;
    return { present, absent, leave, holiday, working, pct };
  }, [currentMonthAttendance]);

  const totalAvailableLeave = useMemo(() => leaveBalances.reduce((s: number, b: any) => s + Number(b.available || 0), 0), [leaveBalances]);
  const pendingLeave   = (leaveRequests ?? []).filter((r: any) => r.status === 'PENDING').length;
  const pendingTickets = (tickets ?? []).filter((t: any) => ['OPEN','IN_PROGRESS'].includes(t.status)).length;
  const totalPending   = pendingLeave + pendingTickets;
  const unreadNotifs   = (notifications ?? []).filter((n: any) => !n.isRead);
  const expiredDocs    = (documents ?? []).filter((d: any) => d.expiryDate && new Date(d.expiryDate) < new Date());
  const soonExpiring   = (documents ?? []).filter((d: any) => { if (!d.expiryDate) return false; const diff = (new Date(d.expiryDate).getTime() - Date.now()) / (1000*60*60*24); return diff >= 0 && diff <= 30; });

  const recentRequests = useMemo(() => {
    const leaves = (leaveRequests ?? []).slice(0, 3).map((r: any) => ({ id: r.id, type: 'Leave Request', sub: r.leaveType?.name ?? 'Leave', date: r.appliedAt ?? r.createdAt, status: r.status, link: '/leave', icon: CalendarDays, color: '#4F46E5' }));
    const tix    = (tickets ?? []).slice(0, 3).map((t: any)   => ({ id: t.id, type: 'Help Desk',     sub: (t.subject ?? 'Ticket').slice(0,40), date: t.createdAt, status: t.status, link: `/helpdesk/${t.id}`, icon: HeadphonesIcon, color: '#06B6D4' }));
    return [...leaves, ...tix].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 3);
  }, [leaveRequests, tickets]);

  const upcomingEvents = useMemo(() => {
    const events: { date: Date; label: string; color: string }[] = [];
    const now = new Date();
    if (employee?.joiningDate) {
      const j = new Date(employee.joiningDate);
      const thisYear = new Date(now.getFullYear(), j.getMonth(), j.getDate());
      const diff = (thisYear.getTime() - now.getTime()) / (1000*60*60*24);
      if (diff >= 0 && diff <= 60) events.push({ date: thisYear, label: `Work Anniversary (${now.getFullYear() - j.getFullYear()}yr)`, color: '#F59E0B' });
    }
    if (latestPayroll?.payPeriodEnd) { const d = new Date(latestPayroll.payPeriodEnd); if (d > now) events.push({ date: d, label: 'Payroll Period End', color: '#10B981' }); }
    soonExpiring.forEach((d: any) => events.push({ date: new Date(d.expiryDate), label: `${d.documentType} Expiry`, color: '#EF4444' }));
    return events.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 4);
  }, [employee, latestPayroll, soonExpiring]);

  const displayName = `${employee?.firstName ?? user?.name ?? 'Employee'} ${employee?.lastName ?? ''}`.trim();

  if (loading) return <DashboardSkeleton />;
  if (error || !data) return (
    <div className="flex flex-col items-center justify-center h-96 text-center">
      <AlertCircle className="w-12 h-12 mb-3 text-rose-500" />
      <p className="text-base font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>Unable to load dashboard</p>
      <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>Something went wrong. Please try again.</p>
      <button onClick={fetchDashboard} className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl flex items-center gap-2 transition-colors">
        <RefreshCw size={14} /> Retry
      </button>
    </div>
  );

  return (
    <motion.div variants={cv} initial="hidden" animate="visible" className="max-w-7xl mx-auto pb-12 space-y-5">

      {expiredDocs.length > 0 && (
        <motion.div variants={iv}>
          <Link to="/profile" className="block glass-card p-4 border-l-4 border-amber-500 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle size={16} className="text-amber-500 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">Action Required</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{expiredDocs.length} document{expiredDocs.length > 1 ? 's' : ''} expired — please upload updated copies.</p>
                </div>
              </div>
              <ChevronRight size={14} className="text-amber-500 shrink-0" />
            </div>
          </Link>
        </motion.div>
      )}

      {/* HERO */}
      <motion.div variants={iv}>
        <div className="relative overflow-hidden rounded-2xl p-6 md:p-8" style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 55%, #06B6D4 100%)' }}>
          <div className="absolute -top-12 -right-12 w-56 h-56 rounded-full opacity-[0.07] bg-white pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full opacity-[0.07] bg-white pointer-events-none" />
          <div className="relative flex flex-col md:flex-row items-start md:items-center gap-5">
            <div className="w-[4.5rem] h-[4.5rem] md:w-20 md:h-20 rounded-2xl border-2 border-white/30 overflow-hidden shrink-0 flex items-center justify-center bg-white/20">
              {employee?.profilePicture ? <img src={employee.profilePicture} alt="Profile" className="w-full h-full object-cover" /> : <span className="text-white font-bold text-xl">{getInitials(displayName || 'E')}</span>}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white/70 text-sm font-medium">{getGreeting()}, 👋</p>
              <h1 className="text-white text-2xl md:text-3xl font-bold mt-0.5 truncate">{displayName}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-white/80 text-xs font-medium">
                {employee?.designation?.name && <span className="flex items-center gap-1"><Briefcase size={11} /> {employee.designation.name}</span>}
                {employee?.department?.name  && <span className="flex items-center gap-1"><Building2 size={11} /> {employee.department.name}</span>}
                {employee?.workLocation      && <span className="flex items-center gap-1"><MapPin size={11} /> {employee.workLocation}</span>}
                {employee?.employeeCode      && <span className="px-2 py-0.5 rounded-full bg-white/20 font-mono text-[11px]">ID: {employee.employeeCode}</span>}
                {employee?.joiningDate       && <span className="flex items-center gap-1"><Calendar size={11} /> Joined {formatDate(employee.joiningDate)}</span>}
              </div>
            </div>
            <div className="flex gap-2 sm:gap-3 shrink-0 flex-wrap items-center">
              {unreadNotifs.length > 0 && (
                <div className="text-center px-3 py-2 sm:px-4 sm:py-2 rounded-xl bg-amber-400/30 border border-amber-300/30 min-w-[68px]">
                  <p className="text-white text-lg sm:text-xl font-bold">{unreadNotifs.length}</p>
                  <p className="text-white/70 text-[10px] font-semibold">Alerts</p>
                </div>
              )}
              <Link to="/profile" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm font-semibold border border-white/25 transition-colors"><User size={14} /> View Profile</Link>
              <Link to="/attendance" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/15 transition-colors"><Clock size={14} /> My Attendance</Link>
            </div>
          </div>
        </div>
      </motion.div>

      {/* SUMMARY CARDS */}
      <motion.div variants={iv} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/attendance" className="glass-card p-5 group hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}><Clock size={18} style={{ color: '#4F46E5' }} /></div>
            <ArrowUpRight size={14} className="text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{attSummary.present}<span className="text-sm font-normal text-slate-400">/{attSummary.working}</span></p>
          <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>Days Present</p>
          <div className="mt-3 h-1.5 w-full rounded-full" style={{ background: 'rgba(79,70,229,0.12)' }}>
            <div className="h-full rounded-full" style={{ width: `${attSummary.pct}%`, background: '#4F46E5' }} />
          </div>
          <p className="text-[10px] font-semibold mt-1.5" style={{ color: attSummary.pct >= 90 ? '#10B981' : attSummary.pct >= 75 ? '#F59E0B' : '#EF4444' }}>{attSummary.pct}% this month</p>
        </Link>

        <Link to="/leave?apply=true" className="glass-card p-5 group hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.1)' }}><CalendarDays size={18} style={{ color: '#10B981' }} /></div>
            <ArrowUpRight size={14} className="text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{totalAvailableLeave}</p>
          <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>Leave Available</p>
          {leaveBalances.length > 0 ? <p className="text-[10px] font-medium mt-3" style={{ color: 'var(--text-secondary)' }}>{leaveBalances.length} type{leaveBalances.length > 1 ? 's' : ''} assigned</p> : <p className="text-[10px] mt-3 text-slate-400">No policy assigned</p>}
          <p className="text-[10px] font-semibold mt-1 text-emerald-600 dark:text-emerald-400">Apply Leave →</p>
        </Link>

        <Link to="/leave" className="glass-card p-5 group hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.1)' }}><RefreshCw size={18} style={{ color: '#F59E0B' }} /></div>
            <ArrowUpRight size={14} className="text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{totalPending}</p>
          <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>Pending Requests</p>
          <div className="mt-3 flex gap-2 text-[10px] flex-wrap">
            {pendingLeave   > 0 && <span className="px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold">{pendingLeave} Leave</span>}
            {pendingTickets > 0 && <span className="px-1.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold">{pendingTickets} Ticket{pendingTickets > 1 ? 's' : ''}</span>}
            {totalPending === 0 && <span className="text-emerald-600 dark:text-emerald-400 font-semibold">All clear ✓</span>}
          </div>
        </Link>

        <Link to="/payroll" className="glass-card p-5 group hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(139,92,246,0.1)' }}><Wallet size={18} style={{ color: '#8B5CF6' }} /></div>
            <ArrowUpRight size={14} className="text-violet-400 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          {latestPayroll ? (
            <><p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{MONTHS[(latestPayroll.month - 1) % 12]}</p>
            <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>{latestPayroll.year} Payslip</p>
            <div className="mt-3"><StatusBadge status={latestPayroll.status} /></div></>
          ) : (
            <><p className="text-2xl font-bold text-slate-400">—</p>
            <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>Latest Payslip</p>
            <p className="text-[10px] text-slate-400 mt-3">No payslip available</p></>
          )}
        </Link>
      </motion.div>

      {/* QUICK ACTIONS */}
      <motion.div variants={iv}>
        <div className="glass-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider mb-4" style={{ color: 'var(--text-secondary)' }}>Quick Actions</p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[
              { label: 'Apply Leave',  icon: CalendarDays,   to: '/leave?apply=true',           color: '#4F46E5', bg: 'rgba(79,70,229,0.09)'   },
              { label: 'Raise Ticket', icon: HeadphonesIcon, to: '/helpdesk',                   color: '#06B6D4', bg: 'rgba(6,182,212,0.09)'    },
              { label: 'View Payslip', icon: Wallet,         to: '/payroll',                    color: '#8B5CF6', bg: 'rgba(139,92,246,0.09)'   },
              { label: 'Documents',    icon: FileText,       to: '/profile',                    color: '#10B981', bg: 'rgba(16,185,129,0.09)'   },
              { label: 'My Profile',   icon: User,           to: '/profile',                    color: '#F59E0B', bg: 'rgba(245,158,11,0.09)'   },
              { label: 'My Letter',    icon: Award,          to: '/letters/joining-letters/me', color: '#EF4444', bg: 'rgba(239,68,68,0.09)'    },
            ].map((a) => (
              <Link key={a.label} to={a.to} className="flex flex-col items-center gap-2 p-3 rounded-xl hover:scale-[1.04] transition-transform group">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center group-hover:shadow-md transition-shadow" style={{ background: a.bg }}>
                  <a.icon size={18} style={{ color: a.color }} />
                </div>
                <span className="text-[10px] font-semibold leading-tight text-center" style={{ color: 'var(--text-secondary)' }}>{a.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </motion.div>

      {/* ATTENDANCE + UPCOMING */}
      <motion.div variants={iv} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>This Month's Attendance</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
            </div>
            <Link to="/attendance" className="text-xs font-semibold flex items-center gap-1 hover:underline" style={{ color: '#4F46E5' }}>View All <ArrowUpRight size={11} /></Link>
          </div>
          <div className="flex items-center gap-6">
            {/* Circular Progress */}
            <div className="relative w-20 h-20 shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(99,102,241,0.12)" strokeWidth="2.5" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#4F46E5" strokeWidth="2.5"
                  strokeDasharray={`${attSummary.pct} ${100 - attSummary.pct}`} strokeLinecap="round" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{attSummary.pct}%</span>
            </div>
            {/* Stats List */}
            <div className="flex-1 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Working Days</span>
                <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{attSummary.working}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" /> Present
                </span>
                <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{attSummary.present}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" /> Absent
                </span>
                <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{attSummary.absent}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" /> Leave
                </span>
                <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{attSummary.leave}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" /> Holiday
                </span>
                <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{attSummary.holiday}</span>
              </div>
            </div>
          </div>
          {currentMonthAttendance.length === 0 && <div className="mt-4"><SectionEmpty icon={Clock} message="No attendance records this month" /></div>}
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div><h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Upcoming</h2><p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Events, reminders & deadlines</p></div>
            <Calendar size={16} style={{ color: 'var(--text-secondary)' }} />
          </div>
          {upcomingEvents.length === 0 ? <SectionEmpty icon={Calendar} message="No upcoming events" /> : (
            <div className="space-y-3">
              {upcomingEvents.map((ev, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(148,163,184,0.04)', border: '1px solid var(--border-color)' }}>
                  <div className="text-center shrink-0 w-11 h-11 rounded-xl flex flex-col items-center justify-center" style={{ background: `${ev.color}15`, border: `1px solid ${ev.color}25` }}>
                    <p className="text-[11px] font-bold" style={{ color: ev.color }}>{ev.date.toLocaleDateString('en-IN', { day: '2-digit' })}</p>
                    <p className="text-[9px] font-semibold" style={{ color: ev.color }}>{ev.date.toLocaleDateString('en-IN', { month: 'short' })}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{ev.label}</p>
                    <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>{formatRelativeTime(ev.date.toISOString())}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          {joiningLetter && (
            <Link to="/letters/joining-letters/me" className="mt-4 flex items-center justify-between p-3 rounded-xl border hover:shadow-sm transition-all group" style={{ borderColor: 'rgba(79,70,229,0.2)', background: 'rgba(79,70,229,0.04)' }}>
              <div className="flex items-center gap-2"><Award size={14} style={{ color: '#4F46E5' }} /><span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Joining Letter Available</span></div>
              <span className="text-[10px] font-bold text-indigo-500 group-hover:underline">View →</span>
            </Link>
          )}
        </div>
      </motion.div>

      {/* LEAVE + REQUESTS */}
      <motion.div variants={iv} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div><h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Leave Balances</h2><p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>FY {new Date().getFullYear()}</p></div>
            <Link to="/leave?apply=true" className="text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors" style={{ background: 'rgba(79,70,229,0.1)', color: '#4F46E5', border: '1px solid rgba(79,70,229,0.2)' }}><CalendarDays size={12} /> Apply Leave</Link>
          </div>
          {leaveBalances.length === 0 ? <SectionEmpty icon={CalendarDays} message="No leave policy assigned yet" /> : (
            <div className="space-y-4">
              {leaveBalances.map((b: any, idx: number) => {
                const total = Number(b.openingBalance || 0) + Number(b.accrued || 0) + Number(b.carryForward || 0) + Number(b.adjusted || 0);
                const available = Number(b.available || 0);
                const used = total - available;
                const pct = total > 0 ? Math.round((used / total) * 100) : 0;
                const colors = ['#4F46E5','#10B981','#F59E0B','#EF4444','#8B5CF6','#06B6D4'];
                return (
                  <div key={b.id}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{b.leaveType?.name ?? 'Leave'}</span>
                      <span style={{ color: 'var(--text-secondary)' }}><span className="font-bold" style={{ color: 'var(--text-primary)' }}>{available}</span> / {total} days left</span>
                    </div>
                    <div className="h-2 w-full rounded-full" style={{ background: 'rgba(148,163,184,0.15)' }}>
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: colors[idx % colors.length] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div><h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Company Announcements</h2><p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Latest updates from your organization</p></div>
            <Bell size={16} style={{ color: 'var(--text-secondary)' }} />
          </div>
          {(notifications ?? []).filter((n: any) => n.type === 'ANNOUNCEMENT' || n.category === 'ANNOUNCEMENT').length === 0 ? (
            <SectionEmpty icon={Bell} message="No new announcements" />
          ) : (
            <div className="space-y-3">
              {(notifications ?? []).filter((n: any) => n.type === 'ANNOUNCEMENT' || n.category === 'ANNOUNCEMENT').slice(0, 5).map((n: any) => (
                <div key={n.id} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: 'rgba(79,70,229,0.04)', border: '1px solid rgba(79,70,229,0.1)' }}>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ background: 'rgba(79,70,229,0.1)' }}>
                    <Bell size={14} style={{ color: '#4F46E5' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{n.title}</p>
                    {n.message && <p className="text-[10px] mt-0.5 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{n.message}</p>}
                    <p className="text-[10px] mt-1 font-medium" style={{ color: 'var(--text-secondary)' }}>{formatRelativeTime(n.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* RECENT REQUESTS */}
      <motion.div variants={iv}>
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div><h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>My Recent Requests</h2><p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Leave applications &amp; helpdesk tickets</p></div>
            <Link to="/leave" className="text-xs font-semibold flex items-center gap-1 hover:underline" style={{ color: '#4F46E5' }}>View All <ArrowUpRight size={11} /></Link>
          </div>
          {recentRequests.length === 0 ? <SectionEmpty icon={CheckCircle2} message="No requests submitted yet" /> : (
            <div className="space-y-2">
              {recentRequests.map((req: any) => (
                <Link key={req.id} to={req.link} className="flex items-center justify-between p-3 rounded-xl border hover:shadow-sm transition-all group" style={{ borderColor: 'var(--border-color)', background: 'rgba(148,163,184,0.03)' }}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: `${req.color}15` }}><req.icon size={14} style={{ color: req.color }} /></div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{req.sub}</p>
                      <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{req.type} · {formatRelativeTime(req.date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2"><StatusBadge status={req.status} /><ChevronRight size={12} className="text-slate-400 group-hover:translate-x-0.5 transition-transform" /></div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* NOTIFICATIONS + DOCUMENTS */}
      <motion.div variants={iv} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Notifications</h2>
              {unreadNotifs.length > 0 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500 text-white">{unreadNotifs.length}</span>}
            </div>
            <Bell size={14} style={{ color: 'var(--text-secondary)' }} />
          </div>
          {notifications.length === 0 ? <SectionEmpty icon={Bell} message="No notifications" /> : (
            <div className="space-y-2">
              {notifications.slice(0, 5).map((n: any) => (
                <div key={n.id} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: n.isRead ? 'transparent' : 'rgba(79,70,229,0.05)', border: `1px solid ${n.isRead ? 'var(--border-color)' : 'rgba(79,70,229,0.15)'}` }}>
                  <div className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: n.isRead ? 'rgba(148,163,184,0.4)' : '#4F46E5' }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{n.title}</p>
                    <p className="text-[10px] mt-0.5 line-clamp-1" style={{ color: 'var(--text-secondary)' }}>{n.message}</p>
                    <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>{formatRelativeTime(n.createdAt)}</p>
                  </div>
                </div>
              ))}
              {notifications.length > 5 && <p className="text-center text-xs text-indigo-500 font-semibold pt-1">+{notifications.length - 5} more notifications</p>}
            </div>
          )}
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div><h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>My Documents</h2><p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{documents.length} document{documents.length !== 1 ? 's' : ''} on file</p></div>
            <Link to="/profile" className="text-xs font-semibold flex items-center gap-1 hover:underline" style={{ color: '#4F46E5' }}>Manage <ArrowUpRight size={11} /></Link>
          </div>
          {documents.length === 0 ? <SectionEmpty icon={FileText} message="No documents uploaded yet" /> : (
            <div className="space-y-2">
              {documents.slice(0, 6).map((doc: any, i: number) => {
                const isExpired    = doc.expiryDate && new Date(doc.expiryDate) < new Date();
                const expiringSoon = !isExpired && doc.expiryDate && (new Date(doc.expiryDate).getTime() - Date.now()) / (1000*60*60*24) <= 30;
                return (
                  <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl" style={{ background: 'rgba(148,163,184,0.04)', border: '1px solid var(--border-color)' }}>
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: isExpired ? 'rgba(239,68,68,0.1)' : expiringSoon ? 'rgba(245,158,11,0.1)' : 'rgba(79,70,229,0.1)' }}>
                      <FileText size={14} style={{ color: isExpired ? '#EF4444' : expiringSoon ? '#F59E0B' : '#4F46E5' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{doc.documentType}</p>
                      {doc.expiryDate && <p className="text-[10px]" style={{ color: isExpired ? '#EF4444' : expiringSoon ? '#F59E0B' : 'var(--text-secondary)' }}>{isExpired ? '⚠ Expired ' : expiringSoon ? '⏰ Expires ' : 'Expires '}{formatDate(doc.expiryDate)}</p>}
                    </div>
                    {doc.fileUrl && <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold hover:underline shrink-0" style={{ color: '#4F46E5' }}>View</a>}
                    {!doc.expiryDate && <CheckCircle2 size={12} style={{ color: '#10B981' }} className="shrink-0" />}
                  </div>
                );
              })}
              {documents.length > 6 && <Link to="/profile" className="block text-center text-xs text-indigo-500 font-semibold pt-1 hover:underline">View all {documents.length} documents →</Link>}
            </div>
          )}
        </div>
      </motion.div>

    </motion.div>
  );
}
