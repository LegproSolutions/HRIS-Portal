import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, UserCheck, Clock, AlertTriangle, UserPlus,
  ChevronRight, Building2, CalendarDays, Loader2,
  RefreshCw, ArrowRight, CheckCircle2, XCircle,
  FileText, Bell, MapPin, Briefcase, Eye,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { employeeService } from '@/services/employeeService';
import { clientService } from '@/services/clientService';
import type { Employee } from '@/types/employee';
import type { Client } from '@/types/client';
import { formatDate } from '@/lib/utils';

// ── Animation variants ──────────────────────────────────────────────────────
const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06 } } };
const iv = { hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } } };

// ── Helpers ──────────────────────────────────────────────────────────────────
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function getInitials(name: string) {
  return name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() ?? '?';
}

// Status badge config
const STATUS_CFG: Record<string, { label: string; className: string }> = {
  active:       { label: 'Active',       className: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50' },
  approved:     { label: 'Approved',     className: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/50' },
  submitted:    { label: 'Onboarding',   className: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/50' },
  under_review: { label: 'HR Review',    className: 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-400 border-violet-200 dark:border-violet-800/50' },
  draft:        { label: 'Draft',        className: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50' },
  pending:      { label: 'Pending',      className: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50' },
  rejected:     { label: 'Action Reqd', className: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/50' },
  inactive:     { label: 'Inactive',    className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700' },
  terminated:   { label: 'Terminated',  className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? { label: status, className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

// ── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, icon: Icon, color, desc, onClick }: {
  label: string; value: number; icon: React.ElementType; color: string; desc: string; onClick?: () => void;
}) {
  return (
    <motion.div
      variants={iv}
      onClick={onClick}
      className={`group relative p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-3 overflow-hidden ${onClick ? 'cursor-pointer hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700' : ''} transition-all`}
    >
      {/* Subtle color strip at top */}
      <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl" style={{ background: color }} />
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
        <div className="p-2 rounded-xl transition-colors" style={{ background: `${color}14`, color }}>
          <Icon size={16} />
        </div>
      </div>
      <div>
        <div className="text-3xl font-bold text-slate-800 dark:text-slate-100 tabular-nums">{value}</div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{desc}</div>
      </div>
    </motion.div>
  );
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function SupervisorDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const clientId = user?.assignedClientId;
  const clientName = user?.clientContext?.clientName ?? client?.clientName ?? null;

  // ── Data fetch ─────────────────────────────────────────────────────────────
  const loadData = async () => {
    setLoading(true);
    setError(false);
    try {
      const [emps, clientData] = await Promise.all([
        clientId ? employeeService.list({ clientId }) : employeeService.list(),
        clientId ? clientService.get(clientId).catch(() => null) : Promise.resolve(null),
      ]);
      setEmployees(emps);
      setClient(clientData);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [clientId]);

  // ── Derived metrics ────────────────────────────────────────────────────────
  const metrics = useMemo(() => ({
    total:          employees.length,
    active:         employees.filter(e => e.status === 'active' || e.status === 'approved').length,
    pendingOnboarding: employees.filter(e => ['submitted', 'under_review', 'draft', 'pending'].includes(e.status)).length,
    actionRequired: employees.filter(e => e.status === 'rejected').length,
  }), [employees]);

  const recentAdditions = useMemo(() =>
    [...employees]
      .sort((a, b) => new Date(b.joinDate || 0).getTime() - new Date(a.joinDate || 0).getTime())
      .slice(0, 8)
  , [employees]);

  const pendingActions = useMemo(() => {
    const incomplete = employees.filter(e => e.status === 'draft').length;
    const needsCorrection = employees.filter(e => e.status === 'rejected').length;
    const awaitingHR = employees.filter(e => e.status === 'submitted' || e.status === 'under_review').length;
    return { incomplete, needsCorrection, awaitingHR };
  }, [employees]);

  // ── Loading & Error states ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] gap-3 text-slate-500 dark:text-slate-400">
        <Loader2 size={22} className="animate-spin text-emerald-500" />
        <span className="text-sm font-medium">Loading your dashboard…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
        <XCircle size={36} className="text-rose-500" />
        <div>
          <p className="text-base font-semibold text-slate-800 dark:text-slate-200">Unable to load dashboard</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Something went wrong. Please try again.</p>
        </div>
        <button
          onClick={loadData}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors"
        >
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <motion.div variants={cv} initial="hidden" animate="visible" className="flex flex-col gap-6 pb-8">

      {/* ━━━ HERO HEADER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <motion.div variants={iv} className="relative rounded-2xl overflow-hidden border border-emerald-100 dark:border-emerald-900/30 shadow-sm">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-emerald-950/30 dark:via-slate-900 dark:to-teal-950/20" />
        {/* Top accent strip */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />

        <div className="relative z-10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          {/* Left: greeting & info */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Building2 size={13} className="text-emerald-600 dark:text-emerald-400" />
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest">
                {clientName ?? 'Your Plant'} — Supervisor
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
              {getGreeting()}, {user?.name?.split(' ')[0]}! 👋
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
            {/* Context tags */}
            <div className="flex flex-wrap items-center gap-3 mt-3">
              {(client?.industry || user?.title) && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <Briefcase size={11} /> {client?.industry ?? user?.title}
                </span>
              )}
              {client?.address && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900/40 text-[11px] font-semibold text-teal-700 dark:text-teal-400 max-w-xs truncate">
                  <MapPin size={11} /> {client.address.split(',').slice(-3).join(',').trim()}
                </span>
              )}
            </div>
          </div>

          {/* Right: Primary CTA */}
          <div className="flex flex-col sm:flex-row gap-2 md:flex-col">
            <button
              onClick={() => navigate('/employees/new')}
              className="flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl shadow-md hover:shadow-lg transition-all"
            >
              <UserPlus size={16} /> Add New Employee
            </button>
            <button
              onClick={() => navigate('/employees')}
              className="flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 rounded-xl transition-all"
            >
              <Users size={14} /> View Employees
            </button>
          </div>
        </div>
      </motion.div>

      {/* ━━━ KPI CARDS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total Employees Added"
          value={metrics.total}
          icon={Users}
          color="#4F46E5"
          desc="All employees you've added"
          onClick={() => navigate('/employees')}
        />
        <KpiCard
          label="Active Employees"
          value={metrics.active}
          icon={UserCheck}
          color="#10B981"
          desc="Approved & working on site"
          onClick={() => navigate('/employees')}
        />
        <KpiCard
          label="Pending Onboarding"
          value={metrics.pendingOnboarding}
          icon={Clock}
          color="#F59E0B"
          desc="Onboarding not yet complete"
          onClick={() => navigate('/employees?status=pending')}
        />
        <KpiCard
          label="Action Required"
          value={metrics.actionRequired}
          icon={AlertTriangle}
          color="#EF4444"
          desc="Records needing correction"
          onClick={() => navigate('/employees?status=rejected')}
        />
      </div>

      {/* ━━━ MAIN CONTENT GRID ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* ── Recent Employee Additions (left 2/3) ── */}
        <motion.div variants={iv} className="xl:col-span-2 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Recent Employee Additions</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Latest employees added by you</p>
            </div>
            <button
              onClick={() => navigate('/employees')}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              View All <ChevronRight size={13} />
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
            {recentAdditions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-center px-6">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <Users size={22} className="text-slate-400 dark:text-slate-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No employees added yet</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Click "Add New Employee" to get started</p>
                </div>
                <button
                  onClick={() => navigate('/employees/new')}
                  className="flex items-center gap-2 mt-2 px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors"
                >
                  <UserPlus size={13} /> Add New Employee
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                      <th className="text-left px-4 py-3 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Employee</th>
                      <th className="text-left px-4 py-3 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Designation</th>
                      <th className="text-left px-4 py-3 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden md:table-cell">Added On</th>
                      <th className="text-left px-4 py-3 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                      <th className="text-right px-4 py-3 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {recentAdditions.map((emp) => (
                      <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors group">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                              {getInitials(emp.fullName)}
                            </div>
                            <div>
                              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{emp.fullName}</div>
                              {emp.employeeId && (
                                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{emp.employeeId}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          <div className="text-xs text-slate-600 dark:text-slate-400">{emp.designation || '—'}</div>
                          {emp.department && <div className="text-[10px] text-slate-400 dark:text-slate-500">{emp.department}</div>}
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <div className="text-xs text-slate-600 dark:text-slate-400">{emp.joinDate ? formatDate(emp.joinDate) : '—'}</div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={emp.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => navigate(`/employees/${emp.id}`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-emerald-300 dark:hover:border-emerald-700 transition-all"
                          >
                            <Eye size={11} /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>

        {/* ── RIGHT COLUMN ── */}
        <div className="flex flex-col gap-5">

          {/* Quick Actions */}
          <motion.div variants={iv}>
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1">Quick Actions</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Navigate to key workflows</p>
            <div className="flex flex-col gap-2">
              {[
                {
                  label: 'Add New Employee',
                  desc: 'Create a new employee record',
                  icon: UserPlus,
                  path: '/employees/new',
                  color: 'text-emerald-700 dark:text-emerald-400',
                  bg: 'bg-emerald-50 dark:bg-emerald-950/20',
                  border: 'border-emerald-100 dark:border-emerald-900/30',
                  primary: true,
                },
                {
                  label: 'All Employees',
                  desc: 'View and manage your employees',
                  icon: Users,
                  path: '/employees',
                  color: 'text-indigo-700 dark:text-indigo-400',
                  bg: 'bg-indigo-50 dark:bg-indigo-950/20',
                  border: 'border-indigo-100 dark:border-indigo-900/30',
                },
                {
                  label: 'Pending Onboarding',
                  desc: 'Employees awaiting completion',
                  icon: Clock,
                  path: '/employees',
                  color: 'text-amber-700 dark:text-amber-400',
                  bg: 'bg-amber-50 dark:bg-amber-950/20',
                  border: 'border-amber-100 dark:border-amber-900/30',
                },
                {
                  label: 'Attendance',
                  desc: 'Track daily attendance',
                  icon: CalendarDays,
                  path: '/attendance',
                  color: 'text-teal-700 dark:text-teal-400',
                  bg: 'bg-teal-50 dark:bg-teal-950/20',
                  border: 'border-teal-100 dark:border-teal-900/30',
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    onClick={() => navigate(action.path)}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border shadow-sm hover:shadow-md transition-all group text-left ${action.bg} ${action.border}`}
                  >
                    <div className={`p-2 rounded-lg ${action.bg} ${action.color}`}>
                      <Icon size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-xs font-bold ${action.color}`}>{action.label}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{action.desc}</div>
                    </div>
                    <ChevronRight size={14} className="text-slate-300 dark:text-slate-600 group-hover:text-slate-500 transition-colors shrink-0" />
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Pending Actions */}
          <motion.div variants={iv}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Pending Actions</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Items that need your attention</p>
              </div>
              {(pendingActions.incomplete + pendingActions.needsCorrection + pendingActions.awaitingHR) > 0 && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                  <Bell size={10} />
                  {pendingActions.incomplete + pendingActions.needsCorrection + pendingActions.awaitingHR}
                </span>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
              {pendingActions.incomplete === 0 && pendingActions.needsCorrection === 0 && pendingActions.awaitingHR === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 gap-2 text-center">
                  <CheckCircle2 size={24} className="text-emerald-500" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">All caught up!</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">No pending actions right now</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pendingActions.needsCorrection > 0 && (
                    <button
                      onClick={() => navigate('/employees')}
                      className="w-full flex items-start gap-3 p-4 hover:bg-rose-50 dark:hover:bg-rose-950/10 transition-colors text-left group"
                    >
                      <XCircle size={16} className="text-rose-500 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {pendingActions.needsCorrection} record{pendingActions.needsCorrection > 1 ? 's' : ''} need{pendingActions.needsCorrection === 1 ? 's' : ''} correction
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">HR has returned these for updates</p>
                      </div>
                      <ArrowRight size={13} className="text-slate-300 group-hover:text-rose-500 transition-colors shrink-0 mt-0.5" />
                    </button>
                  )}
                  {pendingActions.incomplete > 0 && (
                    <button
                      onClick={() => navigate('/employees')}
                      className="w-full flex items-start gap-3 p-4 hover:bg-amber-50 dark:hover:bg-amber-950/10 transition-colors text-left group"
                    >
                      <AlertTriangle size={16} className="text-amber-500 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {pendingActions.incomplete} incomplete profile{pendingActions.incomplete > 1 ? 's' : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Employee information not yet submitted</p>
                      </div>
                      <ArrowRight size={13} className="text-slate-300 group-hover:text-amber-500 transition-colors shrink-0 mt-0.5" />
                    </button>
                  )}
                  {pendingActions.awaitingHR > 0 && (
                    <div className="flex items-start gap-3 p-4">
                      <FileText size={16} className="text-indigo-500 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {pendingActions.awaitingHR} awaiting HR verification
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Submitted and under review — no action needed</p>
                      </div>
                      <CheckCircle2 size={13} className="text-indigo-400 shrink-0 mt-0.5" />
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>

        </div>
      </div>
    </motion.div>
  );
}
