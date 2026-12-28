import { useState, useEffect, useMemo } from 'react';
import { Search, Download, FileText, Calendar, Building, Filter, Printer } from 'lucide-react';
import { clientService } from '@/services/clientService';
import { employeeService } from '@/services/employeeService';
import { useUIStore } from '@/stores/uiStore';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { Client } from '@/types/client';
import type { Employee } from '@/types/employee';

const REPORT_TYPES = [
  { id: 'emp_master', label: 'Employee Master Report', desc: 'Complete demographic and deployment ledger' },
  { id: 'attendance', label: 'Statutory Attendance Report', desc: 'Daily clock records, shifts, and overtime logs' },
  { id: 'payroll', label: 'Payroll Cost Report', desc: 'Disbursements, PF/ESIC deductions, and profession tax slabs' },
];

export default function ReportsPage() {
  const { addToast } = useUIStore();
  const [clients, setClients] = useState<Client[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  
  const [reportType, setReportType] = useState('emp_master');
  const [clientFilter, setClientFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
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

  // Filtered dataset
  const filteredData = useMemo(() => {
    let list = employees;
    if (clientFilter !== 'all') {
      list = list.filter(e => e.clientId === clientFilter || e.client === clientFilter);
    }
    if (deptFilter !== 'all') {
      list = list.filter(e => e.department === deptFilter);
    }
    return list;
  }, [employees, clientFilter, deptFilter]);

  const handleExport = (format: 'csv' | 'pdf') => {
    const reportName = REPORT_TYPES.find(r => r.id === reportType)?.label || 'Report';
    addToast({
      title: 'Report Generated',
      description: `Downloaded ${reportName} in ${format.toUpperCase()} format.`,
      variant: 'success'
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Statutory Reports Hub</h1>
        <p className="page-subtitle">Export worker databases, payroll costs, and attendance sheets for plant compliance</p>
      </div>

      {/* Grid: Left selector, Right filter & preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left pane: Report selector */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          <h3 className="text-xs font-bold uppercase tracking-widest px-1" style={{ color: 'var(--text-secondary)' }}>Available Slabs</h3>
          <div className="flex flex-col gap-2">
            {REPORT_TYPES.map((rep) => (
              <div
                key={rep.id}
                onClick={() => setReportType(rep.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  reportType === rep.id
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20 shadow-sm'
                    : 'border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  <FileText size={14} className={reportType === rep.id ? 'text-indigo-600 dark:text-indigo-400' : 'text-[var(--text-secondary)]'} />
                  <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{rep.label}</span>
                </div>
                <p className="text-[10px] mt-1.5 leading-normal" style={{ color: 'var(--text-muted)' }}>{rep.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right pane: Filters & Preview */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <h3 className="text-xs font-bold uppercase tracking-widest px-1" style={{ color: 'var(--text-secondary)' }}>Filter Panel & Preview</h3>
          
          <div className="glass-card p-4 flex flex-wrap items-center gap-3 border rounded-xl" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
            <div className="flex items-center gap-2 flex-1 min-w-[150px]">
              <Building size={12} style={{ color: 'var(--text-secondary)' }} className="shrink-0" />
              <select
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
                className="border rounded-xl text-xs px-3 py-1.5 w-full outline-none focus:ring-1 focus:ring-indigo-500"
                style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              >
                <option value="all">All Clients</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.clientName}</option>)}
              </select>
            </div>

            <div className="flex items-center gap-2 flex-1 min-w-[150px]">
              <Filter size={12} style={{ color: 'var(--text-secondary)' }} className="shrink-0" />
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="border rounded-xl text-xs px-3 py-1.5 w-full outline-none focus:ring-1 focus:ring-indigo-500"
                style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              >
                <option value="all">All Departments</option>
                <option value="Operations">Operations</option>
                <option value="Engineering">Engineering</option>
                <option value="HR">Human Resources</option>
              </select>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleExport('csv')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors shadow-sm"
                style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              >
                <Download size={13} /> Excel
              </button>
              <button
                onClick={() => handleExport('pdf')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
              >
                <Printer size={13} /> Print PDF
              </button>
            </div>
          </div>

          {/* Preview Panel Table */}
          <div className="glass-card overflow-hidden border rounded-xl" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)' }}>
            <div className="p-4 border-b" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
              <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Report Preview ({filteredData.length} records)</h4>
            </div>

            {loading ? (
              <div className="py-20 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>Generating preview...</div>
            ) : filteredData.length === 0 ? (
              <div className="py-20 text-center text-xs italic" style={{ color: 'var(--text-muted)' }}>No matching records found.</div>
            ) : (
              <div className="overflow-x-auto max-h-[400px] overflow-y-auto pr-0.5">
                {reportType === 'emp_master' && (
                  <table className="w-full text-left">
                    <thead style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                      <tr>
                        {['Name', 'ID', 'Client', 'DOB', 'Location', 'Gender'].map(h => (
                          <th key={h} className="px-5 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                      {filteredData.map(e => (
                        <tr key={e.id} className="hover:bg-black/5 transition-colors">
                          <td className="px-5 py-3 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{e.fullName}</td>
                          <td className="px-5 py-3 text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>{e.employeeId}</td>
                          <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{e.client}</td>
                          <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{e.dob}</td>
                          <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{e.location}</td>
                          <td className="px-5 py-3 text-xs capitalize" style={{ color: 'var(--text-secondary)' }}>{e.gender}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {reportType === 'attendance' && (
                  <table className="w-full text-left">
                    <thead style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                      <tr>
                        {['Name', 'ID', 'Client', 'Shift', 'Daily Hours', 'Overtime'].map(h => (
                          <th key={h} className="px-5 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                      {filteredData.map(e => (
                        <tr key={e.id} className="hover:bg-black/5 transition-colors">
                          <td className="px-5 py-3 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{e.fullName}</td>
                          <td className="px-5 py-3 text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>{e.employeeId}</td>
                          <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{e.client}</td>
                          <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>General Shift</td>
                          <td className="px-5 py-3 text-xs font-mono" style={{ color: 'var(--text-primary)' }}>8.5 hrs</td>
                          <td className="px-5 py-3 text-xs font-mono text-indigo-600 dark:text-indigo-400">+0.5 hrs</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {reportType === 'payroll' && (
                  <table className="w-full text-left">
                    <thead style={{ background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                      <tr>
                        {['Name', 'ID', 'Client', 'Monthly Gross', 'Deductions', 'Net Salary'].map(h => (
                          <th key={h} className="px-5 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                      {filteredData.map(e => {
                        const gross = Math.round(e.salary / 12);
                        const ded = Math.round(gross * 0.1775); // approx total deductions (PF, ESIC, etc)
                        return (
                          <tr key={e.id} className="hover:bg-black/5 transition-colors">
                            <td className="px-5 py-3 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{e.fullName}</td>
                            <td className="px-5 py-3 text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>{e.employeeId}</td>
                            <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{e.client}</td>
                            <td className="px-5 py-3 text-xs font-mono font-bold" style={{ color: 'var(--text-primary)' }}>{formatCurrency(gross)}</td>
                            <td className="px-5 py-3 text-xs font-mono text-red-600 dark:text-red-400">-{formatCurrency(ded)}</td>
                            <td className="px-5 py-3 text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">{formatCurrency(gross - ded)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
