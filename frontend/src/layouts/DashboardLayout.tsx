import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, UserPlus, GraduationCap, Calendar, Clock,
  CalendarDays, Target, TrendingUp, Briefcase, HeadphonesIcon, Package,
  DollarSign, LogOut as LogOutIcon, BarChart3, ChevronLeft, ChevronRight,
  User, Settings, Bell, Sun, Moon, Search, Menu, X, Shield, Building2, Database,
  ArrowUpRight, Layers, FileText, ClipboardCheck, CheckSquare, FileSpreadsheet, Calculator,
  Mail, Upload, ScrollText, RefreshCw,
} from 'lucide-react';
import { AnimatedPage, AnimatedModal, AnimatedDrawer } from '@/components/animations';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';
import { useUIStore } from '@/stores/uiStore';
import { globalSearch, SearchResults } from '@/services/searchService';
import { getInitials, getAvatarBg, formatRelativeTime } from '@/lib/utils';
import type { Role } from '@/types/common';

interface NavItem {
  label: string;
  icon: React.ElementType;
  to: string;
  roles: Role[];
  badge?: number;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard', roles: ['superadmin', 'hr', 'plant_manager', 'supervisor', 'manager', 'teamlead', 'employee', 'payroll', 'client_admin'] },
      { label: 'Profile', icon: User, to: '/profile', roles: ['employee'] },
    ],
  },
  {
    label: 'Client Management',
    items: [
      { label: 'Clients', icon: Building2, to: '/clients', roles: ['superadmin', 'hr'] },
    ],
  },
  {
    label: 'People',
    items: [
      { label: 'Employees', icon: Users, to: '/employees', roles: ['superadmin', 'hr', 'plant_manager', 'supervisor', 'manager', 'teamlead', 'payroll', 'client_admin'] },
      { label: 'Onboarding', icon: GraduationCap, to: '/onboarding', roles: ['superadmin', 'hr', 'plant_manager', 'supervisor', 'employee', 'client_admin'] },
      { label: 'Approvals', icon: CheckSquare, to: '/onboarding/approvals', roles: ['superadmin', 'hr', 'client_admin'] },
      { label: 'Preboarding', icon: UserPlus, to: '/preboarding', roles: ['superadmin', 'hr', 'client_admin'] },
      { label: 'Profile Changes', icon: RefreshCw, to: '/profile-requests', roles: ['superadmin', 'hr', 'payroll'] },
    ],
  },
  {
    label: 'Time & Attendance',
    items: [
      { label: 'Attendance', icon: Clock, to: '/attendance', roles: ['superadmin', 'hr', 'plant_manager', 'supervisor', 'manager', 'teamlead', 'employee', 'client_admin'] },
      { label: 'Leave', icon: CalendarDays, to: '/leave', roles: ['superadmin', 'hr', 'plant_manager', 'supervisor', 'manager', 'teamlead', 'employee', 'client_admin'] },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Payroll', icon: DollarSign, to: '/payroll', roles: ['superadmin', 'hr', 'payroll', 'client_admin'] },
      { label: 'Salary Calculator', icon: Calculator, to: '/payroll/salary-calculator', roles: ['superadmin', 'hr', 'payroll'] },
      { label: 'Salary Config', icon: Settings, to: '/payroll/salary-config', roles: ['superadmin'] },
      { label: 'Attendance Import', icon: FileSpreadsheet, to: '/payroll/attendance-import', roles: ['superadmin', 'hr', 'payroll'] },
    ],
  },

  {
    label: 'Letters',
    items: [
      { label: 'Offer Letters', icon: Mail, to: '/letters/offer-letters', roles: ['superadmin', 'hr'] },
      { label: 'Bulk Generator', icon: Upload, to: '/letters/offer-letters/bulk', roles: ['superadmin', 'hr'] },
      { label: 'Response Tracking', icon: RefreshCw, to: '/letters/offer-letters/responses', roles: ['superadmin', 'hr', 'manager', 'client_admin', 'plant_manager'] },
      { label: 'Joining Letters', icon: ScrollText, to: '/letters/joining-letters', roles: ['superadmin', 'hr', 'payroll'] },
      { label: 'My Joining Letter', icon: ScrollText, to: '/letters/joining-letters/me', roles: ['employee'] },
    ],
  },
  {
    label: 'Reports',
    items: [
      { label: 'Reports', icon: BarChart3, to: '/reports', roles: ['superadmin', 'hr', 'payroll'] },
      { label: 'Analytics', icon: TrendingUp, to: '/analytics', roles: ['superadmin', 'hr', 'manager', 'teamlead', 'payroll'] },
    ],
  },
  {
    label: 'Growth',
    items: [
      { label: 'Performance', icon: Target, to: '/performance', roles: ['superadmin', 'hr', 'manager', 'teamlead', 'employee'] },
      { label: 'Mobility', icon: ArrowUpRight, to: '/mobility', roles: ['superadmin', 'hr', 'manager', 'teamlead'] },
    ],
  },
  {
    label: 'Support',
    items: [
      { label: 'Helpdesk', icon: HeadphonesIcon, to: '/helpdesk', roles: ['superadmin', 'hr', 'plant_manager', 'supervisor', 'manager', 'teamlead', 'employee', 'client_admin'] },
      { label: 'Assets', icon: Package, to: '/assets', roles: ['superadmin', 'hr', 'manager', 'teamlead', 'employee'] },
    ],
  },
  {
    label: 'Lifecycle',
    items: [
      { label: 'Exit Management', icon: LogOutIcon, to: '/exit', roles: ['superadmin', 'hr', 'manager', 'teamlead'] },
    ],
  },
  {
    label: 'Super Admin',
    items: [
      { label: 'User & Credentials', icon: Shield, to: '/super-admin/users', roles: ['superadmin'] },
      { label: 'Employee Database', icon: Database, to: '/super-admin/database', roles: ['superadmin'] },
      { label: 'Retention & Settings', icon: Settings, to: '/super-admin/settings', roles: ['superadmin'] },
    ],
  },
];

