import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, UserCheck, Clock, AlertTriangle, UserPlus,
  ChevronRight, Building2, CalendarDays, RefreshCw,
  CheckCircle2, UserX, Loader2, TrendingUp, ClipboardList,
  CalendarCheck, MapPin, Briefcase,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { hrDashboardService } from '@/services/hrDashboardService';
import { clientService } from '@/services/clientService';
import type { Client } from '@/types/client';
import { formatDate } from '@/lib/utils';

const iv = { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } } };

function StatCard({ label, value, icon: Icon, color, desc, onClick }: any) {
  return (
    <motion.div
      variants={iv}
      onClick={onClick}
      className={`p-5 rounded-2xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-3 ${onClick ? 'cursor-pointer hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all' : ''}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{label}</span>
        <div className="p-2 rounded-xl" style={{ background: `${color}18`, color }}>
          <Icon size={16} />
        </div>
      </div>
      <div>
        <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value ?? '—'}</div>
        {desc && <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{desc}</div>}
      </div>
    </motion.div>
  );
}

function SectionHeader({ title, linkLabel, onClick }: { title: string; linkLabel?: string; onClick?: () => void }) {
  return (
    <div className="flex items-center justify-between px-0.5 mb-2">
      <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{title}</h3>
      {linkLabel && onClick && (
        <button onClick={onClick} className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
          {linkLabel} <ChevronRight size={12} />
        </button>
      )}
    </div>
  );
}

export default function PlantManagerDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [data, setData] = useState<any>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const clientId = user?.assignedClientId;

  const loadData = async () => {
    setLoading(true);
    setError(false);
    try {
      const [dashData, clientData] = await Promise.all([
        hrDashboardService.getDashboardData({
          type: 'EXTERNAL',
          clientId: clientId || undefined,
          date: new Date().toISOString().split('T')[0],
        }),
        clientId ? clientService.get(clientId) : Promise.resolve(null),
      ]);
      setData(dashData);
      setClient(clientData);
    } catch (err) {
      console.error('Could not load Plant Manager dashboard', err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [clientId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-24 text-slate-400 gap-3">
        <Loader2 size={22} className="animate-spin text-indigo-500" />
        <span className="text-sm">Loading Plant Dashboard…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center gap-4">
        <AlertTriangle size={32} className="text-rose-500" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Failed to load dashboard data</p>
        <button onClick={loadData} className="flex items-center gap-2 px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl">
          <RefreshCw size={13} /> Retry
        </button>
      </div>
    );
  }

  const workforce   = data?.workforce   ?? {};
  const attendance  = data?.attendance  ?? {};
  const leave       = data?.leave       ?? {};
  const onboarding  = data?.onboarding  ?? {};
  const recentJoiners   = data?.recentJoiners   ?? [];
  const upcomingHolidays = data?.upcomingHolidays ?? [];

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const kpiCards = [
    { label: 'Total Workers',      value: workforce.total,   icon: Users,        color: '#4F46E5', desc: 'All associates at plant',       path: '/employees' },
    { label: 'Active on Site',     value: workforce.active,  icon: UserCheck,    color: '#10B981', desc: 'Approved & deployed',           path: '/employees' },
    { label: 'Pending Onboarding', value: onboarding.inProgress, icon: Clock,   color: '#F59E0B', desc: 'Awaiting clearance',            path: '/onboarding/approvals' },
    { label: 'Correction Required',value: workforce.exited,  icon: AlertTriangle,color: '#EF4444', desc: 'Returned/exited',              path: '/employees' },
  ];

  const attTotal  = (attendance.present ?? 0) + (attendance.absent ?? 0) + (attendance.onLeave ?? 0) + (attendance.notMarked ?? 0);
  const attPct    = attTotal > 0 ? Math.round(((attendance.present ?? 0) / attTotal) * 100) : 0;

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.07 } } }}
      className="flex flex-col gap-6"
    >
      {/* ─── Header Banner ─── */}
      <motion.div variants={iv}
        className="relative p-6 rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-50 to-cyan-50 dark:from-indigo-950/30 dark:to-cyan-950/30 border border-indigo-100 dark:border-indigo-900/30 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-cyan-500" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1">
            <Building2 size={14} className="text-indigo-600 dark:text-indigo-400" />
            <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-widest">
              {client?.clientName ?? 'Plant Site'}
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
            {greeting()}, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Manage plant staffing, track onboarding clearances, and monitor attendance.
          </p>
          {client?.industry && (
            <div className="flex items-center gap-3 mt-2.5">
              <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                <Briefcase size={11} /> {client.industry}
              </span>
              {client?.address && (
                <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <MapPin size={11} /> {client.address}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="relative z-10 flex gap-2 flex-wrap">
          <button
            onClick={() => navigate('/attendance')}
            className="flex items-center gap-2 px-4 py-2.5 text-xs border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 rounded-xl font-bold shadow-sm transition-all"
          >
            <CalendarDays size={13} /> Attendance
          </button>
          <button
            onClick={() => navigate('/employees/new')}
            className="flex items-center gap-2 px-4 py-2.5 text-xs bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 text-white rounded-xl font-bold shadow-md transition-all"
          >
            <UserPlus size={13} /> Add Associate
          </button>
        </div>
      </motion.div>

      {/* ─── KPI Cards ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <StatCard key={card.label} {...card} onClick={() => navigate(card.path)} />
        ))}
      </div>

      {/* ─── Main Grid ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT: Attendance Summary + Onboarding */}
        <div className="lg:col-span-2 flex flex-col gap-6">

          {/* Today's Attendance */}
          <motion.div variants={iv}>
            <SectionHeader title="Today's Attendance" linkLabel="View Details" onClick={() => navigate('/attendance')} />
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-3xl font-bold text-slate-800 dark:text-slate-100">{attPct}%</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Attendance rate today</div>
                </div>
                <div className="w-16 h-16 rounded-full flex items-center justify-center border-4 border-indigo-100 dark:border-indigo-900/30 bg-indigo-50 dark:bg-indigo-950/20">
                  <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{attPct}%</span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Present',    value: attendance.present   ?? 0, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/20', border: 'border-emerald-100 dark:border-emerald-900/30' },
                  { label: 'Absent',     value: attendance.absent    ?? 0, color: 'text-rose-600 dark:text-rose-400',     bg: 'bg-rose-50 dark:bg-rose-950/20',         border: 'border-rose-100 dark:border-rose-900/30' },
                  { label: 'On Leave',   value: attendance.onLeave   ?? 0, color: 'text-amber-600 dark:text-amber-400',   bg: 'bg-amber-50 dark:bg-amber-950/20',       border: 'border-amber-100 dark:border-amber-900/30' },
                  { label: 'Not Marked', value: attendance.notMarked ?? 0, color: 'text-slate-600 dark:text-slate-400',   bg: 'bg-slate-50 dark:bg-slate-800',          border: 'border-slate-200 dark:border-slate-700' },
                ].map((item) => (
                  <div key={item.label} className={`flex flex-col items-center p-3 rounded-xl border ${item.bg} ${item.border}`}>
                    <span className={`text-lg font-bold ${item.color}`}>{item.value}</span>
                    <span className={`text-[10px] font-semibold mt-0.5 ${item.color} opacity-80`}>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Recent Joiners */}
          <motion.div variants={iv}>
            <SectionHeader title="Recent Joiners" linkLabel="All Workers" onClick={() => navigate('/employees')} />
            <div className="flex flex-col gap-2">
              {recentJoiners.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500 dark:text-slate-400 italic bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
                  No recent joiners found.
                </div>
              ) : (
                recentJoiners.map((emp: any) => (
                  <motion.div
                    key={emp.id}
                    variants={iv}
                    onClick={() => navigate(`/employees/${emp.id}`)}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700 shadow-sm transition-all cursor-pointer flex items-center gap-3 group"
                  >
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                      {emp.displayName?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() ?? '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{emp.displayName}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {emp.designation?.name ?? ''}{emp.department?.name ? ` • ${emp.department.name}` : ''}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-slate-400 dark:text-slate-500">Joined</div>
                      <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        {emp.joinDate ? formatDate(emp.joinDate) : '—'}
                      </div>
                    </div>
                    <ChevronRight size={14} className="text-slate-300 group-hover:text-indigo-500 transition-colors shrink-0" />
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        </div>

        {/* RIGHT: Leave + Onboarding + Holidays */}
        <div className="flex flex-col gap-5">

          {/* Leave Overview */}
          <motion.div variants={iv}>
            <SectionHeader title="Leave Overview" linkLabel="Manage" onClick={() => navigate('/leave')} />
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col gap-3">
              {[
                { label: 'Pending Approvals', value: leave.pending ?? 0,            color: '#F59E0B', icon: Clock },
                { label: 'Approved Today',    value: leave.approvedToday ?? 0,      color: '#10B981', icon: CheckCircle2 },
                { label: 'Currently on Leave',value: leave.currentlyOnLeave ?? 0,   color: '#6366F1', icon: CalendarCheck },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <div className="flex items-center gap-2.5">
                    <item.icon size={14} style={{ color: item.color }} />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{item.label}</span>
                  </div>
                  <span className="text-sm font-bold" style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Onboarding Status */}
          <motion.div variants={iv}>
            <SectionHeader title="Onboarding Status" linkLabel="Approvals" onClick={() => navigate('/onboarding/approvals')} />
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col gap-3">
              {[
                { label: 'Total Candidates',   value: onboarding.total ?? 0,        color: '#4F46E5', icon: Users },
                { label: 'In Progress',         value: onboarding.inProgress ?? 0,  color: '#F59E0B', icon: ClipboardList },
                { label: 'Completed/Joined',    value: onboarding.completed ?? 0,   color: '#10B981', icon: UserCheck },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <div className="flex items-center gap-2.5">
                    <item.icon size={14} style={{ color: item.color }} />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{item.label}</span>
                  </div>
                  <span className="text-sm font-bold" style={{ color: item.color }}>{item.value}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Upcoming Holidays */}
          {upcomingHolidays.length > 0 && (
            <motion.div variants={iv}>
              <SectionHeader title="Upcoming Holidays" />
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col gap-2">
                {upcomingHolidays.slice(0, 4).map((h: any) => (
                  <div key={h.id} className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{h.name}</span>
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 shrink-0 ml-2">{formatDate(h.date)}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Quick Links */}
          <motion.div variants={iv}>
            <SectionHeader title="Quick Links" />
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Attendance',   icon: CalendarDays,  path: '/attendance',          color: 'text-indigo-600 dark:text-indigo-400',  bg: 'bg-indigo-50 dark:bg-indigo-950/20 border-indigo-100 dark:border-indigo-900/30' },
                { label: 'Leave',        icon: CalendarCheck, path: '/leave',               color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30' },
                { label: 'Employees',    icon: Users,         path: '/employees',           color: 'text-violet-600 dark:text-violet-400',   bg: 'bg-violet-50 dark:bg-violet-950/20 border-violet-100 dark:border-violet-900/30' },
                { label: 'Approvals',    icon: TrendingUp,    path: '/onboarding/approvals',color: 'text-cyan-600 dark:text-cyan-400',       bg: 'bg-cyan-50 dark:bg-cyan-950/20 border-cyan-100 dark:border-cyan-900/30' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    onClick={() => navigate(item.path)}
                    className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border shadow-sm hover:shadow-md transition-all ${item.bg}`}
                  >
                    <Icon size={18} className={item.color} />
                    <span className={`text-[10px] font-bold ${item.color}`}>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
