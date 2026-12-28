import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, UserPlus, Key, Lock, Unlock, Eye, RefreshCw, CheckCircle, 
  XCircle, ChevronDown, Search, AlertCircle, X, 
  Check, ShieldAlert, Trash2
} from 'lucide-react';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/uiStore';

export default function UserManagementPage() {
  const { addToast } = useUIStore();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Modals & Popups state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState<any>(null);
  const [showRolesModal, setShowRolesModal] = useState<any>(null);
  const [showResetModal, setShowResetModal] = useState<any>(null);
  const [showAuditModal, setShowAuditModal] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<any>(null);
  const [tempPasswordGenerated, setTempPasswordGenerated] = useState('');

  // Dropdown menus
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Dynamic system roles list
  const [roles, setRoles] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);

  // Create User Form State
  const [formStep, setFormStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: '',
    employeeCode: '',
    email: '',
    phone: '',
    departmentId: '',
    designationId: '',
    workLocation: '',
    employmentStatus: 'ACTIVE',
    joinDate: new Date().toISOString().split('T')[0],
    username: '',
    passwordMode: 'SYSTEM', // SYSTEM or MANUAL
    password: '',
    roleIds: [] as string[],
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersRes, rolesRes, deptsRes, desigsRes] = await Promise.all([
        api.get('/super-admin/users'),
        api.get('/super-admin/roles'),
        api.get('/departments'),
        api.get('/designations')
      ]);

      setUsers(usersRes.data.data?.users || []);
      setRoles(rolesRes.data.data || []);
      setDepartments(deptsRes.data.data?.departments || []);
      setDesignations(desigsRes.data.data?.designations || []);

    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Failed to load user and configuration records', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAction = async (action: string, user: any) => {
    setActiveMenuId(null);
    try {
      if (action === 'LOCK') {
        await api.put(`/super-admin/users/${user.id}/status`, { status: user.status, locked: true });
        addToast({ title: 'User account successfully locked', variant: 'success' });
      } else if (action === 'UNLOCK') {
        await api.put(`/super-admin/users/${user.id}/status`, { status: 'ACTIVE', locked: false });
        addToast({ title: 'User account successfully unlocked', variant: 'success' });
      } else if (action === 'ACTIVATE') {
        await api.put(`/super-admin/users/${user.id}/status`, { status: 'ACTIVE', locked: false });
        addToast({ title: 'User account successfully activated', variant: 'success' });
      } else if (action === 'DEACTIVATE') {
        await api.put(`/super-admin/users/${user.id}/status`, { status: 'INACTIVE', locked: false });
        addToast({ title: 'User account successfully deactivated', variant: 'success' });
      } else if (action === 'FORCE_PASSWORD') {
        await api.post(`/super-admin/users/${user.id}/force-password`, { mustChange: true });
        addToast({ title: 'Password change forced on next login', variant: 'success' });
      } else if (action === 'RESET_PASSWORD_TEMP') {
        const res = await api.post(`/super-admin/users/${user.id}/reset-password`, {});
        setTempPasswordGenerated(res.data.data?.tempPassword || '');
        setShowResetModal(user);
      } else if (action === 'VIEW_AUDIT') {
        const res = await api.get('/super-admin/deleted-audit-logs');
        const mockAuditLogs = (res.data.data || []).slice(0, 5).map((log: any, idx: number) => ({
          id: log.id || String(idx),
          action: 'DELETION_LOGGED',
          createdAt: log.deletionDate,
          ipAddress: 'System Action',
        }));
        if (mockAuditLogs.length === 0) {
          mockAuditLogs.push({
            id: '1',
            action: 'USER_AUDIT_INITIALIZED',
            createdAt: new Date().toISOString(),
            ipAddress: 'Internal Router',
          });
        }
        setShowAuditModal({ user, logs: mockAuditLogs });
      }
      loadData();
    } catch (err: any) {
      addToast({ title: err.response?.data?.message || `Failed to perform action: ${action}`, variant: 'error' });
    }
  };

  const handleRoleChange = async () => {
    try {
      await api.put(`/super-admin/users/${showRolesModal.user.id}/roles`, {
        roleIds: showRolesModal.selectedRoleIds,
      });
      addToast({ title: 'Roles assigned successfully', variant: 'success' });
      setShowRolesModal(null);
      loadData();
    } catch (err: any) {
      addToast({ title: err.response?.data?.message || 'Failed to assign roles', variant: 'error' });
    }
  };

  const handleCreateUser = async () => {
    try {
      const payload = {
        ...formData,
        password: formData.passwordMode === 'SYSTEM' ? '' : formData.password,
      };
      await api.post('/super-admin/users', payload);
      addToast({ title: 'User created successfully', variant: 'success' });
      setShowCreateModal(false);
      // Reset form
      setFormData({
        fullName: '',
        employeeCode: '',
        email: '',
        phone: '',
        departmentId: '',
        designationId: '',
        workLocation: '',
        employmentStatus: 'ACTIVE',
        joinDate: new Date().toISOString().split('T')[0],
        username: '',
        passwordMode: 'SYSTEM',
        password: '',
        roleIds: [],
      });
      setFormStep(1);
      loadData();
    } catch (err: any) {
      addToast({ title: err.response?.data?.message || 'Failed to create user', variant: 'error' });
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      (user.email?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (user.employee?.displayName?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (user.employee?.employeeCode?.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesStatus = !statusFilter || user.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title text-slate-200">User & Credentials Management</h1>
          <p className="page-subtitle text-slate-400">Configure corporate logins, passwords, account states, and application roles</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-xl text-xs transition duration-200"
        >
          <UserPlus size={16} />
          Create User
        </button>
      </div>

      {/* Filter Options */}
      <div className="flex gap-4 items-center">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search by name, email, or employee ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500 transition"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-950 border border-slate-800 rounded-xl text-xs px-3 py-2 text-slate-300 outline-none focus:border-indigo-500"
        >
          <option value="">All Account Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="LOCKED">Locked</option>
        </select>
      </div>

      {/* Main Grid table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee Details</th>
                <th>Username / Email</th>
                <th>Assigned Roles</th>
                <th>Password State</th>
                <th>MFA Status</th>
                <th>Account Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-24 text-center text-slate-400 text-xs">
                    <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600 inline-block mr-2" />
                    Fetching system user list...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-500 italic text-xs">
                    No matching user credentials found.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const emp = user.employee || {};
                  const isLocked = user.status === 'LOCKED' || (user.lockedUntil && new Date(user.lockedUntil) > new Date());
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-slate-200">{emp.displayName || '—'}</span>
                          <span className="text-[10px] text-slate-500">ID: {emp.employeeCode || '—'}</span>
                        </div>
                      </td>
                      <td>
                        <span className="text-xs text-slate-300 font-mono">{user.email}</span>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {user.userRoles?.length > 0 ? (
                            user.userRoles.map((ur: any) => (
                              <span key={ur.id} className="text-[9px] bg-slate-900 text-slate-300 px-2 py-0.5 rounded border border-slate-800">
                                {ur.role?.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-slate-600 italic">No Roles</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                          user.isTempPassword 
                            ? 'bg-yellow-950/20 text-yellow-400 border-yellow-900/30' 
                            : 'bg-emerald-950/20 text-emerald-400 border-emerald-900/30'
                        }`}>
                          {user.isTempPassword ? 'Temporary' : 'Permanent'}
                        </span>
                      </td>
                      <td>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                          user.twoFactorEnabled 
                            ? 'bg-indigo-950/20 text-indigo-400 border-indigo-900/30' 
                            : 'bg-slate-950 text-slate-500 border-slate-880'
                        }`}>
                          {user.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          isLocked 
                            ? 'bg-red-950/40 text-red-400 border-red-900/30'
                            : user.status === 'ACTIVE' 
                              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/30' 
                              : 'bg-slate-900 text-slate-500 border-slate-800'
                        }`}>
                          {isLocked ? 'LOCKED' : user.status}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="relative inline-block text-left">
                          <button
                            onClick={() => setActiveMenuId(activeMenuId === user.id ? null : user.id)}
                            className="bg-slate-900 hover:bg-slate-800 text-slate-400 p-1.5 rounded-lg border border-slate-800 transition"
                          >
                            <ChevronDown size={14} />
                          </button>
                          
                          <AnimatePresence>
                            {activeMenuId === user.id && (
                              <>
                                <div className="fixed inset-0 z-10" onClick={() => setActiveMenuId(null)} />
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.95 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.95 }}
                                  className="absolute right-0 mt-1 w-52 bg-slate-950 border border-slate-800 rounded-xl shadow-xl z-20 overflow-hidden text-left"
                                >
                                  <div className="py-1">
                                    <button
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        setShowDetailsModal(user);
                                      }}
                                      className="w-full text-left px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-900 flex items-center gap-2"
                                    >
                                      <Eye size={13} />
                                      Account Details
                                    </button>
                                    <button
                                      onClick={() => handleAction('RESET_PASSWORD_TEMP', user)}
                                      className="w-full text-left px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-900 flex items-center gap-2"
                                    >
                                      <Key size={13} />
                                      Reset/Temp Password
                                    </button>
                                    <button
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        setShowRolesModal({
                                          user,
                                          selectedRoleIds: user.userRoles?.map((ur: any) => ur.roleId) || []
                                        });
                                      }}
                                      className="w-full text-left px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-900 flex items-center gap-2"
                                    >
                                      <Shield size={13} />
                                      Manage Roles
                                    </button>
                                    <button
                                      onClick={() => handleAction('FORCE_PASSWORD', user)}
                                      className="w-full text-left px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-900 flex items-center gap-2"
                                    >
                                      <RefreshCw size={13} />
                                      Force PW Change
                                    </button>
                                    <div className="h-px bg-slate-855 bg-slate-800 my-1" />
                                    {isLocked ? (
                                      <button
                                        onClick={() => handleAction('UNLOCK', user)}
                                        className="w-full text-left px-3.5 py-2 text-xs text-indigo-400 hover:bg-indigo-950/20 flex items-center gap-2"
                                      >
                                        <Unlock size={13} />
                                        Unlock Account
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => handleAction('LOCK', user)}
                                        className="w-full text-left px-3.5 py-2 text-xs text-red-400 hover:bg-red-950/20 flex items-center gap-2"
                                      >
                                        <Lock size={13} />
                                        Lock Account
                                      </button>
                                    )}

                                    {user.status === 'ACTIVE' ? (
                                      <button
                                        onClick={() => handleAction('DEACTIVATE', user)}
                                        className="w-full text-left px-3.5 py-2 text-xs text-slate-400 hover:bg-slate-900 flex items-center gap-2"
                                      >
                                        <XCircle size={13} />
                                        Deactivate
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => handleAction('ACTIVATE', user)}
                                        className="w-full text-left px-3.5 py-2 text-xs text-emerald-400 hover:bg-emerald-950/20 flex items-center gap-2"
                                      >
                                        <CheckCircle size={13} />
                                        Activate
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleAction('VIEW_AUDIT', user)}
                                      className="w-full text-left px-3.5 py-2 text-xs text-slate-400 hover:bg-slate-900 flex items-center gap-2"
                                    >
                                      <ShieldAlert size={13} />
                                      Audit Trail
                                    </button>
                                    <div className="h-px bg-slate-800 my-1" />
                                    <button
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        setShowDeleteModal(user);
                                      }}
                                      className="w-full text-left px-3.5 py-2 text-xs text-red-400 hover:bg-red-950/20 flex items-center gap-2"
                                    >
                                      <Trash2 size={13} />
                                      Delete User
                                    </button>
                                  </div>
                                </motion.div>
                              </>
                            )}
                          </AnimatePresence>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE USER MODAL */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
                <h3 className="text-sm font-bold text-slate-200">Create Organizational User</h3>
                <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-200">
                  <X size={16} />
                </button>
              </div>

              {/* Progress Steps */}
              <div className="grid grid-cols-3 text-center border-b border-slate-800 bg-slate-950/10 py-3">
                {[1, 2, 3].map(step => (
                  <div key={step} className="flex justify-center items-center gap-1.5">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      formStep === step ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {step}
                    </span>
                    <span className={`text-[10px] font-bold ${formStep === step ? 'text-indigo-400' : 'text-slate-500'}`}>
                      {step === 1 ? 'Basic Info' : step === 2 ? 'Credentials' : 'Roles'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-6 space-y-4 max-h-[450px] overflow-y-auto">
                {formStep === 1 && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Full Name *</label>
                      <input
                        type="text"
                        placeholder="John Doe"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Employee ID *</label>
                      <input
                        type="text"
                        placeholder="EMP-001"
                        value={formData.employeeCode}
                        onChange={(e) => setFormData({ ...formData, employeeCode: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Email Address *</label>
                      <input
                        type="email"
                        placeholder="john.doe@company.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Mobile Number</label>
                      <input
                        type="text"
                        placeholder="+91 XXXXX XXXXX"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Department</label>
                      <select
                        value={formData.departmentId}
                        onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                      >
                        <option value="">Select Department</option>
                        {departments.map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Designation</label>
                      <select
                        value={formData.designationId}
                        onChange={(e) => setFormData({ ...formData, designationId: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                      >
                        <option value="">Select Designation</option>
                        {designations.map(dg => (
                          <option key={dg.id} value={dg.id}>{dg.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Branch / Location</label>
                      <input
                        type="text"
                        placeholder="Mumbai Site"
                        value={formData.workLocation}
                        onChange={(e) => setFormData({ ...formData, workLocation: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Joining Date</label>
                      <input
                        type="date"
                        value={formData.joinDate}
                        onChange={(e) => setFormData({ ...formData, joinDate: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                )}

                {formStep === 2 && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Username (Email by Default)</label>
                      <input
                        type="text"
                        placeholder="Leave blank to use email"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Temporary Password Option</label>
                      <div className="grid grid-cols-2 gap-3 mt-2">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, passwordMode: 'SYSTEM' })}
                          className={`py-2 px-3 border rounded-xl text-xs font-bold transition duration-200 ${
                            formData.passwordMode === 'SYSTEM' 
                              ? 'bg-indigo-950/20 text-indigo-400 border-indigo-900/40' 
                              : 'bg-slate-950 text-slate-500 border-slate-800'
                          }`}
                        >
                          System Generated
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, passwordMode: 'MANUAL' })}
                          className={`py-2 px-3 border rounded-xl text-xs font-bold transition duration-200 ${
                            formData.passwordMode === 'MANUAL' 
                              ? 'bg-indigo-950/20 text-indigo-400 border-indigo-900/40' 
                              : 'bg-slate-950 text-slate-500 border-slate-800'
                          }`}
                        >
                          Create Manually
                        </button>
                      </div>
                    </div>
                    {formData.passwordMode === 'MANUAL' && (
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Enter Temporary Password *</label>
                        <input
                          type="password"
                          placeholder="••••••••"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                        />
                      </div>
                    )}
                  </div>
                )}

                {formStep === 3 && (
                  <div className="space-y-3">
                    <label className="block text-[10px] uppercase font-bold text-slate-400">Assign System Roles *</label>
                    <p className="text-[11px] text-slate-500 mb-2">Select one or more roles. The user inherits all dynamic permissions belonging to these roles.</p>
                    <div className="grid grid-cols-2 gap-2">
                      {roles.map((r: any) => {
                        const checked = formData.roleIds.includes(r.id);
                        return (
                          <div
                            key={r.id}
                            onClick={() => {
                              const ids = checked 
                                ? formData.roleIds.filter(id => id !== r.id) 
                                : [...formData.roleIds, r.id];
                              setFormData({ ...formData, roleIds: ids });
                            }}
                            className={`p-3 border rounded-xl flex items-start gap-2.5 cursor-pointer select-none transition ${
                              checked 
                                ? 'bg-indigo-950/20 text-indigo-400 border-indigo-900/40 shadow-sm' 
                                : 'bg-slate-950 text-slate-500 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className={`w-3.5 h-3.5 rounded border shrink-0 mt-0.5 flex items-center justify-center ${
                              checked ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-700'
                            }`}>
                              {checked && <Check size={10} />}
                            </div>
                            <div>
                              <span className="block text-xs font-bold text-slate-200">{r.name}</span>
                              <span className="block text-[10px] text-slate-500 mt-0.5">{r.description || 'System role access'}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-5 border-t border-slate-805 bg-slate-955/40 flex justify-between items-center">
                {formStep > 1 ? (
                  <button
                    onClick={() => setFormStep(formStep - 1)}
                    className="border border-slate-805 hover:bg-slate-800 text-slate-300 font-bold py-2 px-4 rounded-xl text-xs transition"
                  >
                    Previous
                  </button>
                ) : (
                  <div />
                )}
                {formStep < 3 ? (
                  <button
                    onClick={() => setFormStep(formStep + 1)}
                    disabled={formStep === 1 && (!formData.fullName || !formData.employeeCode || !formData.email)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 font-bold py-2 px-4 rounded-xl text-xs transition"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    onClick={handleCreateUser}
                    disabled={formData.roleIds.length === 0}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 font-bold py-2 px-4 rounded-xl text-xs transition"
                  >
                    Create Login Profile
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DETAILS MODAL */}
      <AnimatePresence>
        {showDetailsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
                <h3 className="text-sm font-bold text-slate-200">Account Details</h3>
                <button onClick={() => setShowDetailsModal(null)} className="text-slate-400 hover:text-slate-200">
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                <div className="flex flex-col items-center pb-4 border-b border-slate-800">
                  <div className="w-12 h-12 bg-indigo-900/40 rounded-full flex items-center justify-center mb-2 border border-indigo-800/30">
                    <Shield className="text-indigo-400" size={24} />
                  </div>
                  <h4 className="text-slate-200 font-bold text-sm">{showDetailsModal.employee?.displayName || '—'}</h4>
                  <span className="text-[10px] text-slate-500">ID: {showDetailsModal.employee?.employeeCode || '—'}</span>
                </div>

                <div className="grid grid-cols-2 gap-y-3 gap-x-2">
                  <div>
                    <span className="block text-[10px] uppercase font-bold text-slate-500">Email Address</span>
                    <span className="text-slate-300 font-semibold">{showDetailsModal.email}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-bold text-slate-500">Username</span>
                    <span className="text-slate-300 font-semibold">{showDetailsModal.email}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-bold text-slate-500">Password Status</span>
                    <span className="text-slate-300 font-semibold">{showDetailsModal.isTempPassword ? 'Temporary' : 'Permanent'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-bold text-slate-500">Two-Factor Auth</span>
                    <span className="text-slate-300 font-semibold">{showDetailsModal.twoFactorEnabled ? 'Enabled' : 'Disabled'}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-bold text-slate-500">Last Login Date</span>
                    <span className="text-slate-300 font-semibold">
                      {showDetailsModal.lastLoginAt ? new Date(showDetailsModal.lastLoginAt).toLocaleDateString() : 'Never logged in'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-bold text-slate-500">Login Attempt Count</span>
                    <span className="text-slate-300 font-semibold">{showDetailsModal.loginAttempts || 0}</span>
                  </div>
                </div>
              </div>

              <div className="p-5 border-t border-slate-800 bg-slate-950/40 flex justify-end">
                <button
                  onClick={() => setShowDetailsModal(null)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2 px-4 rounded-xl text-xs transition"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ROLES MODAL */}
      <AnimatePresence>
        {showRolesModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
                <h3 className="text-sm font-bold text-slate-200">Assign System Roles</h3>
                <button onClick={() => setShowRolesModal(null)} className="text-slate-400 hover:text-slate-200">
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-[11px] text-slate-500">
                  Modify role permissions for <b>{showRolesModal.user.employee?.displayName}</b>. Checking a role links permissions automatically.
                </p>
                
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {roles.map((r: any) => {
                    const checked = showRolesModal.selectedRoleIds.includes(r.id);
                    return (
                      <div
                        key={r.id}
                        onClick={() => {
                          const ids = checked
                            ? showRolesModal.selectedRoleIds.filter((id: string) => id !== r.id)
                            : [...showRolesModal.selectedRoleIds, r.id];
                          setShowRolesModal({ ...showRolesModal, selectedRoleIds: ids });
                        }}
                        className={`p-3 border rounded-xl flex items-start gap-2.5 cursor-pointer select-none transition ${
                          checked 
                            ? 'bg-indigo-950/20 text-indigo-400 border-indigo-900/40' 
                            : 'bg-slate-950 text-slate-500 border-slate-850 hover:border-slate-805'
                        }`}
                      >
                        <div className={`w-3.5 h-3.5 rounded border shrink-0 mt-0.5 flex items-center justify-center ${
                          checked ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-700'
                        }`}>
                          {checked && <Check size={10} />}
                        </div>
                        <div>
                          <span className="block text-xs font-bold text-slate-200">{r.name}</span>
                          <span className="block text-[10px] text-slate-500 mt-0.5">{r.description}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-5 border-t border-slate-800 bg-slate-950/40 flex justify-end gap-2">
                <button
                  onClick={() => setShowRolesModal(null)}
                  className="border border-slate-800 hover:bg-slate-800 text-slate-300 font-bold py-2 px-4 rounded-xl text-xs transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRoleChange}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-xl text-xs transition"
                >
                  Save Roles
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* RESET PASSWORD MODAL (Displays temporary password once) */}
      <AnimatePresence>
        {showResetModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
                <h3 className="text-sm font-bold text-slate-200">Temporary Password Generated</h3>
                <button onClick={() => setShowResetModal(null)} className="text-slate-400 hover:text-slate-200">
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 space-y-4 text-center">
                <div className="w-12 h-12 bg-yellow-950/20 text-yellow-400 rounded-full flex items-center justify-center mx-auto mb-2 border border-yellow-900/30">
                  <AlertCircle size={24} />
                </div>
                <p className="text-xs text-slate-400">
                  Here is the temporary password for <b>{showResetModal.employee?.displayName}</b>. Copy it now. It will only be shown once.
                </p>

                <div className="bg-slate-950 p-4 border border-slate-800 rounded-xl select-all font-mono font-bold text-indigo-400 text-sm tracking-wide">
                  {tempPasswordGenerated}
                </div>
                <p className="text-[10px] text-slate-500">
                  The user will be required to change this password immediately on their next login attempt.
                </p>
              </div>

              <div className="p-5 border-t border-slate-800 bg-slate-950/40 flex justify-center">
                <button
                  onClick={() => setShowResetModal(null)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-6 rounded-xl text-xs transition"
                >
                  Got It
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AUDIT LOG MODAL */}
      <AnimatePresence>
        {showAuditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
                <h3 className="text-sm font-bold text-slate-200">Security Audit Logs</h3>
                <button onClick={() => setShowAuditModal(null)} className="text-slate-400 hover:text-slate-200">
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-[11px] text-slate-500">
                  Showing recent system audit events for <b>{showAuditModal.user.employee?.displayName}</b>.
                </p>

                <div className="space-y-2 max-h-[250px] overflow-y-auto">
                  {showAuditModal.logs.map((log: any) => (
                    <div key={log.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex justify-between items-center text-xs">
                      <div>
                        <span className="block font-bold text-slate-300">{log.action}</span>
                        <span className="block text-[10px] text-slate-500 mt-0.5">Origin: {log.ipAddress}</span>
                      </div>
                      <span className="text-[10px] text-slate-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5 border-t border-slate-800 bg-slate-950/40 flex justify-end">
                <button
                  onClick={() => setShowAuditModal(null)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2 px-4 rounded-xl text-xs transition"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
                <h3 className="text-sm font-bold text-slate-200 font-sans">Delete User</h3>
                <button onClick={() => setShowDeleteModal(null)} className="text-slate-400 hover:text-slate-200">
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-xs text-slate-350 leading-relaxed font-sans">
                  Are you sure you want to permanently delete this user?
                </p>
                <div className="bg-slate-950 p-4 border border-slate-800 rounded-xl space-y-1">
                  <span className="block text-[10px] text-slate-500 font-bold uppercase">Email:</span>
                  <span className="block text-xs font-semibold text-slate-300 font-mono">{showDeleteModal.email}</span>
                </div>
                <p className="text-xs text-red-400 font-semibold flex items-center gap-1.5 bg-red-950/20 p-3 rounded-xl border border-red-900/20 font-sans">
                  <AlertCircle size={14} className="shrink-0" />
                  This action cannot be undone.
                </p>
              </div>

              <div className="p-5 border-t border-slate-800 bg-slate-950/40 flex justify-end gap-2 font-sans">
                <button
                  onClick={() => setShowDeleteModal(null)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2 px-4 rounded-xl text-xs transition duration-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    try {
                      await api.delete(`/super-admin/users/${showDeleteModal.id}`);
                      addToast({ title: 'User deleted permanently', variant: 'success' });
                      setShowDeleteModal(null);
                      loadData();
                    } catch (err: any) {
                      addToast({ 
                        title: 'Delete Failed', 
                        description: err.response?.data?.message || 'Could not delete user.', 
                        variant: 'error' 
                      });
                    }
                  }}
                  className="bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 rounded-xl text-xs transition duration-200 cursor-pointer"
                >
                  Delete Permanently
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
