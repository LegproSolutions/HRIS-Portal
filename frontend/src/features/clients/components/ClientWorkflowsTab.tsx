import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Clock, Calendar, DollarSign, LogOut, Settings2, X, Save,
  ChevronDown, ChevronRight, AlertCircle,
  CheckCircle2, Play, UserCheck, FileText, ArrowRight, Zap, Shield,
  Building2, CreditCard, Briefcase, Activity
} from 'lucide-react';
import { api } from '@/services/api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ClientWorkflowsTabProps {
  client: { id: string; clientName: string };
}

// ─── Component ────────────────────────────────────────────────────────────────

export const ClientWorkflowsTab: React.FC<ClientWorkflowsTabProps> = ({ client }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    let isMounted = true;
    
    const fetchWorkflows = async () => {
      try {
        setLoading(true);
        setError(null);
        // Uses the real backend API, no mock data
        const response = await api.get(`/clients/${client.id}/workflows`);
        if (isMounted) {
          setData(response.data);
          setLoading(false);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error('Failed to fetch client workflows', err);
          setError('Unable to load workflows. Please try again.');
          setLoading(false);
        }
      }
    };
    
    fetchWorkflows();
    
    return () => { isMounted = false; };
  }, [client.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] rounded-2xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
        <Activity className="animate-spin mb-4" size={32} style={{ color: '#6366F1' }} />
        <p className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>Loading workflows...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] rounded-2xl" style={{ background: 'var(--bg-secondary)', border: '1px dashed #EF4444' }}>
        <AlertCircle size={40} className="mb-3" style={{ color: '#EF4444', opacity: 0.8 }} />
        <p className="text-sm font-bold text-red-500">{error}</p>
      </div>
    );
  }

  const { summary, configuredWorkflows, pendingActions, workflowHistory } = data;

  return (
    <div className="space-y-6">
      {/* 1. Workflow Summary */}
      <section>
        <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Workflow Summary</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total Workflows', value: summary.total, color: '#6366F1', bg: 'rgba(99,102,241,0.08)' },
            { label: 'Active', value: summary.active, color: '#10B981', bg: 'rgba(16,185,129,0.08)' },
            { label: 'Draft', value: summary.draft, color: '#F59E0B', bg: 'rgba(245,158,11,0.08)' },
            { label: 'Inactive', value: summary.inactive, color: '#94A3B8', bg: 'rgba(148,163,184,0.08)' },
            { label: 'Pending Approvals', value: summary.pendingApprovals, color: '#EF4444', bg: 'rgba(239,68,68,0.08)' },
          ].map(stat => (
            <div key={stat.label} className="rounded-2xl p-4 flex flex-col gap-0.5 text-center" style={{ background: stat.bg, border: `1px solid ${stat.color}22` }}>
              <span className="text-xl font-extrabold" style={{ color: stat.color }}>{stat.value}</span>
              <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Configured Workflows */}
      <section>
        <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Configured Workflows</h3>
        {configuredWorkflows.length === 0 ? (
          <div className="rounded-2xl p-8 flex flex-col items-center justify-center text-center" style={{ background: 'var(--bg-secondary)', border: '1px dashed var(--border-color)' }}>
            <Settings2 size={32} className="mb-3" style={{ color: 'var(--text-secondary)', opacity: 0.4 }} />
            <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>No workflows configured</p>
            <p className="text-xs mt-1 max-w-sm" style={{ color: 'var(--text-secondary)' }}>
              No workflows have been configured for this client yet. Use the global workflow builder to assign workflows.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl" style={{ border: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr style={{ background: 'var(--bg-primary)' }}>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Workflow</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Type</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Trigger</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Approval Flow</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Status</th>
                    <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-right" style={{ color: 'var(--text-secondary)' }}>Action</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {configuredWorkflows.map((wf: any) => (
                  <tr key={wf.id} className="hover:bg-black/5 transition-colors">
                    <td className="px-4 py-3 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{wf.name}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>{wf.type}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>{wf.trigger}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>{wf.approvalFlow}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: 'rgba(16,185,129,0.12)', color: '#10B981' }}>{wf.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <button className="text-xs font-semibold hover:underline" style={{ color: '#4F46E5' }}>View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 9. Pending Workflow Actions */}
      <section>
        <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Pending Workflow Actions</h3>
        {pendingActions.length === 0 ? (
          <div className="rounded-2xl p-6 flex flex-col items-center justify-center text-center" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
            <CheckCircle2 size={24} className="mb-2" style={{ color: '#10B981', opacity: 0.7 }} />
            <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>All caught up</p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>No pending workflow actions require attention.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl" style={{ border: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr style={{ background: 'var(--bg-primary)' }}>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Employee</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Workflow</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Current Step</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Pending With</th>
                  <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {pendingActions.map((action: any) => (
                  <tr key={action.id} className="hover:bg-black/5 transition-colors cursor-pointer" onClick={() => action.actionUrl && navigate(action.actionUrl)}>
                    <td className="px-4 py-3">
                      <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{action.employeeName}</div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{action.employeeCode}</div>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{action.workflowName}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: 'var(--text-secondary)' }}>{action.currentStep}</td>
                    <td className="px-4 py-3 text-sm font-semibold" style={{ color: '#6366F1' }}>{action.pendingWith}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: 'rgba(245,158,11,0.12)', color: '#F59E0B' }}>
                        {action.status}
                      </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button 
                          onClick={() => window.open(action.actionUrl, '_blank')}
                          className="text-xs font-semibold hover:underline" 
                          style={{ color: '#4F46E5' }}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 11. Workflow History */}
      <section>
        <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Workflow History</h3>
        {workflowHistory.length === 0 ? (
          <div className="rounded-2xl p-6 text-center" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>No history available.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {workflowHistory.map((hist: any) => (
              <div key={hist.id} className="flex gap-4">
                <div className="w-24 shrink-0 text-xs text-right" style={{ color: 'var(--text-secondary)' }}>
                  {new Date(hist.date).toLocaleString()}
                </div>
                <div className="flex-1 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{hist.user}</p>
                  <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>{hist.action}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};
