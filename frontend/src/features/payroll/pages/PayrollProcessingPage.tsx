import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Play, CheckCircle2, DollarSign, Download, Loader2, Building, Calendar, AlertCircle } from 'lucide-react';
import { clientService } from '@/services/clientService';
import { employeeService } from '@/services/employeeService';
import { formatCurrency, getInitials, getAvatarBg } from '@/lib/utils';
import { useUIStore } from '@/stores/uiStore';
import type { Client } from '@/types/client';
import type { Employee } from '@/types/employee';

export default function PayrollProcessingPage() {
  const { addToast } = useUIStore();
  
  const [clients, setClients] = useState<Client[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string>('all');
  const [month, setMonth] = useState('June');
  const [year, setYear] = useState('2025');

  const [processing, setProcessing] = useState(false);
  const [processed, setProcessed] = useState(false);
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
        setEmployees(employeeList.filter(e => e.status === 'active'));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Compute calculated payroll register for active employees of selected client
  const payrollRegister = useMemo(() => {
    let list = employees;
    if (selectedClientId !== 'all') {
      list = list.filter(e => e.clientId === selectedClientId || e.client === selectedClientId);
    }

    return list.map((emp) => {
      const grossMonthly = Math.round(emp.salary / 12);
      const basicSalary = Math.round(grossMonthly * 0.50); // standard basic is 50% of gross
      
      // 1. EPF (12% of basic, capped at 12% of ₹15,000 wage ceiling = ₹1,800)
      const epf = basicSalary > 15000 ? 1800 : Math.round(basicSalary * 0.12);
      
      // 2. ESIC (0.75% of Gross, only applicable if Gross <= ₹21,000, otherwise exempt)
      const esic = grossMonthly > 21000 ? 0 : Math.round(grossMonthly * 0.0075);
      
      // 3. PT (Professional Tax - ₹200 if gross > ₹10,000)
      const pt = grossMonthly > 10000 ? 200 : 0;
      
      // 4. TDS (Income tax approximation at 5% of gross)
      const tds = Math.round(grossMonthly * 0.05);

      const totalDeductions = epf + esic + pt + tds;
      const netSalary = grossMonthly - totalDeductions;

      // Active bank account from employee data (set by HR after verification)
      const activeBank = (emp as any).bankAccounts?.find((b: any) => b.isPrimary && !b.deletedAt)
        || (emp as any).primaryBankAccount
        || null;

      return {
        id: emp.id,
        employeeName: emp.fullName,
        employeeId: emp.employeeId,
        department: emp.department,
        client: emp.client,
        grossSalary: grossMonthly,
        basicSalary,
        epf,
        esic,
        pt,
        tds,
        deductions: totalDeductions,
        netSalary,
        status: processed ? 'paid' : 'draft',
        // Bank account info for salary disbursement
        activeBankName: activeBank?.bankName || null,
        activeBankAccount: activeBank?.accountNumber
          ? activeBank.accountNumber.replace(/.(?=.{4})/g, '•')
          : null,
        activeBankIfsc: activeBank?.ifscCode || null,
        activeBankVerified: activeBank?.isVerified || false,
      };
    });
  }, [employees, selectedClientId, processed]);

  // Aggregate values
  const totals = useMemo(() => {
    return payrollRegister.reduce(
      (acc, cur) => {
        acc.payout += cur.netSalary;
        acc.gross += cur.grossSalary;
        acc.pf += cur.epf;
        acc.esic += cur.esic;
        acc.pt += cur.pt;
        acc.tds += cur.tds;
        acc.deductions += cur.deductions;
        return acc;
      },
      { payout: 0, gross: 0, pf: 0, esic: 0, pt: 0, tds: 0, deductions: 0 }
    );
  }, [payrollRegister]);

  const handleProcess = async () => {
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 1500));
    setProcessing(false);
    setProcessed(true);
    
    const clientName = clients.find(c => c.id === selectedClientId)?.clientName || 'All Clients';
    addToast({
      title: 'Payroll Disbursed!',
      description: `${formatCurrency(totals.payout)} processed for ${payrollRegister.length} associates at ${clientName}.`,
      variant: 'success'
    });
  };

  // Reset processed state when month/client changes
  useEffect(() => {
    setProcessed(false);
  }, [selectedClientId, month, year]);

  const handleExportCSV = () => {
    const clientName = clients.find(c => c.id === selectedClientId)?.clientName || 'All_Clients';
    const csvContent = "data:text/csv;charset=utf-8," 
      + ["Name,Employee ID,Client,Monthly Gross,Basic,EPF,ESIC,PT,TDS,Deductions,Net Salary"]
        .concat(payrollRegister.map(p => `${p.employeeName},${p.employeeId},${p.client},${p.grossSalary},${p.basicSalary},${p.epf},${p.esic},${p.pt},${p.tds},${p.deductions},${p.netSalary}`))
        .join("\n");
        
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Payroll_Register_${clientName.replace(/\s+/g, '_')}_${month}_${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({ title: 'Export Successful', description: 'Monthly payroll register CSV exported.', variant: 'success' });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="page-header flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Monthly Payroll Processing</h1>
          <p className="page-subtitle">Process wages, verify statutory caps, and disburse Net pay</p>
        </div>
        <div className="flex flex-wrap gap-2 items-center shrink-0">
          <select className="bg-slate-950 border border-slate-700 rounded-xl text-xs px-3 py-1.5 text-slate-300" value={month} onChange={(e) => setMonth(e.target.value)}>
            {['January','February','March','April','May','June','July','August','September','October','November','December'].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select className="bg-slate-950 border border-slate-700 rounded-xl text-xs px-3 py-1.5 text-slate-300" value={year} onChange={(e) => setYear(e.target.value)}>
            {['2025','2026'].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleProcess}
            disabled={processing || processed || payrollRegister.length === 0}
            className="btn-primary disabled:opacity-50 text-xs px-4 py-2 font-semibold bg-gradient-to-r from-indigo-600 to-indigo-700"
            style={{ minWidth: 130 }}
          >
            {processing ? <Loader2 size={13} className="animate-spin" /> : processed ? <CheckCircle2 size={13} /> : <Play size={13} />}
            {processing ? 'Calculating...' : processed ? 'Disbursed!' : 'Run Payroll'}
          </motion.button>
        </div>
      </div>

      {/* Client selector row */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl glass-card bg-slate-900/40 border border-slate-800">
        <div className="flex items-center gap-2">
          <Building size={14} className="text-slate-400" />
          <select
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl text-xs px-3 py-1.5 text-slate-300"
          >
            <option value="all">All Plant Clients</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.clientName}</option>)}
          </select>
        </div>
      </div>

      {/* Aggregate stats summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Net Disbursed', value: formatCurrency(totals.payout), color: '#4F46E5', bg: 'rgba(79,70,229,0.12)' },
          { label: 'PF Pool Deposits', value: formatCurrency(totals.pf), color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
          { label: 'ESIC Pool Deposits', value: formatCurrency(totals.esic), color: '#06B6D4', bg: 'rgba(6,182,212,0.12)' },
          { label: 'Professional Tax (PT)', value: formatCurrency(totals.pt), color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
        ].map((s) => (
          <div key={s.label} className="glass-card stat-card">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: s.bg }}>
              <DollarSign size={16} style={{ color: s.color }} />
            </div>
            <div className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{s.value}</div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Main Register Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-slate-800 bg-slate-900/10 flex items-center justify-between gap-4">
          <h2 className="text-sm font-bold text-slate-200">Payroll Register — {month} {year}</h2>
          <button
            onClick={handleExportCSV}
            disabled={payrollRegister.length === 0}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border border-slate-800 bg-slate-950/20 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
          >
            <Download size={13} /> Export register
          </button>
        </div>

        {loading ? (
          <div className="py-24 text-center text-slate-400 text-xs flex justify-center items-center gap-2">
            <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600" />
            Loading salary registry...
          </div>
        ) : payrollRegister.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-500 italic flex flex-col items-center gap-2">
            <AlertCircle size={20} className="text-slate-600" />
            No active associates deployed to this plant client.
          </div>
        ) : (
          <div className="overflow-x-auto">
              <table className="data-table text-left">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Monthly Gross</th>
                  <th>EPF (12%)</th>
                  <th>ESIC (0.75%)</th>
                  <th>PT</th>
                  <th>TDS (5%)</th>
                  <th>Net Wages</th>
                  <th>Salary Credit A/C</th>
                  <th>Disburse Status</th>
                </tr>
              </thead>
              <tbody>
                {payrollRegister.map((record, i) => (
                  <tr key={record.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
                             style={{ background: getAvatarBg(record.employeeName) }}>
                          {getInitials(record.employeeName)}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-300 block">{record.employeeName}</span>
                          <span className="text-[9px] text-slate-500 block">{record.client}</span>
                        </div>
                      </div>
                    </td>
                    <td className="text-xs font-mono font-bold text-slate-300">{formatCurrency(record.grossSalary)}</td>
                    <td className="text-xs font-mono text-slate-400">{formatCurrency(record.epf)}</td>
                    <td className="text-xs font-mono text-slate-400">{formatCurrency(record.esic)}</td>
                    <td className="text-xs font-mono text-slate-400">{formatCurrency(record.pt)}</td>
                    <td className="text-xs font-mono text-slate-400">{formatCurrency(record.tds)}</td>
                    <td className="text-xs font-mono font-bold text-indigo-400">{formatCurrency(record.netSalary)}</td>
                    <td>
                      {record.activeBankName ? (
                        <div>
                          <span className="text-xs font-bold text-slate-200 block">{record.activeBankName}</span>
                          <span className="text-[10px] font-mono text-slate-400 block">{record.activeBankAccount}</span>
                          {record.activeBankVerified ? (
                            <span className="text-[9px] font-bold text-emerald-400 flex items-center gap-0.5 mt-0.5">
                              <CheckCircle2 size={9} /> Verified
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold text-amber-400 flex items-center gap-0.5 mt-0.5">
                              <AlertCircle size={9} /> Unverified
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] text-amber-400 font-semibold flex items-center gap-1">
                          <AlertCircle size={11} /> No active bank
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                        record.status === 'paid' ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/30' :
                        'bg-slate-800 text-slate-400 border-slate-700'
                      }`}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}
