import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Building2, Edit, Settings2, Users, Clock, CheckCircle2,
  Phone, Mail, MapPin, Calendar, FileText, Shield, TrendingUp, Plus,
  AlertCircle, ChevronRight, Download, RefreshCw, Activity, Target,
  Layers, Info, Trash2, Key, Eye, EyeOff, X
} from 'lucide-react';
import { useClientStore } from '@/stores/clientStore';
import { ClientDocumentManagement } from '../components/ClientDocumentManagement';
import { ClientOrganizationTab } from '../components/ClientOrganizationTab';
import { ClientWorkflowsTab } from '../components/ClientWorkflowsTab';
import { ClientSettingsTab } from '../components/ClientSettingsTab';
import { useAuthStore } from '@/stores/authStore';
import { useClientPortalUserStore } from '@/stores/clientPortalUserStore';
import { clientService } from '@/services/clientService';
import { employeeService } from '@/services/employeeService';
import type { Client } from '@/types/client';
import type { Employee } from '@/types/employee';

const ALL_TABS = [
  { id: 'overview',     label: 'Overview',       icon: Info },
  { id: 'organization', label: 'Organization',   icon: Building2 },
  { id: 'recruitment',  label: 'Recruitment',    icon: Target },
  { id: 'employees',    label: 'Employees',      icon: Users },
  { id: 'portal-users', label: 'Portal Users',   icon: Key },
  { id: 'attendance',   label: 'Attendance',     icon: Clock },
  { id: 'leave',        label: 'Leave',          icon: Calendar },
  { id: 'payroll',      label: 'Payroll',        icon: Activity },
  { id: 'salary',       label: 'Salary',         icon: TrendingUp },
  { id: 'documents',    label: 'Documents',      icon: FileText },
  { id: 'workflows',    label: 'Workflows',      icon: Layers },
  { id: 'helpdesk',     label: 'Help Desk',      icon: Phone },
  { id: 'integrations', label: 'Integrations',   icon: RefreshCw },
  { id: 'settings',     label: 'Settings',       icon: Settings2 },
  { id: 'audit-logs',   label: 'Audit Logs',     icon: AlertCircle },
];



