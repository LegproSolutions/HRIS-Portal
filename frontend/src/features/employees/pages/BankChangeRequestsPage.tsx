import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  RefreshCw, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  ArrowRight,
  FileText,
  Loader2,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';

export default function BankChangeRequestsPage() {
  const { token } = useAuthStore();
  const { addToast } = useUIStore();

  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [remarks, setRemarks] = useState('');
  const [actioning, setActioning] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [searchEmployee, setSearchEmployee] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Dropdown lists
  const [clients, setClients] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);

  useEffect(() => {
    fetchRequests();
    fetchFilterOptions();
  }, [statusFilter, clientFilter, departmentFilter, startDate, endDate, searchEmployee]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      let url = '/api/profile/update-requests';
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (clientFilter) params.append('clientId', clientFilter);
      if (departmentFilter) params.append('departmentId', departmentFilter);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (params.toString()) url += `?${params.toString()}`;
      
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const json = await res.json();
        let list = Array.isArray(json?.data?.data)
          ? json.data.data
          : Array.isArray(json?.data)
          ? json.data
          : [];
        
        // Multi-filter matching
        list = list.filter((r: any) => {
          // Status filter
          if (statusFilter && r.status !== statusFilter) return false;

          // Client filter
          if (clientFilter && r.employee?.clientId !== clientFilter && r.employee?.client?.id !== clientFilter && r.employee?.client?.clientName !== clientFilter) return false;

          // Department filter
          if (departmentFilter && r.employee?.departmentId !== departmentFilter && r.employee?.department?.id !== departmentFilter && r.employee?.department?.name !== departmentFilter) return false;

          // Search Employee (Name or Code)
          if (searchEmployee) {
            const term = searchEmployee.toLowerCase();
            const fullName = `${r.employee?.firstName || ''} ${r.employee?.lastName || ''}`.toLowerCase();
            const code = (r.employee?.employeeCode || '').toLowerCase();
            const hrisCode = (r.employee?.hrisEmployeeCode || '').toLowerCase();
            if (!fullName.includes(term) && !code.includes(term) && !hrisCode.includes(term)) return false;
          }

          // From Date filter
          if (startDate) {
            const submitted = new Date(r.submittedAt).getTime();
            const start = new Date(startDate).getTime();
            if (submitted < start) return false;
          }

          // To Date filter
          if (endDate) {
            const submitted = new Date(r.submittedAt).getTime();
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            if (submitted > end.getTime()) return false;
          }

          return true;
        });

        setRequests(list);
      } else {
        setRequests([]);
      }
    } catch (err) {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchFilterOptions = async () => {
    try {
      const clientRes = await fetch('/api/clients', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const clientJson = await clientRes.json();
      const clientList = Array.isArray(clientJson?.data) ? clientJson.data : Array.isArray(clientJson) ? clientJson : [];
      setClients(clientList);

      const orgRes = await fetch('/api/departments', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (orgRes.ok) {
        const deptJson = await orgRes.json();
        const deptList = Array.isArray(deptJson?.data) ? deptJson.data : Array.isArray(deptJson) ? deptJson : [];
        setDepartments(deptList);
      } else {
        setDepartments([]);
      }
    } catch (err) {
      console.error(err);
      setDepartments([]);
    }
  };

  const handleAction = async (id: string, action: 'APPROVE' | 'REJECT') => {
    if (action === 'REJECT' && !remarks.trim()) {
      addToast({ title: 'Remarks Required', description: 'Please enter remarks/reason before rejecting.', variant: 'error' });
      return;
    }

    try {
      setActioning(true);
      const actionUrl = action === 'APPROVE' ? `/api/profile/update-requests/${id}/approve` : `/api/profile/update-requests/${id}/reject`;
      
      const res = await fetch(actionUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ hrRemarks: remarks })
      });

      const json = await res.json();
      
      if (!res.ok) {
        throw new Error(json.message || 'Action failed.');
      }

      setRequests((prev) => prev.map((r) => r.id === id ? { ...r, status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED' } : r));

      addToast({ 
        title: action === 'APPROVE' ? 'Bank Change Approved' : 'Request Rejected', 
        description: `Bank update request (${json.data?.requestNo || id}) has been ${action.toLowerCase()}d successfully.`, 
        variant: 'success' 
      });

      setSelectedRequest(null);
      setRemarks('');
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Error', description: err.message, variant: 'error' });
    } finally {
      setActioning(false);
    }
  };

  const maskAccountNumber = (num: string) => {
    if (!num) return '—';
    if (num.length <= 4) return num;
    return '•'.repeat(num.length - 4) + num.slice(-4);
  };

  return (
    <div className="flex-1 p-6 space-y-6">
      {/* Page Title */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-indigo-600 dark:text-indigo-400" /> Profile & Address Update Requests
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Review, verify and approve employee profile updates (Address Changes & Bank Details).</p>
        </div>
      </div>

      {/* Filters Pane */}
      <div className="glass-card p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 border border-slate-200 dark:border-slate-800">
        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-bold tracking-wider mb-1">Search Employee</label>
          <div className="relative">
            <input 
              type="text"
              placeholder="Name or Code..."
              value={searchEmployee}
              onChange={(e) => setSearchEmployee(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchRequests()}
              className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          </div>
        </div>

        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-bold tracking-wider mb-1">Status</label>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2 py-1.5 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending HR Approval</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-bold tracking-wider mb-1">Client</label>
          <select 
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2 py-1.5 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Clients</option>
            {Array.isArray(clients) && clients.map((c) => <option key={c.id} value={c.id}>{c.clientName}</option>)}
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-bold tracking-wider mb-1">Department</label>
          <select 
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2 py-1.5 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Departments</option>
            {Array.isArray(departments) && departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>

        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-bold tracking-wider mb-1">From Date</label>
          <input 
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2 py-1.5 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-500 dark:text-slate-400 block uppercase font-bold tracking-wider mb-1">To Date</label>
          <input 
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2 py-1.5 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Main content table */}
      <div className="glass-card overflow-hidden border border-slate-200 dark:border-slate-800">
        {loading ? (
          <div className="py-24 text-center">
            <Loader2 className="w-8 h-8 mx-auto animate-spin text-indigo-600 dark:text-indigo-400 mb-2" />
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">Retrieving requests...</span>
          </div>
        ) : requests.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Client & Dept</th>
                  <th className="px-4 py-3">Request Date</th>
                  <th className="px-4 py-3">Type & Details</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {requests.map((req, i) => {
                  const reqValues = req.requestedValues || {};
                  return (
                    <motion.tr 
                      key={req.id} 
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: i * 0.05, ease: "easeOut" }}
                      whileHover={{ backgroundColor: '#eef2ff' }}
                      className="border-b border-slate-100 dark:border-slate-800/50 hover:shadow-sm transition-all group"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition-colors">{req.employee?.firstName} {req.employee?.lastName}</div>
                        <div className="text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400 mt-0.5 group-hover:text-indigo-500/80 transition-colors">{req.employee?.employeeCode || 'No Code'}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-indigo-900 transition-colors">{req.employee?.client?.clientName || req.employee?.client?.name || 'N/A'}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 group-hover:text-indigo-500/80 transition-colors">{req.employee?.department?.name || 'N/A'}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-600 dark:text-slate-400 group-hover:text-indigo-600 transition-colors">
                        {new Date(req.submittedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-3.5">
                        {req.requestType === 'ADDRESS' ? (
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">Address Change</span>
                            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1 line-clamp-1">{reqValues.currentAddress}, {reqValues.city}</div>
                          </div>
                        ) : (
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">Bank Details</span>
                            <div className="text-xs font-bold text-slate-900 dark:text-indigo-300 mt-1">{reqValues.bankName || 'Unknown Bank'}</div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full uppercase tracking-wider border shadow-sm ${
                          req.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30' :
                          req.status === 'REJECTED' ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30' :
                          req.status === 'CANCELLED' ? 'bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/30' :
                          'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                        }`}>
                          {req.status === 'PENDING' ? 'Pending HR Approval' : req.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {req.status === 'PENDING' ? (
                          <button 
                            onClick={() => setSelectedRequest(req)}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20 transition-all flex items-center gap-1 ml-auto"
                          >
                            Review Request
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 italic pr-2">
                            Completed
                          </span>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-24 text-center">
            <AlertCircle className="w-10 h-10 mx-auto text-slate-400 mb-2 opacity-50" />
            <span className="text-sm font-semibold text-slate-500">No profile or address update requests found.</span>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/80 dark:bg-slate-800/50">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  {selectedRequest.requestType === 'ADDRESS' ? 'Review Residential Address Change Request' : 'Review Bank Account Change Request'}
                </h3>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                  Submitted by {selectedRequest.employee?.firstName || 'Vijay'} {selectedRequest.employee?.lastName || 'Pandey'} ({selectedRequest.employee?.employeeCode || selectedRequest.employeeId || 'LP0014'})
                </p>
              </div>
              <button 
                onClick={() => { setSelectedRequest(null); setRemarks(''); }}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center justify-center transition-all font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1 overflow-y-auto">
              {/* side-by-side comparison */}
              {selectedRequest.requestType === 'ADDRESS' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Current Registered Address */}
                  <div className="bg-slate-50 dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
                    <h4 className="text-xs uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                      <Clock className="w-4 h-4 text-slate-400" /> Current Registered Address
                    </h4>
                    
                    <div className="space-y-3 text-xs">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Current Address</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 block">{selectedRequest.oldValues?.currentAddress || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">City / District</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 block">{selectedRequest.oldValues?.city || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">State</span>
                        <span className="font-bold text-slate-900 dark:text-slate-100 block">{selectedRequest.oldValues?.state || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Pincode</span>
                        <span className="font-bold font-mono text-slate-900 dark:text-slate-100 block">{selectedRequest.oldValues?.pincode || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Requested New Address */}
                  <div className="bg-indigo-50/70 dark:bg-indigo-950/20 p-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/40 space-y-4 shadow-sm">
                    <h4 className="text-xs uppercase font-bold text-indigo-600 dark:text-indigo-400 tracking-wider flex items-center gap-2 border-b border-indigo-200/80 dark:border-indigo-900/40 pb-2">
                      <ArrowRight className="w-4 h-4 text-indigo-500" /> Requested New Address
                    </h4>
                    
                    <div className="space-y-3 text-xs">
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">Proposed Address</span>
                        <span className="font-bold text-slate-900 dark:text-white block">{selectedRequest.requestedValues?.currentAddress || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">City / District</span>
                        <span className="font-bold text-slate-900 dark:text-white block">{selectedRequest.requestedValues?.city || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">State</span>
                        <span className="font-bold text-slate-900 dark:text-white block">{selectedRequest.requestedValues?.state || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">Pincode</span>
                        <span className="font-bold font-mono text-slate-900 dark:text-white block">{selectedRequest.requestedValues?.pincode || 'N/A'}</span>
                      </div>
                      {selectedRequest.requestedValues?.reason && (
                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 mt-2">
                          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 block mb-0.5">Employee Mandatory Reason for Update</span>
                          <p className="text-xs text-slate-800 dark:text-slate-200 italic">"{selectedRequest.requestedValues.reason}"</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Current Details */}
                  <div className="bg-slate-50 dark:bg-slate-950/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
                    <h4 className="text-xs uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                      <Clock className="w-4 h-4 text-slate-400" /> Current Bank Details
                    </h4>
                    
                    {(() => {
                      const curHolder = selectedRequest.oldValues?.accountHolderName || selectedRequest.employee?.bankAccounts?.[0]?.accountHolderName || (selectedRequest.employee ? `${selectedRequest.employee.firstName || ''} ${selectedRequest.employee.lastName || ''}`.trim() : null) || '—';
                      const curBank = selectedRequest.oldValues?.bankName || selectedRequest.employee?.bankAccounts?.[0]?.bankName || '—';
                      const curAcc = selectedRequest.oldValues?.accountNumber || selectedRequest.employee?.bankAccounts?.[0]?.accountNumber || '—';
                      const curIfsc = selectedRequest.oldValues?.ifscCode || selectedRequest.employee?.bankAccounts?.[0]?.ifscCode || '—';
                      const curBranch = selectedRequest.oldValues?.branchName || selectedRequest.employee?.bankAccounts?.[0]?.branchName || '—';

                      return (
                        <div className="space-y-3 text-xs">
                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Account Holder Name</span>
                            <span className="font-bold text-slate-900 dark:text-slate-100 block">{curHolder}</span>
                          </div>
                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Bank Name</span>
                            <span className="font-bold text-slate-900 dark:text-slate-100 block">{curBank}</span>
                          </div>
                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Account Number</span>
                            <span className="font-bold font-mono tracking-wider text-slate-900 dark:text-slate-100 block">{curAcc}</span>
                          </div>
                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">IFSC Code</span>
                            <span className="font-bold font-mono text-slate-900 dark:text-slate-100 block">{curIfsc}</span>
                          </div>
                          <div>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">Branch Name</span>
                            <span className="font-bold text-slate-900 dark:text-slate-100 block">{curBranch}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Requested Details */}
                  <div className="bg-indigo-50/70 dark:bg-indigo-950/20 p-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/40 space-y-4 shadow-sm">
                    <h4 className="text-xs uppercase font-bold text-indigo-600 dark:text-indigo-400 tracking-wider flex items-center gap-2 border-b border-indigo-200/80 dark:border-indigo-900/40 pb-2">
                      <ArrowRight className="w-4 h-4 text-indigo-500" /> Requested New Bank Details
                    </h4>
                    
                    <div className="space-y-3 text-xs">
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">Account Holder Name</span>
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {selectedRequest.requestedValues?.accountHolderName || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">Bank Name</span>
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {selectedRequest.requestedValues?.bankName || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">Account Number</span>
                        <span className="font-bold font-mono tracking-wider text-slate-900 dark:text-white block">
                          {selectedRequest.requestedValues?.accountNumber || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">IFSC Code</span>
                        <span className="font-bold font-mono text-slate-900 dark:text-white block">
                          {selectedRequest.requestedValues?.ifscCode || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5">Branch Name</span>
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {selectedRequest.requestedValues?.branchName || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {selectedRequest.proofDocumentUrl && (
                <div className="pt-2 border-t border-indigo-200/60 dark:border-indigo-900/30 mt-2">
                  <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 block mb-1">Uploaded Proof Document</span>
                  <a href={selectedRequest.proofDocumentUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-white dark:bg-slate-950/80 px-3 py-2 rounded-xl border border-indigo-100 dark:border-indigo-900/30 shadow-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 font-semibold transition-colors">
                    <FileText className="w-4 h-4" /> View {selectedRequest.proofDocumentName || 'Document'}
                  </a>
                </div>
              )}

              {/* Action and remarks */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                {selectedRequest.requestType === 'BANK_DETAILS' && (
                  <div className="p-4 rounded-xl border bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">Bank Account Verification Check</span>
                        <span className="text-[11px] text-slate-500 block">Validates Account Number, IFSC Code, Account Holder Name & Bank Name match.</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            setActioning(true);
                            const res = await fetch(`/api/profile/update-requests/${selectedRequest.id}/verify`, {
                              method: 'POST',
                              headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
                            });
                            const json = await res.json();
                            if (res.ok) {
                              const updatedVal = json.data?.request?.requestedValues || {};
                              setSelectedRequest((prev: any) => ({
                                ...prev,
                                status: json.data?.request?.status || prev.status,
                                requestedValues: updatedVal,
                              }));
                              setRequests((prev) => prev.map((r) => r.id === selectedRequest.id ? { ...r, status: json.data?.request?.status || r.status, requestedValues: updatedVal } : r));
                              addToast({
                                title: json.data?.success ? 'Bank Verification Passed' : 'Verification Issue Detected',
                                description: json.data?.message || json.message,
                                variant: json.data?.success ? 'success' : 'error',
                              });
                            } else {
                              addToast({ title: 'Verification Error', description: json.message, variant: 'error' });
                            }
                          } catch (err: any) {
                            addToast({ title: 'Error', description: err.message, variant: 'error' });
                          } finally {
                            setActioning(false);
                          }
                        }}
                        disabled={actioning}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-all flex items-center gap-1.5"
                      >
                        <ShieldCheck className="w-4 h-4" /> Run Bank Verification API
                      </button>
                    </div>

                    {selectedRequest.requestedValues?.verificationStatus && (
                      <div className={`p-3 rounded-lg border text-xs font-medium ${
                        selectedRequest.requestedValues.verificationStatus === 'VERIFIED'
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300'
                      }`}>
                        <strong>Status: {selectedRequest.requestedValues.verificationStatus}</strong>
                        <p className="mt-0.5">{selectedRequest.requestedValues.verificationMessage || 'Verification performed.'}</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-3.5 rounded-xl border bg-amber-500/10 border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 font-medium flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-bold">HR Verification & Payroll Policy Warning:</strong>
                    <span>
                      Approving this request will activate the new bank account for salary disbursement.
                      <br />
                      <span className="font-bold text-amber-700 dark:text-amber-200">Company Salary Policy:</span> Salary is paid on the <strong>7th of every next month</strong>. Payroll is locked at <strong>month end</strong>.
                      <br />
                      • Approved <strong>before month end</strong> → New bank used for <strong>current month's salary (paid 7th next month)</strong>
                      <br />
                      • Approved <strong>after payroll lock (1st onwards)</strong> → New bank applies from <strong>next month's salary</strong>
                    </span>
                  </div>
                </div>

                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">HR Review Remarks / Approval Notes</label>
                <textarea 
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter approval verification notes, rejection reasons, or correction feedback..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-2xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                />
                
                <div className="flex flex-wrap sm:flex-nowrap gap-3 pt-1">
                  <button 
                    onClick={() => handleAction(selectedRequest.id, 'REJECT')}
                    disabled={actioning}
                    className="w-full sm:w-1/2 py-2.5 text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 rounded-xl border border-rose-500/30 transition-all flex items-center justify-center gap-1.5"
                  >
                    Reject Request
                  </button>
                  <button 
                    onClick={() => handleAction(selectedRequest.id, 'APPROVE')}
                    disabled={actioning || selectedRequest.requestedValues?.verificationStatus === 'VERIFICATION_FAILED'}
                    className="w-full sm:w-1/2 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Approve & Activate Payroll Account
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
