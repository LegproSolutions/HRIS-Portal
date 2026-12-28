import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, UserPlus, TrendingDown, Clock, AlertTriangle,
  Loader2, ClipboardList, UserCheck, UserX, Gift, CalendarDays, ChevronDown,
  CheckCircle2, TrendingUp, ArrowUpRight, Briefcase, Zap, Building2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate } from '@/lib/utils';
import { hrDashboardService, HRDashboardFilters } from '@/services/hrDashboardService';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
};
const cardVariants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.35 } },
};

export default function HRDashboardPage() {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [isBirthdaysExpanded, setIsBirthdaysExpanded] = useState(false);
  const [isJoinersExpanded, setIsJoinersExpanded] = useState(false);
  const [isHolidaysExpanded, setIsHolidaysExpanded] = useState(false);

  const [filters, setFilters] = useState<HRDashboardFilters>({
    type: 'ALL',
    clientId: 'all',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchDashboardData();
  }, [filters.date]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await hrDashboardService.getDashboardData(filters);
      setData(res);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof HRDashboardFilters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  if (error) {
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[400px]">
        <AlertTriangle className="hr-text-rose mb-4" size={48} />
        <h2 className="text-xl font-bold mb-2 hr-card-title">Error Loading Dashboard</h2>
        <p className="hr-card-muted mb-6">{error}</p>
        <button onClick={fetchDashboardData} className="px-6 py-2 bg-indigo-600 rounded-xl text-white font-semibold shadow hover:bg-indigo-700">
          Retry
        </button>
      </div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-5 max-w-7xl mx-auto pb-12">

      {/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ CLEAN HEADER ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */}
      <motion.div variants={itemVariants} className="mb-2">
        <h1 className="text-2xl font-bold hr-card-title">HR Dashboard</h1>
        <p className="text-sm hr-card-muted mt-1">
          Welcome back, {user?.name || (user as any)?.displayName || 'Admin'}! Here's what's happening today, {formatDate(new Date().toISOString())}.
        </p>
      </motion.div>

      {loading && !data ? (
        <div className="flex justify-center items-center h-64">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="animate-spin hr-text-indigo" size={36} />
            <p className="hr-card-muted text-sm font-medium">Loading dashboard...</p>
          </div>
        </div>
      ) : (
        <>
          {/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ KPI STAT CARDS ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */}
          <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Employees', value: data.workforce.total,             icon: Users,         color: 'indigo', to: '/employees' },
              { label: 'Active',          value: data.workforce.active,            icon: UserCheck,     color: 'emerald', to: '/employees?status=ACTIVE' },
              { label: 'New Hires',       value: data.workforce.newHires,          icon: UserPlus,      color: 'amber', to: '/employees?sort=recent' },
              { label: 'Pending Onboard', value: data.workforce.pendingOnboarding, icon: ClipboardList, color: 'indigo', to: '/onboarding' },
              { label: 'Inactive',        value: data.workforce.inactive,          icon: UserX,         color: 'slate', to: '/employees?status=INACTIVE' },
              { label: 'Exited',          value: data.workforce.exited,            icon: TrendingDown,  color: 'rose', to: '/employees?status=EXITED' },
              { label: 'On Notice',       value: data.workforce.onNotice,          icon: AlertTriangle, color: 'pink', to: '/employees?status=ON_NOTICE' },
              { label: 'On Leave',        value: data.workforce.onLeave,           icon: Clock,         color: 'violet', to: '/leave' },
            ].map((stat, i) => (
              <motion.div
                key={i}
                variants={cardVariants}
                className="h-full"
              >
                <Link
                  to={stat.to}
                  className="hr-card hr-card-interactive p-3.5 flex items-center gap-3.5 h-full group"
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110" style={{ backgroundColor: `var(--hr-bg-${stat.color}-subtle)` }}>
                    <stat.icon size={18} className={`hr-text-${stat.color}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] hr-card-muted uppercase tracking-wider font-semibold truncate mb-0.5">{stat.label}</div>
                    <motion.div
                      key={stat.value}
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="text-2xl font-extrabold hr-card-title leading-none"
                    >
                      {stat.value}
                    </motion.div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
          {/* ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ ATTENDANCE + LEAVE ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ */}
          <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Today's Attendance */}
            <div className="hr-card overflow-hidden">
              <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b hr-border-subtle">
                <h2 className="text-sm font-bold hr-card-title flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg hr-bg-emerald-subtle flex items-center justify-center">
                    <Users size={14} className="hr-text-emerald" />
                  </span>
                  Today's Attendance
                </h2>
                <div className="flex items-center gap-2">
                  {(() => {
                    const total = data.attendance.present + data.attendance.absent + data.attendance.late + data.attendance.onLeave;
                    const rate = total > 0 ? Math.round((data.attendance.present / total) * 100) : 0;
                    const color = rate >= 80 ? 'hr-bg-emerald-subtle hr-text-emerald' : rate >= 50 ? 'hr-bg-amber-subtle hr-text-amber' : 'hr-bg-rose-subtle hr-text-rose';
                    return <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${color}`}>{rate}% Present</span>;
                  })()}
                  <span className="text-[10px] font-bold hr-card-muted uppercase tracking-wider hidden sm:block">{formatDate(new Date().toISOString())}</span>
                </div>
              </div>
              <div className="p-4 grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Present',    val: data.attendance.present,   color: 'hr-text-emerald', bg: 'hr-bg-emerald-subtle',  border: 'hr-border-subtle', dot: 'bg-emerald-500', to: '/attendance?status=present' },
                  { label: 'Absent',     val: data.attendance.absent,    color: 'hr-text-rose',    bg: 'hr-bg-rose-subtle',     border: 'hr-border-subtle',    dot: 'bg-rose-500', to: '/attendance?status=absent'    },
                  { label: 'On Leave',   val: data.attendance.onLeave,   color: 'hr-text-indigo',  bg: 'hr-bg-indigo-subtle',   border: 'hr-border-subtle',  dot: 'bg-indigo-500', to: '/leave'  },
                  { label: 'Late',       val: data.attendance.late,      color: 'hr-text-amber',   bg: 'hr-bg-amber-subtle',    border: 'hr-border-subtle',   dot: 'bg-amber-500', to: '/attendance?status=late'   },
                  { label: 'Not Marked', val: data.attendance.notMarked, color: 'hr-card-muted',   bg: 'hr-bg-slate-subtle',    border: 'hr-border-subtle',   dot: 'bg-slate-400', to: '/attendance?status=not_marked'   },
                ].map((item, i) => (
                  <Link to={item.to} key={i} className={`${item.bg} border ${item.border} rounded-xl p-3 flex items-center justify-between hover:scale-[1.02] transition-transform shadow-sm hover:shadow-md cursor-pointer group`}>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${item.dot} group-hover:scale-125 transition-transform`} />
                      <span className="text-xs font-semibold hr-card-muted">{item.label}</span>
                    </div>
                    <span className={`text-xl font-extrabold ${item.color}`}>{item.val}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Leave Overview */}
            <div className="hr-card overflow-hidden">
              <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b hr-border-subtle">
                <h2 className="text-sm font-bold hr-card-title flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg hr-bg-amber-subtle flex items-center justify-center">
                    <Clock size={14} className="hr-text-amber" />
                  </span>
                  Leave Overview
                </h2>
                <Link to="/leave" className="text-[10px] font-bold hr-text-indigo hover:hr-text-indigo hr-bg-indigo-subtle px-2.5 py-1 rounded-lg transition-colors">Manage &rarr;</Link>
              </div>
              <div className="p-4 grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Pending Requests',  val: data.leave.pending,          color: 'hr-text-amber',   bg: 'hr-bg-amber-subtle',   border: 'hr-border-subtle', to: '/leave?status=pending'   },
                  { label: 'Approved Today',     val: data.leave.approvedToday,    color: 'hr-text-emerald', bg: 'hr-bg-emerald-subtle', border: 'hr-border-subtle', to: '/leave?status=approved' },
                  { label: 'Rejected Today',     val: data.leave.rejectedToday,    color: 'hr-text-rose',    bg: 'hr-bg-rose-subtle',    border: 'hr-border-subtle', to: '/leave?status=rejected'    },
                  { label: 'Currently On Leave', val: data.leave.currentlyOnLeave, color: 'hr-text-indigo',  bg: 'hr-bg-indigo-subtle',  border: 'hr-border-subtle', to: '/leave?status=approved'  },
                ].map((item, i) => (
                  <Link to={item.to} key={i} className={`${item.bg} border ${item.border} rounded-xl p-3.5 flex flex-col gap-1 hover:scale-[1.02] transition-transform shadow-sm hover:shadow-md cursor-pointer block`}>
                    <span className={`text-2xl font-extrabold ${item.color}`}>{item.val}</span>
                    <span className="text-[11px] font-semibold hr-card-muted leading-tight">{item.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Ã¢â€â‚¬Ã¢â€â‚¬ ACTION REQUIRED Ã¢â€â‚¬Ã¢â€â‚¬ */}
          <motion.div variants={itemVariants}>
            <div className="flex items-center gap-2 mb-3">
              <motion.div
                animate={{ rotate: [0, -12, 12, -12, 0] }}
                transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 3 }}
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: 'var(--hr-bg-rose-subtle)' }}
              >
                <AlertTriangle size={14} className="hr-text-rose" />
              </motion.div>
              <h2 className="text-sm font-bold hr-card-title">Action Required</h2>
              <motion.span
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="ml-auto text-[10px] font-bold hr-text-rose hr-bg-rose-subtle px-2.5 py-0.5 rounded-full border hr-border-subtle"
              >
                {(data.actionRequired.pendingDocs || 0) + (data.actionRequired.profileChanges || 0) + (data.actionRequired.leaveApprovals || 0)} pending
              </motion.span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[
                { to: '/onboarding/approvals', color: 'rose',   icon: ClipboardList, value: data.actionRequired.pendingDocs,    label: 'Doc Verifications' },
                { to: '/profile-requests',     color: 'amber',  icon: UserCheck,     value: data.actionRequired.profileChanges, label: 'Profile Requests'  },
                { to: '/leave',                color: 'indigo', icon: Clock,         value: data.actionRequired.leaveApprovals, label: 'Leave Approvals'   },
              ].map((card, i) => (
                <motion.div
                  key={i}
                  whileHover={{ scale: 1.04, y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  className="relative"
                >
                  <Link
                    to={card.to}
                    className="hr-card hr-card-interactive p-4 flex items-center gap-3 group block h-full"
                  >
                    <motion.div
                      animate={{ rotate: card.value > 0 ? [0, -8, 8, 0] : 0 }}
                      transition={{ duration: 0.6, repeat: card.value > 0 ? Infinity : 0, repeatDelay: 2.5 }}
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `var(--hr-bg-${card.color}-subtle)` }}
                    >
                      <card.icon size={18} className={`hr-text-${card.color}`} />
                    </motion.div>
                    <div className="min-w-0 flex-1">
                      <motion.div
                        key={card.value}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ type: 'spring', stiffness: 300 }}
                        className="text-2xl font-extrabold hr-card-title leading-none"
                      >
                        {card.value}
                      </motion.div>
                      <div className="text-[10px] font-semibold hr-card-muted uppercase tracking-wider mt-0.5 leading-tight">{card.label}</div>
                    </div>
                    <ArrowUpRight size={14} className="text-slate-300 group-hover:hr-text-indigo transition-colors shrink-0" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ DEPARTMENT HEADCOUNT ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ÃƒÂ¢Ã¢â‚¬ÂÃ¢â€šÂ¬ */}
          <motion.div variants={itemVariants} className="hr-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold hr-card-title flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg hr-bg-indigo-subtle flex items-center justify-center">
                  <Building2 size={14} className="hr-text-indigo" />
                </span>
                Department Headcount
              </h2>
              <span className="text-[10px] font-bold hr-card-muted uppercase tracking-wider">
                {data.workforce.total} Total
              </span>
            </div>
            {data.departmentDistribution?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.departmentDistribution.slice(0, 6).map((dept: any, i: number) => {
                  const pct = data.workforce.total > 0 ? Math.round((dept.count / data.workforce.total) * 100) : 0;
                  const colors = [
                    { bar: 'bg-indigo-500', text: 'hr-text-indigo', bg: 'hr-bg-indigo-subtle', border: 'hr-border-subtle' },
                    { bar: 'bg-emerald-500', text: 'hr-text-emerald', bg: 'hr-bg-emerald-subtle', border: 'hr-border-subtle' },
                    { bar: 'bg-amber-500', text: 'hr-text-amber', bg: 'hr-bg-amber-subtle', border: 'hr-border-subtle' },
                    { bar: 'bg-violet-500', text: 'hr-text-violet', bg: 'hr-bg-violet-subtle', border: 'hr-border-subtle' },
                    { bar: 'bg-rose-500', text: 'hr-text-rose', bg: 'hr-bg-rose-subtle', border: 'hr-border-subtle' },
                    { bar: 'bg-cyan-500', text: 'hr-text-cyan', bg: 'hr-bg-cyan-subtle', border: 'hr-border-subtle' },
                  ];
                  const c = colors[i % colors.length];
                  return (
                    <div key={i} className={`${c.bg} border ${c.border} rounded-xl p-3.5`}>
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-bold hr-card-title leading-tight truncate pr-1">{dept.departmentName}</span>
                        <span className={`text-lg font-extrabold ${c.text} shrink-0`}>{dept.count}</span>
                      </div>
                      <div className="w-full h-1.5 hr-card-row-hover rounded-full overflow-hidden">
                        <motion.div
                          className={`h-full ${c.bar} rounded-full`}
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.8, delay: i * 0.08, ease: 'easeOut' }}
                        />
                      </div>
                      <div className="text-[10px] font-semibold hr-card-muted mt-1">{pct}% of workforce</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 hr-card-muted">
                <Building2 size={28} className="mb-2 hr-card-muted" />
                <span className="text-sm font-medium">No department data</span>
              </div>
            )}
          </motion.div>

          {/* ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ ONBOARDING + RECENT REQUESTS ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ */}
          <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Onboarding Pipeline */}
            <div className="hr-card p-5">
              <h2 className="text-sm font-bold hr-card-title mb-4 flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg hr-bg-violet-subtle flex items-center justify-center">
                  <Briefcase size={14} className="text-violet-500" />
                </span>
                Onboarding Pipeline
              </h2>
              <div className="space-y-3.5">
                {[
                  { label: 'Total Candidates', val: data.onboarding.total,         pct: 100,                                                                           color: 'bg-slate-700',   textColor: 'hr-card-title'   },
                  { label: 'In Progress',       val: data.onboarding.inProgress,   pct: (data.onboarding.inProgress   / (data.onboarding.total || 1)) * 100,          color: 'bg-amber-500',   textColor: 'hr-text-amber'   },
                  { label: 'Offer Accepted',    val: data.onboarding.offerAccepted, pct: (data.onboarding.offerAccepted / (data.onboarding.total || 1)) * 100,         color: 'bg-indigo-500',  textColor: 'hr-text-indigo'  },
                  { label: 'Completed',         val: data.onboarding.completed,    pct: (data.onboarding.completed    / (data.onboarding.total || 1)) * 100,          color: 'bg-emerald-500', textColor: 'hr-text-emerald' },
                ].map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs font-semibold hr-card-muted">{item.label}</span>
                      <span className={`text-sm font-extrabold ${item.textColor}`}>{item.val}</span>
                    </div>
                    <div className="w-full h-1.5 hr-card-row-hover rounded-full overflow-hidden">
                      <motion.div
                        className={`h-full ${item.color} rounded-full`}
                        initial={{ width: 0 }}
                        animate={{ width: `${item.pct}%` }}
                        transition={{ duration: 0.9, delay: i * 0.1, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Employee Requests */}
            <div className="hr-card p-5">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-sm font-bold hr-card-title flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg hr-bg-indigo-subtle flex items-center justify-center">
                    <UserCheck size={14} className="hr-text-indigo" />
                  </span>
                  Employee Requests
                </h2>
                <Link to="/profile-requests" className="text-[10px] font-bold hr-text-indigo hover:hr-text-indigo hr-bg-indigo-subtle px-2.5 py-1 rounded-lg transition-colors">View All &rarr;</Link>
              </div>
              {data.recentRequests?.length > 0 ? (
                <div className="space-y-1.5">
                  {data.recentRequests.map((req: any) => (
                    <motion.div key={req.id} whileHover={{ x: 3 }} whileTap={{ scale: 0.99 }}>
                      <Link
                        to="/profile-requests"
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:hr-bg-indigo-subtle border border-transparent hover:hr-border-subtle transition-all group"
                      >
                        <div className="w-8 h-8 rounded-full bg-indigo-100 hr-text-indigo font-bold text-xs flex items-center justify-center shrink-0">
                          {req.employeeName?.charAt(0) || '?'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold hr-card-title truncate group-hover:hr-text-indigo transition-colors">{req.employeeName}</div>
                          <div className="text-[11px] hr-card-muted truncate">{req.type?.replace(/_/g, ' ')}</div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${req.status === 'PENDING' ? 'hr-bg-amber-subtle hr-text-amber' : 'hr-bg-emerald-subtle hr-text-emerald'}`}>
                            {req.status}
                          </span>
                          <span className="text-[10px] hr-card-muted">
                            {req.date ? new Date(req.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '-'}
                          </span>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 hr-card-muted">
                  <CheckCircle2 size={28} className="mb-2 hr-card-muted" />
                  <span className="text-sm font-medium">No pending requests</span>
                </div>
              )}
            </div>
          </motion.div>

          {/* ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ RECENT JOINERS / BIRTHDAYS / HOLIDAYS ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ */}
          <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-4">

            {/* Recent Joiners */}
            <div className="hr-card p-5 flex flex-col h-fit hover:shadow-md transition-shadow group/card">
              <div className="flex items-center justify-between cursor-pointer select-none mb-4" onClick={() => setIsJoinersExpanded(!isJoinersExpanded)}>
                <h2 className="text-sm font-bold hr-card-title flex items-center gap-2 group-hover/card:hr-text-emerald transition-colors">
                  <span className="w-8 h-8 rounded-xl hr-bg-emerald-subtle flex items-center justify-center hr-text-emerald group-hover/card:scale-110 transition-transform">
                    <UserPlus size={15} />
                  </span>
                  Recent Joiners
                </h2>
                {data.recentJoiners?.length > 1 && (
                  <button className="hr-card-muted bg-transparent hr-card-row-hover px-3 py-1.5 rounded-xl flex items-center gap-1 border hr-border-subtle text-[11px] font-bold shadow-sm">
                    {isJoinersExpanded ? 'Less' : 'More'}
                    <motion.div animate={{ rotate: isJoinersExpanded ? 180 : 0 }}><ChevronDown size={13} /></motion.div>
                  </button>
                )}
              </div>
              <div className="flex-1">
                {data.recentJoiners?.length > 0 ? (
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 p-2.5 rounded-xl hr-card-row-hover transition-colors">
                      <div className="w-9 h-9 rounded-full hr-bg-emerald-subtle border hr-border-subtle flex items-center justify-center hr-text-emerald font-bold text-sm shrink-0">
                        {data.recentJoiners[0].profilePicture ? <img src={data.recentJoiners[0].profilePicture} alt="" className="w-full h-full rounded-full object-cover" /> : data.recentJoiners[0].displayName.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold hr-card-title truncate">{data.recentJoiners[0].displayName}</div>
                        <div className="text-[11px] hr-card-muted truncate">{data.recentJoiners[0].designation?.name || 'Employee'} &middot; {data.recentJoiners[0].employeeCode}</div>
                      </div>
                      <div className="text-[10px] font-bold hr-text-emerald hr-bg-emerald-subtle px-2 py-1 rounded-md whitespace-nowrap shrink-0 border hr-border-subtle">
                        {new Date(data.recentJoiners[0].joinDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                      </div>
                    </div>
                    <AnimatePresence>
                      {isJoinersExpanded && data.recentJoiners.slice(1).map((emp: any, i: number) => (
                        <motion.div key={emp.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2, delay: i * 0.04 }} className="overflow-hidden">
                          <div className="flex items-center gap-3 p-2.5 rounded-xl hr-card-row-hover transition-colors mt-1">
                            <div className="w-9 h-9 rounded-full hr-bg-emerald-subtle border hr-border-subtle flex items-center justify-center hr-text-emerald font-bold text-sm shrink-0">
                              {emp.profilePicture ? <img src={emp.profilePicture} alt="" className="w-full h-full rounded-full object-cover" /> : emp.displayName.charAt(0)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-bold hr-card-title truncate">{emp.displayName}</div>
                              <div className="text-[11px] hr-card-muted truncate">{emp.designation?.name || 'Employee'} &middot; {emp.employeeCode}</div>
                            </div>
                            <div className="text-[10px] font-bold hr-text-emerald hr-bg-emerald-subtle px-2 py-1 rounded-md whitespace-nowrap shrink-0 border hr-border-subtle">
                              {new Date(emp.joinDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    <AnimatePresence>
                      {isJoinersExpanded && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="pt-2 text-center overflow-hidden">
                          <Link to="/employees?sort=recent" className="inline-block text-[11px] font-bold hr-text-emerald hover:hr-text-emerald hr-bg-emerald-subtle hover:hr-bg-emerald-subtle px-3 py-1.5 rounded-lg transition-colors">View All &rarr;</Link>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                  <div className="text-sm hr-card-muted text-center py-4">No recent joiners.</div>
                )}
              </div>
            </div>

            {/* Upcoming Birthdays */}
            <div className="hr-card p-5 flex flex-col h-fit hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between cursor-pointer group select-none mb-4" onClick={() => setIsBirthdaysExpanded(!isBirthdaysExpanded)}>
                <h2 className="text-sm font-bold hr-card-title flex items-center gap-2 group-hover:text-pink-600 transition-colors">
                  <span className="w-8 h-8 rounded-xl hr-bg-pink-subtle flex items-center justify-center text-pink-500 group-hover:scale-110 transition-transform">
                    <Gift size={15} />
                  </span>
                  Upcoming Birthdays
                </h2>
                {data.upcomingBirthdays?.length > 1 && (
                  <button className="hr-card-muted bg-transparent hr-card-row-hover px-3 py-1.5 rounded-xl flex items-center gap-1 border hr-border-subtle text-[11px] font-bold shadow-sm">
                    {isBirthdaysExpanded ? 'Less' : 'More'}
                    <motion.div animate={{ rotate: isBirthdaysExpanded ? 180 : 0 }}><ChevronDown size={13} /></motion.div>
                  </button>
                )}
              </div>
              <div className="flex-1">
                {data.upcomingBirthdays?.length > 0 ? (
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 p-2.5 rounded-xl hover:hr-bg-pink-subtle/50 transition-colors">
                      <div className="w-9 h-9 rounded-full hr-bg-pink-subtle border hr-border-subtle flex items-center justify-center hr-text-pink font-bold text-sm shrink-0">
                        {data.upcomingBirthdays[0].profilePicture ? <img src={data.upcomingBirthdays[0].profilePicture} alt="" className="w-full h-full rounded-full object-cover" /> : data.upcomingBirthdays[0].name.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold hr-card-title truncate">{data.upcomingBirthdays[0].name}</div>
                        <div className="text-[11px] hr-card-muted truncate">{data.upcomingBirthdays[0].department || 'N/A'}</div>
                      </div>
                      <div className="text-[10px] font-bold hr-text-pink hr-bg-pink-subtle px-2 py-1 rounded-md whitespace-nowrap shrink-0 border hr-border-subtle">
                        {new Date(data.upcomingBirthdays[0].dob).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                      </div>
                    </div>
                    <AnimatePresence>
                      {isBirthdaysExpanded && data.upcomingBirthdays.slice(1).map((emp: any, i: number) => (
                        <motion.div key={emp.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2, delay: i * 0.04 }} className="overflow-hidden">
                          <div className="flex items-center gap-3 p-2.5 rounded-xl hover:hr-bg-pink-subtle/50 transition-colors mt-1">
                            <div className="w-9 h-9 rounded-full hr-bg-pink-subtle border hr-border-subtle flex items-center justify-center hr-text-pink font-bold text-sm shrink-0">
                              {emp.profilePicture ? <img src={emp.profilePicture} alt="" className="w-full h-full rounded-full object-cover" /> : emp.name.charAt(0)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-bold hr-card-title truncate">{emp.name}</div>
                              <div className="text-[11px] hr-card-muted truncate">{emp.department || 'N/A'}</div>
                            </div>
                            <div className="text-[10px] font-bold hr-text-pink hr-bg-pink-subtle px-2 py-1 rounded-md whitespace-nowrap shrink-0 border hr-border-subtle">
                              {new Date(emp.dob).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                ) : (
                  <div className="text-sm hr-card-muted text-center py-4">No upcoming birthdays.</div>
                )}
              </div>
            </div>

            {/* Upcoming Holidays */}
            <div className="hr-card p-5 flex flex-col h-fit hover:shadow-md transition-shadow group/card">
              <div className="flex items-center justify-between cursor-pointer select-none mb-4" onClick={() => setIsHolidaysExpanded(!isHolidaysExpanded)}>
                <h2 className="text-sm font-bold hr-card-title flex items-center gap-2 group-hover/card:hr-text-indigo transition-colors">
                  <span className="w-8 h-8 rounded-xl hr-bg-indigo-subtle flex items-center justify-center hr-text-indigo group-hover/card:scale-110 transition-transform">
                    <CalendarDays size={15} />
                  </span>
                  Upcoming Holidays
                </h2>
                {data.upcomingHolidays?.length > 1 && (
                  <button className="hr-card-muted bg-transparent hr-card-row-hover px-3 py-1.5 rounded-xl flex items-center gap-1 border hr-border-subtle text-[11px] font-bold shadow-sm">
                    {isHolidaysExpanded ? 'Less' : 'More'}
                    <motion.div animate={{ rotate: isHolidaysExpanded ? 180 : 0 }}><ChevronDown size={13} /></motion.div>
                  </button>
                )}
              </div>
              <div className="flex-1">
                {data.upcomingHolidays?.length > 0 ? (
                  <div className="space-y-1">
                    {(() => {
                      const h = data.upcomingHolidays[0];
                      const hDate = new Date(h.date);
                      return (
                        <div className="flex items-center gap-3 p-2.5 rounded-xl hover:hr-bg-indigo-subtle/50 transition-colors">
                          <div className="w-11 h-11 rounded-xl hr-bg-indigo-subtle border hr-border-subtle flex flex-col items-center justify-center shrink-0">
                            <div className="text-[9px] font-bold hr-text-rose leading-none">{hDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</div>
                            <div className="text-base font-extrabold hr-card-title leading-none">{hDate.toLocaleDateString('en-US', { day: 'numeric' })}</div>
                          </div>
                          <div>
                            <div className="text-sm font-bold hr-card-title">{h.name}</div>
                            <div className="text-[11px] hr-card-muted">{hDate.toLocaleDateString('en-US', { weekday: 'long' })}</div>
                          </div>
                        </div>
                      );
                    })()}
                    <AnimatePresence>
                      {isHolidaysExpanded && data.upcomingHolidays.slice(1).map((holiday: any, i: number) => {
                        const hDate = new Date(holiday.date);
                        return (
                          <motion.div key={holiday.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2, delay: i * 0.04 }} className="overflow-hidden">
                            <div className="flex items-center gap-3 p-2.5 rounded-xl hover:hr-bg-indigo-subtle/50 transition-colors mt-1">
                              <div className="w-11 h-11 rounded-xl hr-bg-indigo-subtle border hr-border-subtle flex flex-col items-center justify-center shrink-0">
                                <div className="text-[9px] font-bold hr-text-rose leading-none">{hDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</div>
                                <div className="text-base font-extrabold hr-card-title leading-none">{hDate.toLocaleDateString('en-US', { day: 'numeric' })}</div>
                              </div>
                              <div>
                                <div className="text-sm font-bold hr-card-title">{holiday.name}</div>
                                <div className="text-[11px] hr-card-muted">{hDate.toLocaleDateString('en-US', { weekday: 'long' })}</div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                ) : (
                  <div className="text-sm hr-card-muted text-center py-4">No upcoming holidays.</div>
                )}
              </div>
            </div>
          </motion.div>

          {/* ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ PAYROLL + QUICK ACTIONS ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã‚ÂÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ */}
          <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Payroll Overview */}
            <div className="hr-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold hr-card-title flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg hr-bg-emerald-subtle flex items-center justify-center">
                    <TrendingUp size={14} className="hr-text-emerald" />
                  </span>
                  Payroll Overview
                </h2>
                <span className="text-[10px] font-bold hr-text-indigo hr-bg-indigo-subtle px-2.5 py-1 rounded-lg">
                  {data.payroll?.currentMonth || 'Current Month'}
                </span>
              </div>
              <div className="mb-4">
                <div className="text-[10px] font-bold hr-card-muted uppercase tracking-widest">Total Gross Cost</div>
                <div className="text-3xl font-extrabold hr-card-title mt-1">
                  {"\u20B9"}{(data.payroll?.totalGross || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Paid',       val: data.payroll?.paidCount || 0,      color: 'hr-text-emerald', bg: 'hr-bg-emerald-subtle', border: 'hr-border-subtle' },
                  { label: 'Processing', val: data.payroll?.processedCount || 0, color: 'hr-text-amber',   bg: 'hr-bg-amber-subtle',   border: 'hr-border-subtle'   },
                  { label: 'Draft',      val: data.payroll?.pendingCount || 0,   color: 'hr-card-muted',   bg: 'hr-bg-slate-subtle',   border: 'hr-border-subtle'   },
                ].map((p, i) => (
                  <div key={i} className={`${p.bg} border ${p.border} rounded-xl p-3 text-center`}>
                    <div className={`text-xl font-extrabold ${p.color}`}>{p.val}</div>
                    <div className="text-[10px] font-bold hr-card-muted uppercase tracking-wider mt-0.5">{p.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="hr-card p-5">
              <h2 className="text-sm font-bold hr-card-title mb-4 flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg hr-bg-indigo-subtle flex items-center justify-center">
                  <Zap size={14} className="hr-text-indigo" />
                </span>
                Quick Actions
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { to: '/employees/new', label: '+ Add Employee',  primary: true  },
                  { to: '/attendance',    label: 'Mark Attendance', primary: false },
                  { to: '/leave',         label: 'Leave Approvals', primary: false },
                  { to: '/onboarding',    label: 'Onboarding',      primary: false },
                ].map((a, i) => (
                  <Link
                    key={i}
                    to={a.to}
                    className={`flex items-center justify-center py-3 rounded-xl text-sm font-bold transition-all ${
                      a.primary
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 hover:shadow-lg'
                        : 'hr-bg-slate-subtle hr-card-row-hover hr-card-title border hr-border-subtle hover:border-slate-400 dark:hover:border-slate-500'
                    }`}
                  >
                    {a.label}
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
}