const statusMap: Record<string, { bg: string; text: string; label: string }> = {
  active:       { bg: 'rgba(16,185,129,0.12)',  text: '#10B981', label: 'Active' },
  submitted:    { bg: 'rgba(245,158,11,0.12)',   text: '#F59E0B', label: 'Submitted' },
  approved:     { bg: 'rgba(99,102,241,0.12)',   text: '#6366F1', label: 'Approved' },
  draft:        { bg: 'rgba(100,116,139,0.12)',  text: '#64748B', label: 'Draft' },
  under_review: { bg: 'rgba(6,182,212,0.12)',    text: '#06B6D4', label: 'Under Review' },
  rejected:     { bg: 'rgba(239,68,68,0.12)',    text: '#EF4444', label: 'Rejected' },
};

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, token } = useAuthStore();
  const { getClientById, fetchClients, clients } = useClientStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [client, setClient] = useState<Client | null>(null);
  const [clientEmployees, setClientEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showDocumentPreview, setShowDocumentPreview] = useState(false);

  const handleExportData = () => {
    if (!client) return;
    
    // Create CSV content
    const headers = ['Employee Code', 'First Name', 'Last Name', 'Email', 'Phone', 'Status'];
    const rows = clientEmployees.map(emp => [
      emp.employeeId || '',
      emp.firstName || '',
      emp.lastName || '',
      emp.email || '',
      emp.phone || '',
      emp.status || ''
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');
    
    // Download as file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${client.clientName.replace(/\s+/g, '_')}_Employees.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  // Compute visible tabs based on client.services
  const visibleTabs = React.useMemo(() => {
    if (!client) return [];
    const svcs = client.services || [];
    return ALL_TABS.filter(tab => {
      if (['overview', 'organization', 'employees', 'portal-users', 'documents', 'workflows', 'integrations', 'settings', 'audit-logs'].includes(tab.id)) return true;
      if (tab.id === 'recruitment' && svcs.includes('Recruitment')) return true;
      if (tab.id === 'attendance' && svcs.includes('Attendance Management')) return true;
      if (tab.id === 'leave' && svcs.includes('Leave Management')) return true;
      if ((tab.id === 'payroll' || tab.id === 'salary') && svcs.includes('Payroll Management')) return true;
      if (tab.id === 'helpdesk' && svcs.includes('Employee Help Desk')) return true;
      return false;
    });
  }, [client]);


  // ── Portal User States & Handlers ──────────────────
  const { users, addUser, updateUser, removeUser, fetchUsers } = useClientPortalUserStore();
  const portalUsers = id ? users.filter((u) => u.clientId === id) : [];

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({});
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Plant Manager' as 'Plant Manager' | 'Supervisor' | 'HR Coordinator',
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleOpenCreate = () => {
    setModalMode('create');
    setSelectedUserId(null);
    setErrorMsg(null);
    
    const clientSlug = client ? client.clientName.toLowerCase().replace(/[^a-z0-9]/g, '') : 'client';
    
    setUserForm({
      name: '',
      email: `@${clientSlug}-portal.com`,
      password: '',
      role: 'Plant Manager',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (user: any) => {
    setModalMode('edit');
    setSelectedUserId(user.id);
    setErrorMsg(null);
    setUserForm({
      name: user.name,
      email: user.email,
      password: user.password || '',
      role: user.role,
    });
    setShowModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!userForm.name.trim() || !userForm.email.trim() || !userForm.password.trim()) {
      setErrorMsg('All fields are required.');
      return;
    }

    const duplicate = users.find(
      (u) => u.email.toLowerCase() === userForm.email.trim().toLowerCase() && u.id !== selectedUserId
    );
    if (duplicate) {
      setErrorMsg('This email address is already in use.');
      return;
    }

    try {
      if (modalMode === 'create' && client) {
        await addUser({
          clientId: client.id,
          clientName: client.clientName,
          clientCode: client.clientCode,
          name: userForm.name.trim(),
          email: userForm.email.trim(),
          password: userForm.password.trim(),
          role: userForm.role,
        });
      } else if (modalMode === 'edit' && selectedUserId) {
        await updateUser(selectedUserId, {
          name: userForm.name.trim(),
          email: userForm.email.trim(),
          password: userForm.password.trim(),
          role: userForm.role,
        });
      }
      setShowModal(false);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Error saving portal user.');
    }
  };

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      if (clients.length === 0) await fetchClients();
      if (id) {
        try {
          const [c, emps] = await Promise.all([
            clientService.get(id),
            employeeService.list(),
            fetchUsers(id),
          ]);
          setClient(c);
          setClientEmployees(emps.filter(e => e.clientId === id || e.client === c.clientName));
        } catch {
          navigate('/clients');
        }
      }
      setIsLoading(false);
    };
    load();
  }, [id]);

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-64 rounded-xl" style={{ background: 'var(--border-color)' }} />
        <div className="h-48 rounded-2xl" style={{ background: 'var(--border-color)' }} />
      </div>
    );
  }

  if (!client) return null;

  const indColor = client.industry.includes('Electronics') ? '#F59E0B' :
    client.industry.includes('Machinery') ? '#4F46E5' :
    client.industry.includes('FMCG') ? '#10B981' :
    client.industry.includes('Automotive') ? '#EF4444' :
    '#8B5CF6';

  const isInternal = client.organizationType === 'INTERNAL';
  const contractEnd = client.contractEndDate ? new Date(client.contractEndDate) : null;
  const today = new Date();
  const daysLeft = contractEnd ? Math.ceil((contractEnd.getTime() - today.getTime()) / (1000 * 3600 * 24)) : 0;
  const totalDays = contractEnd && client.contractStartDate ? Math.ceil((contractEnd.getTime() - new Date(client.contractStartDate).getTime()) / (1000 * 3600 * 24)) : 0;
  const contractProgress = totalDays > 0 ? Math.min(100, Math.max(0, ((totalDays - daysLeft) / totalDays) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <Link to="/clients" className="flex items-center gap-1 hover:text-indigo-500 transition-colors">
          <ArrowLeft size={13} /> Clients
        </Link>
        <ChevronRight size={12} />
        <span style={{ color: 'var(--text-primary)' }}>{client.clientName}</span>
      </div>

      
      {/* Hero Banner */}
      <div
        className="rounded-3xl overflow-hidden relative shadow-sm group mb-6"
        style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
      >
        {/* Animated Gradient Background */}
        <div 
          className="absolute top-0 left-0 right-0 h-32 z-0"
          style={{ 
            background: `linear-gradient(135deg, ${indColor}40 0%, ${indColor}10 100%)`,
            backgroundSize: '200% 200%' 
          }}
        >
          <div className="absolute inset-0 opacity-10 mix-blend-overlay"
            style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        </div>

        {/* Content Container */}
        <div className="relative z-10">
          <div className="px-6 py-6 flex justify-between items-start">
            <div className="flex gap-5 items-center">
              <div 
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-extrabold shadow-lg backdrop-blur-sm"
                style={{ background: `linear-gradient(135deg, ${indColor}, ${indColor}cc)` }}
              >
                {client.clientCode.slice(0, 2)}
              </div>
              <div className="pb-1">
                <h1 
                  className="text-2xl font-bold tracking-tight mb-1" 
                  style={{ color: 'var(--text-primary)' }}
                >
                  {client.clientName}
                </h1>
                <p 
                  className="text-sm font-semibold opacity-80" 
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {client.clientCode} • {client.industry}
                </p>
              </div>
            </div>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => navigate(`/clients/${id}/form-builder`)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm hover:bg-black/5"
                style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
              >
                <Layers size={14} /> Form Builder
              </button>
              <button
                onClick={() => navigate(`/clients/${id}/edit`)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm hover:bg-black/5"
                style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
              >
                <Edit size={14} /> Edit
              </button>
            </div>
          </div>

          {/* Stats strip */}
          <div 
            className={`grid ${isInternal ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-4'} divide-x relative z-10 bg-white/20 dark:bg-black/20 backdrop-blur-md`} 
            style={{ borderTop: '1px solid var(--border-color)', borderColor: 'var(--border-color)' }}
          >
            {[
              { label: 'Total Employees', value: client.totalEmployees || 0, color: '#4F46E5' },
              { label: 'Active Employees', value: client.activeEmployees || 0, color: '#10B981' },
              { label: 'Pending Approvals', value: client.pendingApprovals || 0, color: '#F59E0B' },
              ...(!isInternal ? [{ label: 'Contract Days Left', value: daysLeft > 0 ? daysLeft : 'Expired', color: daysLeft < 30 ? '#EF4444' : '#06B6D4' }] : []),
            ].map((s) => (
              <div 
                key={s.label}
                className="p-5 text-center flex flex-col items-center justify-center transition-colors cursor-default hover:bg-black/5" 
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div 
                  className="text-2xl font-extrabold tracking-tight" 
                  style={{ color: s.color }}
                >
                  {s.value}
                </div>
                <div className="text-[11px] font-bold mt-1.5 uppercase tracking-wider opacity-70" style={{ color: 'var(--text-secondary)' }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

        {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
        {visibleTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all"
            style={activeTab === tab.id
              ? { background: '#4F46E5', color: '#fff' }
              : { color: 'var(--text-secondary)' }}
          >
            <tab.icon size={13} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'organization' && (
            <ClientOrganizationTab client={client} onUpdate={setClient} />
          )}

          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Client Info */}
              <div className="lg:col-span-2 space-y-4">
                <div className="rounded-2xl p-5" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                  <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Client Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { label: 'Client Name', value: client.clientName },
                      { label: 'Client Code', value: client.clientCode },
                      { label: 'Industry', value: client.industry },
                      { label: 'GST Number', value: client.gstNumber || '—' },
                      { label: 'Contact Person', value: client.contactPerson },
                      { label: 'Contact Number', value: client.contactNumber },
                      { label: 'Email', value: client.email || '—' },
                      { label: 'Status', value: client.status.charAt(0).toUpperCase() + client.status.slice(1) },
                    ].map((f) => (
                      <div key={f.label}>
                        <div className="text-[11px] font-semibold uppercase tracking-wide mb-0.5" style={{ color: 'var(--text-secondary)' }}>{f.label}</div>
                        <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{f.value}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wide mb-0.5" style={{ color: 'var(--text-secondary)' }}>Address</div>
                    <div className="text-sm" style={{ color: 'var(--text-primary)' }}>{client.address}</div>
                  </div>
                </div>

                {/* Contract Progress */}
                {!isInternal && (
                  <div className="rounded-2xl p-5" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Contract Period</h3>
                      <span className="text-xs font-semibold" style={{ color: daysLeft < 30 ? '#EF4444' : '#10B981' }}>
                        {daysLeft > 0 ? `${daysLeft} days remaining` : 'Contract expired'}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>
                      <span>{client.contractStartDate ? new Date(client.contractStartDate).toLocaleDateString('en-IN') : '—'}</span>
                      <span>{client.contractEndDate ? new Date(client.contractEndDate).toLocaleDateString('en-IN') : '—'}</span>
                    </div>
                    <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--border-color)' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${contractProgress}%` }}
                        transition={{ duration: 1, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ background: daysLeft < 30 ? '#EF4444' : `linear-gradient(90deg, ${indColor}, ${indColor}cc)` }}
                      />
                    </div>
                    <div className="text-[11px] mt-1.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
                      {contractProgress.toFixed(0)}% of contract period elapsed
                    </div>
                    
                    {/* Agreement Document */}
                    {client.copyAgreement && (user?.role === 'superadmin' || user?.role === 'hr') && (
                      <div className="pt-4 mt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 text-blue-500 rounded-lg">
                              <FileText size={18} />
                            </div>
                            <div>
                              <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Agreement Document</div>
                              <div className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{client.copyAgreement.split('-').pop()}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setShowDocumentPreview(!showDocumentPreview)}
                              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors"
                            >
                              {showDocumentPreview ? <EyeOff size={12} /> : <Eye size={12} />} {showDocumentPreview ? 'Hide' : 'Review'}
                            </button>
                            <a
                              href={`/api/clients/agreement/${client.copyAgreement}?token=${token}&download=true`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors"
                            >
                              <Download size={12} /> Download
                            </a>
                          </div>
                        </div>
                        {showDocumentPreview && (
                          <div className="mt-4 p-2 bg-black/5 rounded-xl border" style={{ borderColor: 'var(--border-color)' }}>
                            <div className="relative w-full h-[400px] rounded-lg overflow-hidden bg-white/5 flex items-center justify-center">
                              {client.copyAgreement.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                <img src={`/api/clients/agreement/${client.copyAgreement}?token=${token}&t=${Date.now()}`} alt="Preview" className="max-w-full max-h-full object-contain" />
                              ) : (
                                <iframe src={`/api/clients/agreement/${client.copyAgreement}?token=${token}&t=${Date.now()}#view=FitH`} className="w-full h-full border-0" title="PDF Preview" />
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Actions */}
              <div className="space-y-4">
                <div className="rounded-2xl p-5" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                  <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Quick Actions</h3>
                  <div className="space-y-2">
                    {[
                      { icon: Plus, label: 'Add Employee', color: '#4F46E5', action: () => navigate(`/employees/new?clientId=${id}`) },
                      { icon: Layers, label: 'Configure Form', color: '#7C3AED', action: () => navigate(`/clients/${id}/form-builder`) },
                      { icon: Users, label: 'View Employees', color: '#06B6D4', action: () => setActiveTab('employees') },
                      { icon: FileText, label: 'Document Config', color: '#10B981', action: () => setActiveTab('documents') },
                      { icon: Download, label: 'Export Data', color: '#F59E0B', action: handleExportData },
                    ].map((a) => (
                      <button
                        key={a.label}
                        onClick={a.action}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium hover:translate-x-1 transition-all"
                        style={{ background: `${a.color}10`, color: a.color }}
                      >
                        <a.icon size={15} />
                        {a.label}
                        <ChevronRight size={13} className="ml-auto" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Activity */}
                <div className="rounded-2xl p-5" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                  <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Recent Activity</h3>
                  <div className="space-y-3">
                    {[
                      { text: '3 new employees submitted', time: '2h ago', color: '#4F46E5' },
                      { text: 'Form schema updated', time: '1d ago', color: '#7C3AED' },
                      { text: 'HR approved 5 employees', time: '2d ago', color: '#10B981' },
                    ].map((a, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ background: a.color }} />
                        <div>
                          <div className="text-xs" style={{ color: 'var(--text-primary)' }}>{a.text}</div>
                          <div className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{a.time}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'employees' && (
            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
              <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Employees — {client.clientName}
                </h3>
                <button
                  onClick={() => navigate(`/employees/new?clientId=${id}`)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                  style={{ background: '#4F46E5' }}
                >
                  <Plus size={13} /> Add Employee
                </button>
              </div>
              <table className="w-full">
                <thead>
                  <tr style={{ background: 'var(--border-color)', opacity: 0.6 }}>
                    {['Name', 'Designation', 'Join Date', 'Status', ''].map((h) => (
                      <th key={h} className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wide"
                        style={{ color: 'var(--text-secondary)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {clientEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                        No employees found for this client.
                      </td>
                    </tr>
                  ) : clientEmployees.map((emp, i) => {
                    const s = statusMap[emp.status] ?? statusMap['draft'];
                    return (
                      <tr key={emp.id} className="border-t hover:bg-black/5 transition-colors cursor-pointer" onClick={() => navigate(`/employees/${emp.id}`)} style={{ borderColor: 'var(--border-color)' }}>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                              style={{ background: `hsl(${i * 60}, 60%, 50%)` }}>
                              {emp.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </div>
                            <div>
                              <span className="text-sm font-medium block" style={{ color: 'var(--text-primary)' }}>{emp.fullName}</span>
                              {emp.unit && <span className="text-[10px] text-slate-400 block">{emp.unit}</span>}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>{emp.designation}</td>
                        <td className="px-5 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
                          {new Date(emp.joinDate).toLocaleDateString('en-IN')}
                        </td>
                        <td className="px-5 py-3">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize"
                            style={{ background: s.bg, color: s.text }}>
                            {emp.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <span className="text-xs font-medium" style={{ color: '#4F46E5' }}>View</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'portal-users' && (
            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
              <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <div>
                  <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    Client Portal Users — {client.clientName}
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    These users can log in to the Client Portal using these credentials.
                  </p>
                </div>
                <button
                  onClick={handleOpenCreate}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-all hover:opacity-90"
                  style={{ background: '#4F46E5' }}
                >
                  <Plus size={13} /> Add User
                </button>
              </div>

              {portalUsers.length === 0 ? (
                <div className="p-8 text-center">
                  <Shield size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--text-secondary)' }} />
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>No portal users created yet</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Create a login ID and password for the plant manager or supervisor to manage this client.</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr style={{ background: 'var(--border-color)', opacity: 0.6 }}>
                      {['Name', 'Email Address', 'Role', 'Password', 'Actions'].map((h) => (
                        <th key={h} className="text-left px-5 py-3 text-[11px] font-semibold uppercase tracking-wide"
                          style={{ color: 'var(--text-secondary)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {portalUsers.map((u) => {
                      const isShowingPwd = !!showPasswordMap[u.id];
                      return (
                        <tr key={u.id} className="border-t hover:bg-black/5 transition-colors" style={{ borderColor: 'var(--border-color)' }}>
                          <td className="px-5 py-3 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{u.name}</td>
                          <td className="px-5 py-3 text-sm font-mono" style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                          <td className="px-5 py-3 text-sm">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold"
                              style={{
                                background: u.role === 'Plant Manager' ? 'rgba(79,70,229,0.12)' : 'rgba(6,182,212,0.12)',
                                color: u.role === 'Plant Manager' ? '#4F46E5' : '#06B6D4'
                              }}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="font-mono" style={{ color: 'var(--text-primary)' }}>
                                {isShowingPwd ? u.password : '••••••••'}
                              </span>
                              <button
                                onClick={() => setShowPasswordMap(prev => ({ ...prev, [u.id]: !prev[u.id] }))}
                                className="p-1 rounded hover:bg-black/10 transition-colors"
                                style={{ color: 'var(--text-secondary)' }}
                                title={isShowingPwd ? "Hide Password" : "Show Password"}
                              >
                                {isShowingPwd ? <EyeOff size={13} /> : <Eye size={13} />}
                              </button>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-sm">
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => handleOpenEdit(u)}
                                className="text-xs font-semibold hover:underline"
                                style={{ color: '#4F46E5' }}
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => removeUser(u.id)}
                                className="text-xs font-semibold hover:underline flex items-center gap-0.5 animate-pulse"
                                style={{ color: '#EF4444' }}
                              >
                                <Trash2 size={11} /> Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === 'form-config' && (
            <div className="rounded-2xl p-6 flex flex-col items-center justify-center min-h-48 text-center"
              style={{ background: 'var(--bg-secondary)', border: '2px dashed var(--border-color)' }}>
              <Layers size={40} style={{ color: 'var(--text-secondary)', opacity: 0.4 }} />
              <h3 className="mt-3 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Dynamic Form Configuration
              </h3>
              <p className="text-xs mt-1 max-w-xs" style={{ color: 'var(--text-secondary)' }}>
                Configure client-specific employee fields — no code changes required. Add custom fields, mark them required, set field types.
              </p>
              <button
                onClick={() => navigate(`/clients/${id}/form-builder`)}
                className="mt-4 flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white"
                style={{ background: '#4F46E5' }}
              >
                <Settings2 size={14} /> Open Form Builder
              </button>
            </div>
          )}

          {activeTab === 'documents' && (
            <ClientDocumentManagement clientId={id!} />
          )}

          {activeTab === 'workflows' && client && (
            <ClientWorkflowsTab client={client} />
          )}

          {activeTab === 'settings' && <ClientSettingsTab client={client} onUpdate={setClient} />}
          </motion.div>
        </AnimatePresence>

        {/* Add / Edit Portal User Modal */}
        <AnimatePresence>
          {showModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="w-full max-w-md rounded-3xl overflow-hidden shadow-2xl relative"
                style={{ background: 'var(--bg-secondary)' }}
              >
                <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
                  <h3 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
                    {modalMode === 'edit' ? 'Edit User' : 'Add Portal User'}
                  </h3>
                  <button onClick={() => { setShowModal(false); setModalMode('create'); setSelectedUserId(null); setUserForm({ name: '', email: '', password: '', role: 'Plant Manager' }); }}
                    className="p-2 rounded-full hover:bg-black/5 transition-colors"
                  >
                    <X size={20} style={{ color: 'var(--text-secondary)' }} />
                  </button>
                </div>
                <form onSubmit={handleSaveUser}>
                  <div className="p-6 space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Full Name</label>
                      <input
                        required
                        value={userForm.name}
                        onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g. Arvinder Singh"
                        className="w-full px-3 py-2 rounded-xl text-sm"
                        style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Email Address (Username)</label>
                      <input
                        type="email"
                        required
                        value={userForm.email}
                    onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="e.g. arvinder.singh@cnh-portal.com"
                    className="w-full px-3 py-2 rounded-xl text-sm font-mono"
                    style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Password</label>
                  <input
                    type="text"
                    required
                    value={userForm.password}
                    onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="Choose a strong password"
                    className="w-full px-3 py-2 rounded-xl text-sm"
                    style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>User Role</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm(prev => ({ ...prev, role: e.target.value as any }))}
                    className="w-full px-3 py-2 rounded-xl text-sm"
                    style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    <option value="Plant Manager">Plant Manager</option>
                    <option value="Supervisor">Supervisor</option>
                    <option value="HR Coordinator">HR Coordinator</option>
                  </select>
                </div>

                <div className="flex gap-3 justify-end pt-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold border transition-colors hover:bg-black/5"
                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white transition-all hover:opacity-90"
                    style={{ background: '#4F46E5' }}
                  >
                    {modalMode === 'create' ? 'Create User' : 'Save Changes'}
                  </button>
                </div>
                  </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