const roleColors: Record<Role, string> = {
  superadmin:    '#EF4444',
  hr:            '#4F46E5',
  plant_manager: '#06B6D4',
  supervisor:    '#10B981',
  manager:       '#F59E0B',
  teamlead:      '#8B5CF6',
  employee:      '#EC4899',
  payroll:       '#10B981',
  client_admin:  '#0891b2',
};

const roleLabels: Record<Role, string> = {
  superadmin:    'Super Admin',
  hr:            'HR Manager',
  plant_manager: 'Plant Manager',
  supervisor:    'Supervisor',
  manager:       'Manager',
  teamlead:      'Team Lead',
  employee:      'Employee',
  payroll:       'Payroll Manager',
  client_admin:  'Client Admin',
};

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, switchRole } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const { sidebarCollapsed, toggleSidebar, notifications, markAllRead, addToast } = useUIStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [dbResults, setDbResults] = useState<SearchResults | null>(null);
  const [dbSearching, setDbSearching] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  const searchItems = React.useMemo(() => {
    if (!searchQuery.trim()) return { items: [] as any[], totalSelectable: 0 };
    
    let items: any[] = [];
    let currentIndex = 0;

    // Quick Actions
    if (searchQuery.startsWith('/')) {
      items.push({ _isHeader: true, label: 'Quick Actions' });
      items.push({ type: 'quick_action', to: '/helpdesk', data: null, index: currentIndex++ });
    }

    // Suggested Modules
    const modules = navGroups.flatMap(g => g.items)
      .filter(item => 
        (user && item.roles.includes(user.role)) &&
        (item.label.toLowerCase().includes(searchQuery.toLowerCase().replace('/', '')) || 
         item.to.toLowerCase().includes(searchQuery.toLowerCase().replace('/', '')))
      ).slice(0, 5);
      
    if (modules.length > 0) {
      items.push({ _isHeader: true, label: 'Suggested Modules' });
      modules.forEach(m => items.push({ type: 'module', to: m.to, data: m, index: currentIndex++ }));
    }

    // DB Results
    if (!searchQuery.startsWith('/') && dbResults) {
      if (dbResults.employees?.length > 0) {
        items.push({ _isHeader: true, label: 'Employees' });
        dbResults.employees.forEach((e: any) => items.push({ type: 'employee', to: `/employees/${e.id}`, data: e, index: currentIndex++ }));
      }
      if (dbResults.clients?.length > 0) {
        items.push({ _isHeader: true, label: 'Clients' });
        dbResults.clients.forEach((c: any) => items.push({ type: 'client', to: `/clients/${c.id}`, data: c, index: currentIndex++ }));
      }
      if (dbResults.tickets?.length > 0) {
        items.push({ _isHeader: true, label: 'Helpdesk Tickets' });
        dbResults.tickets.forEach((t: any) => items.push({ type: 'ticket', to: `/helpdesk/${t.id}`, data: t, index: currentIndex++ }));
      }
    }
    
    return { items, totalSelectable: currentIndex };
  }, [searchQuery, navGroups, user, dbResults]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchQuery.trim() || searchItems.totalSelectable === 0) return;
    
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < searchItems.totalSelectable - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : searchItems.totalSelectable - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = searchItems.items.find(item => item.index === selectedIndex);
      if (selected) {
        navigate(selected.to);
        setSearchQuery('');
        setSelectedIndex(0);
      }
    } else if (e.key === 'Escape') {
      setSearchQuery('');
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    if (profileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileOpen]);

  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.startsWith('/')) {
      setDbResults(null);
      return;
    }
    const delay = setTimeout(async () => {
      setDbSearching(true);
      try {
        const res = await globalSearch(searchQuery);
        setDbResults(res);
      } catch (err) {
        console.error('Search failed', err);
      } finally {
        setDbSearching(false);
      }
    }, 400); // 400ms debounce
    return () => clearTimeout(delay);
  }, [searchQuery]);


  const isClientMode = user?.loginMode === 'client';
  const clientCtx = user?.clientContext;

  const role = (user?.role ?? 'employee') as Role;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const isOnboardingPending = role === 'employee' && !user?.isOnboardingCompleted;

  useEffect(() => {
    async function checkOnboardingStatus() {
      if (user?.role === 'employee' && !user?.isOnboardingCompleted) {
        try {
          const token = useAuthStore.getState().token;
          const res = await fetch(`/api/verification/queue?email=${encodeURIComponent(user.email)}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const json = await res.json();
          if (json.success && json.data && json.data.length > 0) {
            const app = json.data[0];
            if (app.status === 'APPROVED') {
              useAuthStore.setState({
                user: {
                  ...user,
                  isOnboardingCompleted: true
                }
              });
              addToast({
                title: 'Onboarding Completed',
                description: 'Your onboarding application has been approved. Welcome to the company!',
                variant: 'success'
              });
            }
          }
        } catch (err) {
          console.error('Error checking onboarding status:', err);
        }
      }
    }
    checkOnboardingStatus();
  }, [user, addToast]);

  useEffect(() => {
    async function syncLiveNotifications() {
      try {
        const activeToken = useAuthStore.getState().token || localStorage.getItem('token') || localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
        if (!activeToken) return;

        if (role === 'employee') {
          // Employee: Fetch employee's own requests status (Approved / Rejected)
          const res = await fetch('/api/profile/update-requests/my', {
            headers: { Authorization: `Bearer ${activeToken}` }
          });
          if (res.ok) {
            const json = await res.json();
            const reqs = Array.isArray(json.data) ? json.data : Array.isArray(json.data?.data) ? json.data.data : [];
            
            const liveNotifs: any[] = [];
            reqs.forEach((r: any) => {
              if (r.status === 'APPROVED') {
                const reqVals = r.requestedValues || {};
                if (r.requestType === 'BANK_DETAILS') {
                  liveNotifs.push({
                    id: `bank-app-${r.id}`,
                    title: 'Bank Details Change Approved',
                    message: `Your Bank Account Details change request to ${reqVals.bankName || 'New Bank'} (A/C: ••••${(reqVals.accountNumber || '').slice(-4)}) was approved by HR. ${r.hrRemarks ? `Remarks: "${r.hrRemarks}"` : ''}`,
                    type: 'success',
                    read: false,
                    createdAt: r.reviewedAt || r.updatedAt || r.submittedAt,
                  });
                } else if (r.requestType === 'ADDRESS') {
                  liveNotifs.push({
                    id: `addr-app-${r.id}`,
                    title: 'Residential Address Change Approved',
                    message: `Your Residential Address update request to ${reqVals.currentAddress || ''}, ${reqVals.city || ''} was approved by HR. ${r.hrRemarks ? `Remarks: "${r.hrRemarks}"` : ''}`,
                    type: 'success',
                    read: false,
                    createdAt: r.reviewedAt || r.updatedAt || r.submittedAt,
                  });
                }
              } else if (r.status === 'REJECTED') {
                liveNotifs.push({
                  id: `rej-${r.id}`,
                  title: `${r.requestType === 'BANK_DETAILS' ? 'Bank Account' : 'Address'} Request Rejected`,
                  message: `Your request was rejected by HR. ${r.hrRemarks ? `Reason: "${r.hrRemarks}"` : ''}`,
                  type: 'error',
                  read: false,
                  createdAt: r.reviewedAt || r.updatedAt || r.submittedAt,
                });
              }
            });

            useUIStore.setState({ notifications: liveNotifs });
          }
        } else {
          // HR Manager / Admin: Fetch pending action requests submitted by employees
          const res = await fetch('/api/profile/update-requests?status=PENDING', {
            headers: { Authorization: `Bearer ${activeToken}` }
          });
          if (res.ok) {
            const json = await res.json();
            const reqs = Array.isArray(json.data) ? json.data : Array.isArray(json.data?.data) ? json.data.data : [];
            
            const liveNotifs: any[] = [];
            reqs.forEach((r: any) => {
              const empName = `${r.employee?.firstName || ''} ${r.employee?.lastName || ''}`.trim() || 'Employee';
              const empCode = r.employee?.employeeCode || r.employeeId || 'LP0014';
              const reqVals = r.requestedValues || {};

              if (r.requestType === 'BANK_DETAILS') {
                liveNotifs.push({
                  id: `hr-bank-req-${r.id}`,
                  title: 'Pending Bank Account Change Request',
                  message: `${empName} (${empCode}) submitted a Bank Change Request to ${reqVals.bankName || 'New Bank'}. Verification & HR Action required.`,
                  type: 'warning',
                  read: false,
                  createdAt: r.submittedAt || r.createdAt,
                });
              } else if (r.requestType === 'ADDRESS') {
                liveNotifs.push({
                  id: `hr-addr-req-${r.id}`,
                  title: 'Pending Residential Address Request',
                  message: `${empName} (${empCode}) submitted an Address Change Request to ${reqVals.currentAddress || ''}, ${reqVals.city || ''}. Verification & HR Action required.`,
                  type: 'warning',
                  read: false,
                  createdAt: r.submittedAt || r.createdAt,
                });
              }
            });

            useUIStore.setState({ notifications: liveNotifs });
          }
        }
      } catch (err) {
        // silent fallback
      }
    }

    syncLiveNotifications();
  }, [user, role]);

  // Routes accessible before onboarding is approved
  const onboardingAllowedRoutes = ['/dashboard', '/onboarding'];

  const filteredGroups = navGroups.map((g) => ({
    ...g,
    items: g.items.filter((item) => {
      if (!item.roles.includes(role)) return false;
      // If employee's onboarding is pending, only show dashboard and onboarding
      if (isOnboardingPending && !onboardingAllowedRoutes.includes(item.to)) return false;
      return true;
    }),
  })).filter((g) => g.items.length > 0);

  const handleLogout = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setProfileOpen(false);
    useAuthStore.getState().logout();
    try {
      localStorage.removeItem('legpro-auth');
      localStorage.removeItem('auth-storage');
      localStorage.removeItem('token');
      localStorage.clear();
      sessionStorage.clear();
    } catch (err) {
      // fallback
    }
    window.location.replace('/login');
  };

  const sidebarContent = (mobile = false) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div
          onClick={toggleSidebar}
          title={sidebarCollapsed ? 'Expand sidebar' : undefined}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 cursor-pointer hover:scale-105 transition-transform"
          style={{ background: 'linear-gradient(135deg, #4F46E5, #8B5CF6)' }}
        >
          L
        </div>
        <AnimatePresence>
          {(!sidebarCollapsed || mobile) && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="font-bold text-white text-sm tracking-wide">LEGPRO</div>
              <div className="text-[10px] text-indigo-300 tracking-widest uppercase">HRIS Platform</div>
            </motion.div>
          )}
        </AnimatePresence>
        {!mobile && (
          <button onClick={toggleSidebar} className="ml-auto text-indigo-300 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10">
            {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        )}
      </div>

      {/* Role / Client Mode indicator */}
      <AnimatePresence>
        {(!sidebarCollapsed || mobile) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-3 mt-3 mb-1 rounded-xl overflow-hidden"
          >
            {isClientMode && clientCtx ? (
              // ── Client Portal mode banner ─────────────────────────────
              <div className="px-3 py-2.5" style={{ background: 'linear-gradient(135deg, rgba(8,145,178,0.2), rgba(14,116,144,0.1))', border: '1px solid rgba(8,145,178,0.3)' }}>
                <div className="flex items-center gap-2 mb-0.5">
                  <Building2 size={12} style={{ color: '#22d3ee' }} />
                  <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#22d3ee' }}>Client Portal</span>
                </div>
                <div className="text-[12px] font-semibold text-white leading-tight">{clientCtx.clientName}</div>
                <div className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.5)' }}>{clientCtx.clientCode} · {user?.title}</div>
              </div>
            ) : (
              // ── Regular LEGPRO role indicator ─────────────────────────
              <div
                className="px-3 py-2"
                style={{ background: `${roleColors[role]}15`, border: `1px solid ${roleColors[role]}30` }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: roleColors[role] }} />
                  <span className="text-[11px] font-semibold" style={{ color: roleColors[role] }}>
                    {roleLabels[role]}
                  </span>
                </div>
                {user?.assignedClientId && (
                  <div className="text-[10px] mt-0.5 ml-4" style={{ color: 'rgba(255,255,255,0.5)' }}>
                    {user.title?.split('—')[1]?.trim() || 'Assigned Client'}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-5 scrollbar-none">
        {filteredGroups.map((group) => (
          <div key={group.label}>
            <AnimatePresence>
              {(!sidebarCollapsed || mobile) && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-[10px] font-semibold tracking-widest uppercase px-3 mb-1.5"
                  style={{ color: 'rgba(165,180,252,0.5)' }}
                >
                  {group.label}
                </motion.div>
              )}
            </AnimatePresence>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink key={item.to} to={item.to} onClick={() => mobile && setMobileOpen(false)}
                  end={item.to === '/dashboard'}
                >
                  {({ isActive }) => (
                    <motion.div
                      whileHover={{ x: 2 }}
                      className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                      title={sidebarCollapsed && !mobile ? item.label : undefined}
                    >
                      <item.icon size={18} className="shrink-0" />
                      <AnimatePresence>
                        {(!sidebarCollapsed || mobile) && (
                          <motion.span
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="text-sm flex-1"
                          >
                            {item.label}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* User Profile */}
      <div className="p-3 border-t border-white/10">
        <div className={`flex items-center gap-3 p-2 rounded-xl hover:bg-white/10 cursor-pointer transition-colors ${sidebarCollapsed && !mobile ? 'justify-center' : ''}`}>
          {(() => {
            const empPhoto = user?.avatar || 
              (user?.id ? localStorage.getItem(`profile_picture_${user.id}`) : null) || 
              localStorage.getItem('profile_picture_emp-vijay-pandey') || 
              null;
            return (
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 overflow-hidden ring-2 ring-indigo-500/30"
                   style={{ background: empPhoto ? 'transparent' : getAvatarBg(user?.name ?? 'U') }}>
                {empPhoto ? (
                  <img src={empPhoto} alt={user?.name} className="w-full h-full object-cover" />
                ) : (
                  getInitials(user?.name ?? 'User')
                )}
              </div>
            );
          })()}
          <AnimatePresence>
            {(!sidebarCollapsed || mobile) && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 min-w-0">
                <div className="text-white text-xs font-semibold truncate">{user?.name}</div>
                <div className="text-indigo-300 text-[10px] truncate">{user?.title}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
      {/* Animated background */}
      <div className="animated-bg" />

      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: sidebarCollapsed ? 72 : 256 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="hidden lg:flex flex-col h-full shrink-0 overflow-hidden relative z-20"
        style={{ background: 'var(--sidebar-bg)', borderRight: '1px solid rgba(255, 255, 255, 0.08)' }}
      >
        {sidebarContent()}
      </motion.aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-30 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25 }}
              className="fixed left-0 top-0 bottom-0 w-64 z-40 lg:hidden flex flex-col"
              style={{ background: 'var(--sidebar-bg)' }}
            >
              <div className="absolute top-4 right-4">
                <button onClick={() => setMobileOpen(false)} className="text-white/60 hover:text-white p-1">
                  <X size={20} />
                </button>
              </div>
              {sidebarContent(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-16 shrink-0 flex items-center gap-4 px-4 lg:px-6 relative z-50"
                style={{ background: 'var(--glass-bg)', backdropFilter: 'blur(20px)', borderBottom: '1px solid var(--border-color)' }}>
          {/* Mobile menu button */}
          <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-xl hover:bg-black/10 transition-colors" style={{ color: 'var(--text-secondary)' }}>
            <Menu size={20} />
          </button>

          {/* Search */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
              <input
                placeholder="Search employees, clients, tickets... (or type / to see actions)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                className="input-field pl-9 h-9 text-sm"
                style={{ fontSize: '0.8125rem' }}
              />
              
              {/* Smart Search Dropdown */}
              <AnimatePresence>
                {searchQuery.trim().length > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-12 left-0 w-full rounded-2xl shadow-xl overflow-hidden z-50 border"
                    style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}
                  >
                    <div className="p-2 max-h-[400px] overflow-y-auto">
                      {searchItems.items.map((item, idx) => {
                        if (item._isHeader) {
                          return <div key={`header-${idx}`} className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider mt-1 mb-1" style={{ color: 'var(--text-muted)' }}>{item.label}</div>;
                        }

                        const isSelected = selectedIndex === item.index;
                        const bgClass = isSelected ? 'bg-black/10 dark:bg-white/10 ring-1 ring-indigo-500/50' : 'hover:bg-black/5 dark:hover:bg-white/5';

                        if (item.type === 'quick_action') {
                          return (
                            <button key="quick-action" onClick={() => { navigate(item.to); setSearchQuery(''); }} 
                                    className={`w-full text-left flex items-center gap-3 px-3 py-2 rounded-xl group transition-all ${bgClass}`}>
                              <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-800/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                                <HeadphonesIcon size={14} />
                              </div>
                              <div>
                                <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>/ticket</div>
                                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Create a new Helpdesk Ticket</div>
                              </div>
                            </button>
                          );
                        } else if (item.type === 'module') {
                          const Icon = item.data.icon;
                          return (
                            <NavLink key={item.to} to={item.to} onClick={() => setSearchQuery('')}
                                     className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all ${bgClass}`}>
                              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                                <Icon size={14} />
                              </div>
                              <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{item.data.label}</span>
                            </NavLink>
                          );
                        } else if (item.type === 'employee') {
                          const emp = item.data;
                          return (
                            <NavLink key={`emp-${emp.id}`} to={item.to} onClick={() => setSearchQuery('')}
                                     className={`flex items-center gap-3 px-3 py-1.5 rounded-lg transition-colors ${bgClass}`}>
                              <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0" style={{ background: getAvatarBg(emp.firstName) }}>
                                {getInitials(`${emp.firstName} ${emp.lastName}`)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{emp.firstName} {emp.lastName}</div>
                                <div className="text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>{emp.employeeId} • {emp.designation?.title || 'Employee'}</div>
                              </div>
                            </NavLink>
                          );
                        } else if (item.type === 'client') {
                          const client = item.data;
                          return (
                            <NavLink key={`client-${client.id}`} to={item.to} onClick={() => setSearchQuery('')}
                                     className={`flex items-center gap-3 px-3 py-1.5 rounded-lg transition-colors ${bgClass}`}>
                              <div className="w-6 h-6 rounded-md bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 shrink-0">
                                <Building2 size={12} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{client.clientName}</div>
                                <div className="text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>{client.clientId}</div>
                              </div>
                            </NavLink>
                          );
                        } else if (item.type === 'ticket') {
                          const ticket = item.data;
                          return (
                            <NavLink key={`ticket-${ticket.id}`} to={item.to} onClick={() => setSearchQuery('')}
                                     className={`flex items-center gap-3 px-3 py-1.5 rounded-lg transition-colors ${bgClass}`}>
                              <div className="w-6 h-6 rounded-md bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 shrink-0">
                                <HeadphonesIcon size={12} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{ticket.subject}</div>
                                <div className="text-[10px] truncate" style={{ color: 'var(--text-secondary)' }}>{ticket.ticketNumber} • {ticket.status}</div>
                              </div>
                            </NavLink>
                          );
                        }
                        return null;
                      })}

                      {!searchQuery.startsWith('/') && dbSearching && (
                        <div className="p-3 text-center text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Searching database...</div>
                      )}
                      
                      {searchItems.totalSelectable === 0 && !dbSearching && (
                        <div className="p-3 text-center text-xs font-medium" style={{ color: 'var(--text-muted)' }}>No records found.</div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {/* Client Portal mode badge — shown in header when operating as a client */}
            {isClientMode && clientCtx && (
              <div
                className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border"
                style={{ borderColor: theme === 'dark' ? 'rgba(8,145,178,0.4)' : 'rgba(8,145,178,0.2)', color: theme === 'dark' ? '#22d3ee' : '#0891b2', background: theme === 'dark' ? 'rgba(8,145,178,0.1)' : 'rgba(8,145,178,0.05)' }}
              >
                <Building2 size={12} />
                {clientCtx.clientName}
              </div>
            )}

            {/* Theme toggle */}
            <button onClick={toggleTheme}
                    className="w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:scale-105"
                    style={{ background: 'var(--border-color)', color: 'var(--text-secondary)' }}>
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false); }}
                      className="w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:scale-105 relative"
                      style={{ background: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center text-white"
                        style={{ background: '#EF4444' }}>
                    {unreadCount}
                  </span>
                )}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-11 w-80 z-50 rounded-2xl shadow-2xl overflow-hidden"
                    style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
                  >
                    <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--border-color)' }}>
                      <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Notifications</span>
                      <button onClick={markAllRead} className="text-xs font-medium" style={{ color: '#4F46E5' }}>Mark all read</button>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.map((n) => (
                        <div key={n.id} className="px-4 py-3 hover:bg-black/5 transition-colors border-b last:border-0"
                             style={{ borderColor: 'var(--border-color)', opacity: n.read ? 0.6 : 1 }}>
                          <div className="flex items-start gap-3">
                            <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.read ? 'bg-gray-400' : 'bg-indigo-500'}`} />
                            <div>
                              <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{n.title}</div>
                              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{n.message}</div>
                              <div className="text-[10px] mt-1" style={{ color: 'var(--text-secondary)' }}>{formatRelativeTime(n.createdAt)}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile */}
            <div className="relative" ref={profileMenuRef}>
              <button onClick={() => { setProfileOpen(!profileOpen); setNotifOpen(false); }}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-black/10 transition-colors">
                {(() => {
                  const empPhoto = user?.avatar || 
                    (user?.id ? localStorage.getItem(`profile_picture_${user.id}`) : null) || 
                    localStorage.getItem('profile_picture_emp-vijay-pandey') || 
                    null;
                  return (
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 overflow-hidden ring-2 ring-emerald-500/30"
                         style={{ background: empPhoto ? 'transparent' : getAvatarBg(user?.name ?? 'U') }}>
                      {empPhoto ? (
                        <img src={empPhoto} alt={user?.name} className="w-full h-full object-cover" />
                      ) : (
                        getInitials(user?.name ?? 'U')
                      )}
                    </div>
                  );
                })()}
                <div className="hidden md:block text-left">
                  <div className="text-xs font-semibold leading-none" style={{ color: 'var(--text-primary)' }}>{user?.name}</div>
                  <div className="text-[10px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>{roleLabels[role]}</div>
                </div>
              </button>
              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-11 w-48 z-50 rounded-2xl shadow-2xl overflow-hidden py-1"
                    style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
                  >
                    <button
                      onClick={() => { setProfileOpen(false); navigate('/profile'); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-black/5 transition-colors text-left"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <User size={14} /><span>My Profile</span>
                    </button>
                    <button
                      onClick={() => { setProfileOpen(false); navigate('/account-settings'); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-black/5 transition-colors text-left"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Settings size={14} /><span>Account Settings</span>
                    </button>
                    <button
                      onClick={() => { setProfileOpen(false); navigate('/helpdesk'); }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-black/5 transition-colors text-left"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <HeadphonesIcon size={14} /><span>Help Center</span>
                    </button>
                    <div className="border-t my-1" style={{ borderColor: 'var(--border-color)' }} />
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        handleLogout(e as unknown as React.MouseEvent);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLogout(e);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left text-red-500 cursor-pointer"
                    >
                      <LogOutIcon size={14} /><span>Sign Out</span>
                    </button>

                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Toast container */}
        <ToastContainer />

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6" onClick={() => { setNotifOpen(false); setProfileOpen(false); }}>
          <AnimatedPage key={location.pathname}>
            {children}
          </AnimatedPage>
        </main>
      </div>
    </div>
  );
}

function ToastContainer() {
  const { toasts, removeToast } = useUIStore();
  const variantStyles: Record<string, string> = {
    default: '#4F46E5',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 60, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.9 }}
            transition={{ type: 'spring', damping: 20 }}
            className="flex items-start gap-3 px-4 py-3 rounded-2xl shadow-2xl min-w-64 max-w-sm"
            style={{
              background: 'var(--bg-secondary)',
              border: `1px solid ${variantStyles[toast.variant]}33`,
              boxShadow: `0 8px 32px rgba(0,0,0,0.3), 0 0 0 1px ${variantStyles[toast.variant]}22`,
            }}
          >
            <div className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: variantStyles[toast.variant] }} />
            <div className="flex-1">
              <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{toast.title}</div>
              {toast.description && (
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{toast.description}</div>
              )}
            </div>
            <button onClick={() => removeToast(toast.id)} className="p-0.5 rounded hover:bg-black/10" style={{ color: 'var(--text-secondary)' }}>
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
