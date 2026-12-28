import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Database, Search, Filter, AlertTriangle, AlertCircle, Trash2, 
  Archive, Download, Check, ShieldAlert, Clock, X, FileText, CheckCircle
} from 'lucide-react';
import { api } from '@/services/api';
import { useUIStore } from '@/stores/uiStore';

export default function EmployeeDatabasePage() {
  const { addToast } = useUIStore();
  
  // Data State
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'INACTIVE' | 'RESIGNED' | 'TERMINATED' | 'ARCHIVED'>('ACTIVE');
  const [searchQuery, setSearchQuery] = useState('');
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  
  // Retention Setting
  const [retentionYears, setRetentionYears] = useState(7);
  
  // Modals & Action Wizard state
  const [wizardEmployee, setWizardEmployee] = useState<any>(null);
  const [wizardStep, setWizardStep] = useState(1);
  const [backupCompleted, setBackupCompleted] = useState(false);
  const [backupFileName, setBackupFileName] = useState('');
  const [deletionReason, setDeletionReason] = useState('');
  
  // Safety checks
  const [safetyChecked, setSafetyChecked] = useState({
    backupCreated: false,
    retentionSatisfied: false,
    undoneAware: false,
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [empRes, policyRes, auditRes] = await Promise.all([
        api.get('/super-admin/employees'),
        api.get('/super-admin/settings/retention'),
        api.get('/super-admin/deleted-audit-logs'),
      ]);
      
      setEmployees(empRes.data.data?.employees || []);
      setRetentionYears(policyRes.data.data?.retentionPeriodYears || 7);
      setAuditLogs(auditRes.data.data || []);
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Failed to load employee directory and retention logs', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleArchive = async (emp: any) => {
    if (!window.confirm(`Are you sure you want to archive ${emp.displayName}? This will soft-delete their companion login profile.`)) {
      return;
    }
    try {
      await api.post(`/super-admin/employees/${emp.id}/archive`);
      addToast({ title: 'Employee archived successfully', variant: 'success' });
      loadData();
    } catch (err: any) {
      addToast({ title: err.response?.data?.message || 'Failed to archive employee', variant: 'error' });
    }
  };

  // Check deletion eligibility
  const checkEligibility = (emp: any) => {
    // Cutoff: Exit date or updatedAt for inactive status
    const exitedDate = emp.deletedAt || emp.updatedAt;
    if (!exitedDate) return false;
    
    const cutoff = new Date();
    cutoff.setFullYear(cutoff.getFullYear() - retentionYears);
    return new Date(exitedDate) <= cutoff;
  };

  const handleDownloadBackup = async (emp: any) => {
    try {
      addToast({ title: 'Preparing backup package... Please wait', variant: 'default' });
      
      const response = await api.get(`/super-admin/employees/${emp.id}/backup`, {
        responseType: 'blob',
      });
      
      // Resolve file name from headers or default
      const defaultFileName = `backup_employee_${emp.employeeCode || emp.id}_${Date.now()}.zip`;
      setBackupFileName(defaultFileName);

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', defaultFileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      setBackupCompleted(true);
      setSafetyChecked(prev => ({ ...prev, backupCreated: true }));
      addToast({ title: 'Backup package downloaded successfully', variant: 'success' });
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Failed to compile and download backup package', variant: 'error' });
    }
  };

  const executeDeletion = async () => {
    if (!wizardEmployee) return;
    try {
      await api.delete(`/super-admin/employees/${wizardEmployee.id}`, {
        data: {
          reason: deletionReason,
          retentionPolicyApplied: `${retentionYears} Years Retention Policy`,
          backupFileName: backupFileName || `backup_employee_${wizardEmployee.employeeCode}.zip`
        }
      });
      
      addToast({ title: 'Employee record permanently removed from active database', variant: 'success' });
      setWizardEmployee(null);
      loadData();
    } catch (err: any) {
      addToast({ title: err.response?.data?.message || 'Failed to permanently delete record', variant: 'error' });
    }
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesTab = emp.status === activeTab;
    const matchesSearch = 
      !searchQuery ||
      emp.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (emp.employeeCode && emp.employeeCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (emp.department?.name && emp.department.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (emp.client?.name && emp.client.name.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesTab && matchesSearch;
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title text-slate-200">Employee Database Management</h1>
          <p className="page-subtitle text-slate-400">View corporate associates, audit soft-deleted accounts, and perform secure deletions</p>
        </div>
        <div className="flex gap-2">
          <span className="text-xs bg-slate-900 border border-slate-800 text-slate-400 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5">
            <Clock size={13} />
            Retention Period: {retentionYears} Years
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-850 flex gap-2">
        {(['ACTIVE', 'INACTIVE', 'RESIGNED', 'TERMINATED', 'ARCHIVED'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setSearchQuery('');
            }}
            className={`px-4 py-2 text-xs font-bold transition duration-200 border-b-2 -mb-[2px] ${
              activeTab === tab 
                ? 'border-indigo-600 text-indigo-400 font-semibold' 
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-3 text-slate-500" />
        <input
          type="text"
          placeholder={`Search ${activeTab.toLowerCase()} employees by name, code, dept, or client...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500 transition"
        />
      </div>

      {/* Table Grid */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Employee Name</th>
                <th>Email Address</th>
                <th>Department</th>
                <th>Client Assignment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-24 text-center text-slate-400 text-xs">
                    <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600 inline-block mr-2" />
                    Fetching employee records...
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-500 italic text-xs">
                    No records found under this status tab.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const eligible = checkEligibility(emp);
                  return (
                    <tr key={emp.id}>
                    <td className="text-xs font-mono font-bold text-slate-400">
                      <div>
                        <span className="text-indigo-400 block" title="System Identifier">HRIS: {emp.hrisEmployeeCode || '—'}</span>
                        <span className="text-slate-500 block text-[10px]" title="Client/Legacy Code">Ext: {emp.employeeCode || '—'}</span>
                      </div>
                    </td>
                      <td>
                        <span className="text-xs font-semibold text-slate-200 block">{emp.displayName}</span>
                        <span className="text-[10px] text-slate-500 mt-0.5">{emp.designation?.name || 'Associate'}</span>
                      </td>
                      <td className="text-xs text-slate-400 font-mono">{emp.email}</td>
                      <td className="text-xs text-slate-300">{emp.department?.name || '—'}</td>
                      <td className="text-xs text-slate-300">
                        {emp.client ? (
                          <span className="text-indigo-400 font-semibold">{emp.client.name}</span>
                        ) : (
                          <span className="text-slate-500 italic">Internal</span>
                        )}
                      </td>
                      <td>
                        <span className="text-[9px] bg-slate-950 border border-slate-800 text-slate-400 px-2 py-0.5 rounded font-bold uppercase">
                          {emp.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          {emp.status !== 'ARCHIVED' && emp.status !== 'TERMINATED' && emp.status !== 'RESIGNED' ? (
                            <button
                              onClick={() => handleArchive(emp)}
                              className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition"
                            >
                              <Archive size={11} />
                              Archive
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setWizardEmployee(emp);
                                setWizardStep(1);
                                setBackupCompleted(false);
                                setDeletionReason('');
                                setSafetyChecked({
                                  backupCreated: false,
                                  retentionSatisfied: eligible,
                                  undoneAware: false,
                                });
                              }}
                              className={`text-[10px] px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition border ${
                                eligible 
                                  ? 'bg-red-950/20 text-red-400 hover:bg-red-950/40 border-red-900/30' 
                                  : 'bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed'
                              }`}
                            >
                              <Trash2 size={11} />
                              Delete Lifecycle
                            </button>
                          )}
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

      {/* Permanently Deletion Audit Log History */}
      <div className="glass-card mt-4 overflow-hidden">
        <div className="p-4 border-b border-slate-850 bg-slate-950/20 flex items-center gap-2">
          <ShieldAlert className="text-indigo-400" size={16} />
          <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Permanent Deletion Audit Register</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Target Employee ID</th>
                <th>Employee Name</th>
                <th>Deleted By</th>
                <th>Deletion Date</th>
                <th>Backup Filename</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-600 italic text-[11px]">
                    No permanent deletion audit logs recorded in database.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-transparent">
                    <td className="text-[11px] font-mono text-slate-400">{log.deletedEmployeeId}</td>
                    <td className="text-xs font-bold text-slate-200">{log.employeeName}</td>
                    <td className="text-xs text-slate-400 font-mono">{log.deletedByEmail}</td>
                    <td className="text-xs text-slate-500">
                      {new Date(log.deletionDate).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="text-[11px] text-indigo-400 font-mono flex items-center gap-1">
                      <FileText size={11} />
                      {log.backupFileName}
                    </td>
                    <td className="text-xs text-slate-400 max-w-xs truncate italic" title={log.reasonForDeletion}>
                      {log.reasonForDeletion}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DELETION LIFE-CYCLE WIZARD MODAL */}
      <AnimatePresence>
        {wizardEmployee && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-5 border-b border-slate-850 flex justify-between items-center bg-slate-950/40">
                <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <AlertTriangle className="text-red-400 shrink-0" size={16} />
                  Lifecycle Deletion: {wizardEmployee.displayName}
                </h3>
                <button onClick={() => setWizardEmployee(null)} className="text-slate-400 hover:text-slate-200">
                  <X size={16} />
                </button>
              </div>

              {/* Steps indicator */}
              <div className="grid grid-cols-3 text-center border-b border-slate-855 bg-slate-950/10 py-3 text-[10px] font-bold">
                {[1, 2, 3].map(step => (
                  <div key={step} className="flex justify-center items-center gap-1.5">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] ${
                      wizardStep === step ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-500'
                    }`}>
                      {step}
                    </span>
                    <span className={wizardStep === step ? 'text-red-400' : 'text-slate-500'}>
                      {step === 1 ? 'Retention Check' : step === 2 ? 'Mandatory Backup' : 'Confirmation'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-6 space-y-4">
                {wizardStep === 1 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-200">Step 1: Verify Policy Compliance</h4>
                    <p className="text-xs text-slate-400">
                      The enterprise retention policy dictates that employee data is eligible for permanent removal only after <b>{retentionYears} years</b> post resignation/termination.
                    </p>
                    
                    <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">Employment Status:</span>
                        <span className="font-semibold text-slate-200">{wizardEmployee.status}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">Exit / Soft-Delete Date:</span>
                        <span className="font-semibold text-slate-200">
                          {wizardEmployee.deletedAt ? new Date(wizardEmployee.deletedAt).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">Retention Satisfied:</span>
                        <span className={`font-bold flex items-center gap-1 ${
                          safetyChecked.retentionSatisfied ? 'text-emerald-400' : 'text-red-400'
                        }`}>
                          {safetyChecked.retentionSatisfied ? <CheckCircle size={12} /> : <AlertTriangle size={12} />}
                          {safetyChecked.retentionSatisfied ? 'Yes, Compliant' : 'No, Too Early'}
                        </span>
                      </div>
                    </div>

                    {!safetyChecked.retentionSatisfied && (
                      <div className="p-3 bg-red-950/20 border border-red-900/40 rounded-xl flex gap-2">
                        <AlertCircle className="text-red-400 shrink-0 mt-0.5" size={14} />
                        <p className="text-[10px] text-red-300">
                          <b>Safety Lock</b>: This record has not satisfied the full retention period. Permanent deletion should be halted unless urgent business/legal reason applies.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {wizardStep === 2 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-200">Step 2: Generate & Download Backup Package</h4>
                    <p className="text-xs text-slate-400">
                      Before proceeding, you must generate a complete offline archive. This package compiles all DB columns, attendance lists, payroll details, and files (Aadhaar, Photo, Certificates).
                    </p>

                    <div className="flex flex-col items-center justify-center p-6 bg-slate-950 border border-slate-850 rounded-xl gap-3">
                      <Download className={backupCompleted ? 'text-emerald-400' : 'text-indigo-400 animate-bounce'} size={32} />
                      <button
                        type="button"
                        onClick={() => handleDownloadBackup(wizardEmployee)}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-6 rounded-xl text-xs transition duration-200"
                      >
                        Download Backup ZIP
                      </button>
                      {backupCompleted && (
                        <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                          <Check size={12} />
                          Backup package saved: {backupFileName.slice(0, 30)}...
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {wizardStep === 3 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-200">Step 3: Verification & Safety Sign-off</h4>
                    
                    <div className="p-3.5 bg-red-950/20 border border-red-900/40 rounded-xl space-y-2">
                      <h5 className="text-xs font-bold text-red-400">Confirm Deletion Safeguards</h5>
                      <div className="space-y-2.5">
                        <label className="flex items-start gap-2.5 cursor-pointer text-[11px] text-slate-300 select-none">
                          <input
                            type="checkbox"
                            checked={safetyChecked.backupCreated}
                            onChange={(e) => setSafetyChecked({ ...safetyChecked, backupCreated: e.target.checked })}
                            disabled={!backupCompleted}
                            className="mt-0.5"
                          />
                          <span>Confirm offline backup ZIP has been downloaded and verified.</span>
                        </label>
                        <label className="flex items-start gap-2.5 cursor-pointer text-[11px] text-slate-300 select-none">
                          <input
                            type="checkbox"
                            checked={safetyChecked.retentionSatisfied}
                            onChange={(e) => setSafetyChecked({ ...safetyChecked, retentionSatisfied: e.target.checked })}
                            className="mt-0.5"
                          />
                          <span>Confirm that retention period has been satisfied.</span>
                        </label>
                        <label className="flex items-start gap-2.5 cursor-pointer text-[11px] text-slate-300 select-none">
                          <input
                            type="checkbox"
                            checked={safetyChecked.undoneAware}
                            onChange={(e) => setSafetyChecked({ ...safetyChecked, undoneAware: e.target.checked })}
                            className="mt-0.5"
                          />
                          <span>Understand this action is irreversible and permanently destroys database keys.</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Reason for Deletion *</label>
                      <textarea
                        rows={2}
                        placeholder="Explain reason (e.g., Retention expired, legal compliance)..."
                        value={deletionReason}
                        onChange={(e) => setDeletionReason(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-5 border-t border-slate-850 bg-slate-955/40 flex justify-between items-center">
                {wizardStep > 1 ? (
                  <button
                    onClick={() => setWizardStep(wizardStep - 1)}
                    className="border border-slate-800 hover:bg-slate-800 text-slate-300 font-bold py-2 px-4 rounded-xl text-xs transition"
                  >
                    Previous
                  </button>
                ) : (
                  <div />
                )}
                
                {wizardStep < 3 ? (
                  <button
                    onClick={() => setWizardStep(wizardStep + 1)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-xl text-xs transition"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    onClick={executeDeletion}
                    disabled={!safetyChecked.backupCreated || !safetyChecked.retentionSatisfied || !safetyChecked.undoneAware || !deletionReason}
                    className="bg-red-600 hover:bg-red-500 text-white disabled:opacity-50 font-bold py-2 px-4 rounded-xl text-xs transition"
                  >
                    Permanently Delete Profile
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
