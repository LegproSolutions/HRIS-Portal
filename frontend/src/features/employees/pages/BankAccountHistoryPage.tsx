import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, History, FileText } from 'lucide-react';
import { getBankHistory } from '@/services/profileUpdateService';
import { useUIStore } from '@/stores/uiStore';

export default function BankAccountHistoryPage() {
  const { addToast } = useUIStore();
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

	  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const data = await getBankHistory('me');
      const bankList = data.bankAccounts || [];
      const approvedRequests = (data.requests || []).filter((request: any) =>
        request.requestType === 'BANK_DETAILS' && request.status === 'APPROVED'
      );
      const displayHistory = bankList.map((bank: any) => {
        const request = approvedRequests.find((approved: any) =>
          approved.requestedValues?.accountNumber === bank.accountNumber
        );
        const isActive = Boolean(bank.isPrimary && !bank.deletedAt);
        return {
          id: bank.id,
          bankName: bank.bankName,
          accountNumber: String(bank.accountNumber || ''),
          ifscCode: bank.ifscCode,
          status: isActive ? 'ACTIVE' : 'INACTIVE',
          isPrimary: isActive,
          activeFrom: bank.createdAt
            ? new Date(bank.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
            : '—',
          activeUntil: bank.deletedAt
            ? new Date(bank.deletedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
            : 'Present',
          sourceOrigin: request ? 'Employee Self-Service' : 'Bank Account Record',
          docName: request?.proofDocumentName || 'No document attached',
        };
      });
      
      setHistory(displayHistory);
    } catch (error: any) {
      addToast({ title: 'Error', description: error.message || 'Failed to fetch history', variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <Link to="/profile" className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold" style={{color: 'var(--text-primary)'}}>Bank Account History</h1>
          <p className="text-sm" style={{color: 'var(--text-muted)'}}>Historical bank accounts preserved for audit and compliance (Read Only)</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading history...</div>
        ) : history.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No history found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b bg-slate-50/50 dark:bg-slate-800/20 text-xs uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700/50">
                  <th className="py-3 px-4">Bank Name & Details</th>
                  <th className="py-3 px-4">Account Number</th>
                  <th className="py-3 px-4">Source / Origin</th>
                  <th className="py-3 px-4">Active Period</th>
                  <th className="py-3 px-4">Payroll Account</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Document / Cheque</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-900 dark:text-slate-100 block">{item.bankName}</span>
                      <span className="text-xs text-slate-500 font-mono mt-0.5">IFSC: {item.ifscCode}</span>
                    </td>
                    <td className="py-4 px-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                      •••• •••• {item.accountNumber.slice(-4)}
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-indigo-50/50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/30">
                        {item.sourceOrigin}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-slate-600 dark:text-slate-400">
                      {item.activeFrom} — {item.activeUntil}
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${item.isPrimary ? 'bg-emerald-50/50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                        {item.isPrimary ? 'YES (Primary)' : 'NO (Previous)'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${item.status === 'ACTIVE' ? 'bg-emerald-50/50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/30' : 'bg-amber-50/50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/30'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 font-semibold cursor-pointer hover:underline">
                        <FileText size={14} /> {item.docName}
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
