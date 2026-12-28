import React, { useState, useEffect } from 'react';
import { Send, CreditCard, Info } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { getMyProfileUpdateRequests, cancelProfileUpdateRequest } from '@/services/employeeService';
import { ProfileUpdateRequest } from '@/types';

const REQUEST_STATUS_UI = {
  PENDING: { label: 'Pending HR Review', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  APPROVED: { label: 'Approved', color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  REJECTED: { label: 'Rejected', color: '#f43f5e', bg: 'rgba(244,63,94,0.12)' },
  CANCELLED: { label: 'Cancelled', color: '#64748b', bg: 'rgba(100,116,139,0.12)' },
};

export default function MyRequestsPage() {
  const { addToast } = useUIStore();
  const [myRequests, setMyRequests] = useState<ProfileUpdateRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  useEffect(() => {
    fetchMyRequests();
  }, []);

  async function fetchMyRequests() {
    setLoadingRequests(true);
    try {
      const requests = await getMyProfileUpdateRequests();
      setMyRequests(requests);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingRequests(false);
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4 lg:p-6">
      <div>
        <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>My Requests</h2>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Track all your profile change requests and their approval status</p>
      </div>

      <div className="rounded-2xl border p-6 space-y-6" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
        {loadingRequests ? (
          <div className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            <div className="animate-spin w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full mx-auto mb-2" />
            Loading your requests...
          </div>
        ) : myRequests.length === 0 ? (
          <div className="py-12 text-center" style={{ color: 'var(--text-muted)' }}>
            <Send size={40} className="mx-auto mb-3 opacity-20" />
            <p className="text-sm font-semibold">No update requests yet</p>
            <p className="text-xs mt-1">Your submitted requests will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myRequests.map((req) => {
              const statusMeta = (REQUEST_STATUS_UI as any)[req.status] ?? { label: req.status, color: '#64748b', bg: 'rgba(100,116,139,0.12)' };
              return (
                <div key={req.id} className="p-4 rounded-2xl border" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: statusMeta.bg }}>
                        <CreditCard size={18} style={{ color: statusMeta.color }} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold" style={{ color: 'var(--text-muted)' }}>{req.requestNo}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: statusMeta.bg, color: statusMeta.color }}>
                            {statusMeta.label}
                          </span>
                        </div>
                        <p className="text-sm font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                          {req.requestType === 'BANK_DETAILS' ? 'Bank Details Update' : req.requestType.replace(/_/g, ' ')}
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          Submitted {new Date(req.submittedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {req.status === 'PENDING' && (
                        <button
                          onClick={async () => {
                            try {
                              await cancelProfileUpdateRequest(req.id);
                              addToast({ title: 'Request Cancelled', description: 'Your update request has been cancelled.', variant: 'default' });
                              fetchMyRequests();
                            } catch (err: any) {
                              addToast({ title: 'Error', description: err.message, variant: 'error' });
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                          style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                  {(req.status === 'REJECTED' || req.status === 'APPROVED') && req.hrRemarks && (
                    <div className="mt-4 p-3 rounded-xl border" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                      <p className="text-xs font-semibold mb-1 flex items-center gap-1" style={{ color: 'var(--text-primary)' }}>
                        <Info size={12} /> HR Remarks
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{req.hrRemarks}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
