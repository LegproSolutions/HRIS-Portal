import { useState, useEffect, useMemo } from 'react';
import { Search, Filter, AlertTriangle, FileText, Building, ShieldAlert, Eye } from 'lucide-react';
import { clientService } from '@/services/clientService';
import { employeeService } from '@/services/employeeService';
import { useUIStore } from '@/stores/uiStore';
import type { Client } from '@/types/client';
import type { Employee } from '@/types/employee';

interface MockDocument {
  id: string;
  employeeId: string;
  employeeName: string;
  clientName: string;
  docName: string;
  docType: string;
  status: 'verified' | 'pending' | 'action_required';
  expiryDate?: string;
  daysToExpiry?: number;
}

export default function DocumentListPage() {
  const { addToast } = useUIStore();
  const [clients, setClients] = useState<Client[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Load clients and employees
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [clientList, employeeList] = await Promise.all([
          clientService.list(),
          employeeService.list(),
        ]);
        setClients(clientList);
        setEmployees(employeeList.filter(e => e.role !== 'superadmin'));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Compute mock document lists from employee documents + seed compliance alerts
  const documentsList = useMemo<MockDocument[]>(() => {
    const list: MockDocument[] = [];

    employees.forEach((emp) => {
      const hash = emp.fullName.charCodeAt(0) + emp.fullName.charCodeAt(emp.fullName.length - 1);
      
      const stdDocs = [
        { key: 'aadhaar', label: 'Aadhaar Card', suffix: 'Aadhaar' },
        { key: 'pan', label: 'PAN Card', suffix: 'PAN' },
        { key: 'bank', label: 'Bank Passbook', suffix: 'Passbook' },
      ];

      stdDocs.forEach((doc, idx) => {
        const isPending = (hash + idx) % 7 === 0;
        const isActionReq = (hash + idx) % 11 === 0;
        let status: MockDocument['status'] = 'verified';
        if (isPending) status = 'pending';
        else if (isActionReq) status = 'action_required';

        let expiryDate: string | undefined;
        let daysToExpiry: number | undefined;
        
        if (doc.key === 'aadhaar' && hash % 5 === 0) {
          const days = (hash % 60) - 15;
          daysToExpiry = days;
          expiryDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        }

        list.push({
          id: `doc-${emp.id}-${doc.key}`,
          employeeId: emp.employeeId,
          employeeName: emp.fullName,
          clientName: emp.client || 'Internal',
          docName: `${emp.firstName}_${doc.suffix}.pdf`,
          docType: doc.label,
          status,
          expiryDate,
          daysToExpiry,
        });
      });

      if (emp.client === 'CNH Industrial') {
        list.push({
          id: `doc-${emp.id}-epf11`,
          employeeId: emp.employeeId,
          employeeName: emp.fullName,
          clientName: emp.client,
          docName: `${emp.firstName}_EPF_Form11.pdf`,
          docType: 'EPF Form 11',
          status: 'verified',
        });
      } else if (emp.client === 'UEL Electronics') {
        const days = (hash % 40) - 10;
        list.push({
          id: `doc-${emp.id}-gatepass`,
          employeeId: emp.employeeId,
          employeeName: emp.fullName,
          clientName: emp.client,
          docName: `${emp.firstName}_GatePass.pdf`,
          docType: 'Gate Pass Badge',
          status: days < 0 ? 'action_required' : 'verified',
          expiryDate: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          daysToExpiry: days,
        });
      }
    });

    return list;
  }, [employees]);

  // Expiry alerts warning lists
  const criticalAlerts = useMemo(() => {
    return documentsList.filter(d => d.daysToExpiry !== undefined && d.daysToExpiry <= 0);
  }, [documentsList]);

  const warningAlerts = useMemo(() => {
    return documentsList.filter(d => d.daysToExpiry !== undefined && d.daysToExpiry > 0 && d.daysToExpiry <= 30);
  }, [documentsList]);

  // Filtered documents
  const filteredDocs = useMemo(() => {
    return documentsList.filter((doc) => {
      const matchSearch = !search || doc.employeeName.toLowerCase().includes(search.toLowerCase()) || 
                          doc.docType.toLowerCase().includes(search.toLowerCase());
      const matchClient = clientFilter === 'all' || doc.clientName === clientFilter;
      const matchStatus = statusFilter === 'all' || doc.status === statusFilter;
      
      return matchSearch && matchClient && matchStatus;
    });
  }, [documentsList, search, clientFilter, statusFilter]);

  const handleVerify = (id: string) => {
    addToast({ title: 'Document Verified', description: 'Auditor review completed and approved.', variant: 'success' });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Compliance Documents Management</h1>
        <p className="page-subtitle">Manage worker credentials, regulatory papers, and expirations</p>
      </div>

      {/* Compliance Expiry Status Banner */}
      {(criticalAlerts.length > 0 || warningAlerts.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {criticalAlerts.length > 0 && (
            <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/20 text-xs text-red-800 dark:text-red-300 flex items-start gap-3 shadow-sm">
              <ShieldAlert className="text-red-600 dark:text-red-400 shrink-0" size={16} />
              <div>
                <strong className="text-red-900 dark:text-red-200">{criticalAlerts.length} Critical Expiry Alerts:</strong>
                <p className="mt-1 text-red-700 dark:text-slate-400 leading-normal font-medium">
                  Associate gate passes or ID files have expired. Action is required to avoid site deployment compliance breaches.
                </p>
              </div>
            </div>
          )}
          {warningAlerts.length > 0 && (
            <div className="p-4 rounded-xl border border-amber-200 dark:border-yellow-900/40 bg-amber-50 dark:bg-yellow-950/20 text-xs text-amber-800 dark:text-yellow-300 flex items-start gap-3 shadow-sm">
              <AlertTriangle className="text-amber-600 dark:text-yellow-400 shrink-0" size={16} />
              <div>
                <strong className="text-amber-900 dark:text-yellow-200">{warningAlerts.length} Warnings (&lt; 30 days left):</strong>
                <p className="mt-1 text-amber-700 dark:text-slate-400 leading-normal font-medium">
                  Regulatory documents will expire soon. Please contact supervisors for renewal submissions.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl glass-card border shadow-sm"
           style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search by worker name, file type..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field w-full pl-9 text-xs font-semibold"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="flex items-center gap-2">
            <Building size={14} style={{ color: 'var(--text-muted)' }} />
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="border rounded-xl text-xs px-3 py-2 font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              <option value="all">All Clients</option>
              {clients.map(c => <option key={c.id} value={c.clientName}>{c.clientName}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Filter size={14} style={{ color: 'var(--text-muted)' }} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border rounded-xl text-xs px-3 py-2 font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              <option value="all">All Audit Statuses</option>
              <option value="verified">Verified</option>
              <option value="pending">Under Review</option>
              <option value="action_required">Action Required</option>
            </select>
          </div>
        </div>
      </div>

      {/* Documents Grid */}
      {loading ? (
        <div className="py-24 text-center text-xs flex justify-center items-center gap-2" style={{ color: 'var(--text-muted)' }}>
          <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600" />
          Loading compliance folders...
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="text-center py-16 glass-card rounded-2xl border text-xs italic font-medium"
             style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
          No files matching selected filters found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-2xl border transition-all flex flex-col justify-between gap-4 shadow-sm hover:shadow-md"
              style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                    <FileText size={16} />
                  </div>
                  <div>
                    <span className="text-xs font-bold block truncate max-w-[150px]" style={{ color: 'var(--text-primary)' }} title={doc.docType}>
                      {doc.docType}
                    </span>
                    <span className="text-[10px] block truncate max-w-[150px] font-mono font-medium mt-0.5" style={{ color: 'var(--text-muted)' }} title={doc.docName}>
                      {doc.docName}
                    </span>
                  </div>
                </div>

                <span className={`text-[9px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                  doc.status === 'verified' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' :
                  doc.status === 'pending' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' :
                  'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                }`}>
                  {doc.status.replace('_', ' ')}
                </span>
              </div>

              {/* Expiring tag */}
              {doc.expiryDate && (
                <div className={`p-2 rounded-xl text-[10px] font-semibold leading-relaxed ${
                  doc.daysToExpiry !== undefined && doc.daysToExpiry <= 0
                    ? 'bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400'
                    : 'bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400'
                }`}>
                  {doc.daysToExpiry !== undefined && doc.daysToExpiry <= 0
                    ? `Expired on ${doc.expiryDate} (EXPIRED)`
                    : `Expires on ${doc.expiryDate} (${doc.daysToExpiry} days left)`}
                </div>
              )}

              {/* Footer info & audit actions */}
              <div className="flex items-center justify-between border-t pt-3 text-[10px]" style={{ borderColor: 'var(--border-color)' }}>
                <div>
                  <span className="block font-medium" style={{ color: 'var(--text-muted)' }}>Associate</span>
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{doc.employeeName} ({doc.clientName})</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => addToast({ title: 'Viewing File', description: `Pre-auditing ${doc.docName}`, variant: 'default' })}
                    className="p-1.5 rounded-lg hover:bg-black/5 transition-colors"
                    style={{ color: 'var(--text-secondary)' }}
                    title="Quick View"
                  >
                    <Eye size={14} />
                  </button>
                  {doc.status !== 'verified' && (
                    <button
                      onClick={() => handleVerify(doc.id)}
                      className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-lg font-bold transition-all shadow-sm"
                    >
                      Verify
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
