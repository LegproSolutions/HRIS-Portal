import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedModal } from '@/components/animations';
import {
  Building2, Plus, Search, Filter, ArrowUpRight, Users, Clock,
  CheckCircle2, AlertCircle, ChevronDown, MoreHorizontal, Edit,
  Trash2, Eye, TrendingUp, Calendar, Phone, Mail, MapPin, RefreshCw,
} from 'lucide-react';
import { useClientStore } from '@/stores/clientStore';
import { clientService } from '@/services/clientService';
import { useUIStore } from '@/stores/uiStore';
import type { Client } from '@/types/client';

const INDUSTRY_COLORS: Record<string, string> = {
  'Heavy Machinery & Agriculture': '#4F46E5',
  'Consumer Electronics': '#06B6D4',
  'FMCG & Diversified': '#10B981',
  'Electronics Manufacturing': '#F59E0B',
  'Automotive Components': '#EF4444',
  'Auto Components': '#EC4899',
};

const getIndustryColor = (industry: string) =>
  INDUSTRY_COLORS[industry] ?? '#8B5CF6';

const getStatusStyle = (status: string) => {
  switch (status) {
    case 'active':   return { bg: 'rgba(16,185,129,0.12)', text: '#10B981', dot: '#10B981' };
    case 'inactive': return { bg: 'rgba(100,116,139,0.12)', text: '#64748B', dot: '#64748B' };
    case 'suspended':return { bg: 'rgba(239,68,68,0.12)',  text: '#EF4444', dot: '#EF4444' };
    default:         return { bg: 'rgba(99,102,241,0.12)', text: '#6366F1', dot: '#6366F1' };
  }
};

function ClientCard({ client, onView, onEdit, onDelete }: {
  client: Client;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const statusStyle = getStatusStyle(client.status);
  const indColor = getIndustryColor(client.industry);
  const isInternal = client.organizationType === 'INTERNAL';
  const contractEnd = client.contractEndDate ? new Date(client.contractEndDate) : null;
  const today = new Date();
  const daysLeft = contractEnd ? Math.ceil((contractEnd.getTime() - today.getTime()) / (1000 * 3600 * 24)) : 0;
  const contractWarning = !isInternal && daysLeft < 60 && daysLeft > 0;
  const contractExpired = !isInternal && daysLeft <= 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -4, boxShadow: '0 20px 60px rgba(0,0,0,0.18)' }}
      transition={{ duration: 0.2 }}
      className="relative rounded-2xl overflow-hidden cursor-pointer group"
      style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border-color)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
      }}
    >
      {/* Top color strip */}
      <div className="h-1" style={{ background: indColor }} />

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0"
              style={{ background: `linear-gradient(135deg, ${indColor}cc, ${indColor})` }}
            >
              {client.clientCode.slice(0, 2)}
            </div>
            <div>
              <div className="font-bold text-sm leading-tight" style={{ color: 'var(--text-primary)' }}>
                {client.clientName}
              </div>
              <div className="text-xs mt-1 font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {client.clientCode}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide"
              style={{ background: statusStyle.bg, color: statusStyle.text }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: statusStyle.dot }} />
              {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
            </span>
            <div className="relative">
              <button
                onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-black/10 transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <MoreHorizontal size={15} />
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: -4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute right-0 top-8 w-36 rounded-xl shadow-xl overflow-hidden z-20"
                    style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
                  >
                    <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onView(); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-black/5 transition-colors font-medium"
                      style={{ color: 'var(--text-primary)' }}>
                      <Eye size={13} /> View Details
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onEdit(); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-black/5 transition-colors font-medium"
                      style={{ color: 'var(--text-primary)' }}>
                      <Edit size={13} /> Edit
                    </button>
                    <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />
                    <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDelete(); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-red-500">
                      <Trash2 size={13} /> Delete
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Industry tag */}
        <div className="text-[11px] mb-4 px-2.5 py-1 rounded-md inline-block font-semibold"
          style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
          {client.industry}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {[
            { label: 'Total', value: client.totalEmployees || 0, icon: Users, color: '#4F46E5' },
            { label: 'Active', value: client.activeEmployees || 0, icon: CheckCircle2, color: '#10B981' },
            { label: 'Pending', value: client.pendingApprovals || 0, icon: Clock, color: '#F59E0B' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl p-2.5 text-center flex flex-col items-center justify-center"
              style={{ background: `${stat.color}15` }}>
              <div className="text-lg font-extrabold" style={{ color: stat.color }}>{stat.value}</div>
              <div className="text-[10px] font-semibold mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Contact */}
        <div className="space-y-1.5 mb-5">
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            <Phone size={12} className="shrink-0" />
            <span className="truncate">{client.contactPerson} · {client.contactNumber}</span>
          </div>
          {client.email && (
            <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              <Mail size={12} className="shrink-0" />
              <span className="truncate">{client.email}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            <MapPin size={12} className="shrink-0" />
            <span className="truncate">{(client.address || '').split(',').slice(-2).join(', ').trim()}</span>
          </div>
        </div>

        {/* Contract */}
        {!isInternal ? (
          <div className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium ${
            contractExpired ? 'bg-red-50 dark:bg-red-900/20' :
            contractWarning ? 'bg-amber-50 dark:bg-amber-900/20' : ''
          }`}
            style={!contractExpired && !contractWarning ? { background: 'var(--bg-primary)', border: '1px solid var(--border-color)' } : { border: '1px solid transparent' }}
          >
            <div className="flex items-center gap-1.5" style={{ color: contractExpired ? '#EF4444' : contractWarning ? '#F59E0B' : 'var(--text-secondary)' }}>
              <Calendar size={12} />
              <span>Contract until {client.contractEndDate ? new Date(client.contractEndDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</span>
            </div>
            {contractWarning && !contractExpired && (
              <span className="text-amber-600 font-bold">{daysLeft}d left</span>
            )}
            {contractExpired && (
              <span className="text-red-500 font-bold">Expired</span>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium"
            style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}
          >
            <div className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <Building2 size={12} />
              <span>Internal Company (Legpro)</span>
            </div>
          </div>
        )}
      </div>

      {/* View button overlay on hover */}
      <div
        className="absolute inset-x-0 bottom-0 h-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ background: `linear-gradient(to top, ${indColor}22, transparent)` }}
      >
        <button
          onClick={onView}
          className="flex items-center gap-1 text-xs font-semibold"
          style={{ color: indColor }}
        >
          View Details <ArrowUpRight size={13} />
        </button>
      </div>
    </motion.div>
  );
}

export default function ClientListPage() {
  const navigate = useNavigate();
  const { clients, fetchClients, isLoading, removeClient } = useClientStore();
  const { addToast } = useUIStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  const filtered = clients.filter((c) => {
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchSearch = !search ||
      c.clientName.toLowerCase().includes(search.toLowerCase()) ||
      c.clientCode.toLowerCase().includes(search.toLowerCase()) ||
      c.industry.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  }).sort((a, b) => {
    const isALegpro = a.clientName.toLowerCase().includes('legpro') || a.clientCode === 'LEG001';
    const isBLegpro = b.clientName.toLowerCase().includes('legpro') || b.clientCode === 'LEG001';
    if (isALegpro && !isBLegpro) return -1;
    if (!isALegpro && isBLegpro) return 1;

    const isACnh = a.clientName.toLowerCase().includes('cnh') || a.clientCode === 'CNH707';
    const isBCnh = b.clientName.toLowerCase().includes('cnh') || b.clientCode === 'CNH707';
    if (isACnh && !isBCnh) return -1;
    if (!isACnh && isBCnh) return 1;

    return 0;
  });

  const totalEmployees = clients.reduce((s, c) => s + (c.totalEmployees || 0), 0);
  const activeClients  = clients.filter((c) => c.status === 'active').length;
  const activeContracts = clients.filter((c) => c.status === 'active' && c.organizationType !== 'INTERNAL').length;
  const externalClientsCount = clients.filter((c) => c.organizationType !== 'INTERNAL').length;
  const pendingTotal   = clients.reduce((s, c) => s + (c.pendingApprovals || 0), 0);

  const handleDelete = async (id: string) => {
    try {
      const res = await clientService.delete(id);
      
      // Decode Base64 zip to trigger a file download in the browser
      if (res && res.backupData && res.backupFileName) {
        const binaryString = atob(res.backupData);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'application/zip' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = res.backupFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      
      removeClient(id);
      addToast({
        title: 'Client Deleted Successfully',
        description: 'The client and all associated employee records, documents, attendance, payroll data, onboarding data, and related information have been permanently deleted. A backup was generated successfully before deletion.',
        variant: 'success'
      });
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || 'Failed to delete client.';
      addToast({ title: 'Error', description: errMsg, variant: 'error' });
    }
    setDeleteConfirm(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Client Management
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Manage LEGPRO's client portfolio — configure onboarding, forms, and contracts
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/clients/new')}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
          style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)' }}
        >
          <Plus size={16} /> Add Client
        </motion.button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Clients', value: clients.length, icon: Building2, color: '#4F46E5', sub: `${activeClients} active` },
          { label: 'Total Workforce', value: totalEmployees.toLocaleString(), icon: Users, color: '#06B6D4', sub: 'across all clients' },
          { label: 'Pending Approvals', value: pendingTotal, icon: Clock, color: '#F59E0B', sub: 'awaiting HR review' },
          { label: 'Active Contracts', value: activeContracts, icon: TrendingUp, color: '#10B981', sub: `of ${externalClientsCount} external` },
        ].map((kpi) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4, boxShadow: '0 12px 24px -10px rgba(0,0,0,0.1)' }}
            transition={{ duration: 0.2 }}
            className="rounded-xl p-4 relative overflow-hidden group cursor-default"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
          >
            {/* Subtle background decoration */}
            <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full opacity-[0.03] group-hover:opacity-[0.06] transition-opacity pointer-events-none"
              style={{ background: kpi.color }} />

            <div className="flex justify-between items-start relative z-10">
              <div className="flex flex-col">
                <div className="text-xs font-bold mb-0.5" style={{ color: 'var(--text-secondary)' }}>{kpi.label}</div>
                <div className="text-2xl font-extrabold tracking-tight mb-2" style={{ color: 'var(--text-primary)' }}>
                  {kpi.value}
                </div>
                <div className="text-[10px] font-bold inline-flex items-center self-start px-2 py-0.5 rounded"
                  style={{ background: `${kpi.color}15`, color: kpi.color }}>
                  {kpi.sub}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3"
                style={{ background: `linear-gradient(135deg, ${kpi.color}22, ${kpi.color}05)`, border: `1px solid ${kpi.color}33` }}>
                <kpi.icon size={18} style={{ color: kpi.color }} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filters & Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
          <input
            placeholder="Search clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filtered.length > 0) {
                navigate(`/clients/${filtered[0].id}`);
              }
            }}
            className="w-full pl-9 pr-3 h-9 rounded-xl text-sm outline-none"
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
          {['all', 'active', 'inactive', 'suspended'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={statusFilter === s
                ? { background: '#4F46E5', color: '#fff' }
                : { color: 'var(--text-secondary)' }}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        <button
          onClick={() => fetchClients()}
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all hover:scale-105"
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}
          title="Refresh"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
        </button>

        <span className="text-xs ml-auto" style={{ color: 'var(--text-secondary)' }}>
          {filtered.length} of {clients.length} clients
        </span>
      </div>

      {/* Client Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-2xl h-72 animate-pulse" style={{ background: 'var(--bg-secondary)' }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Building2 size={48} style={{ color: 'var(--text-secondary)', opacity: 0.3 }} />
          <p className="mt-4 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            {search ? 'No clients match your search' : 'No clients found'}
          </p>
          {!search && (
            <button
              onClick={() => navigate('/clients/new')}
              className="mt-4 flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white"
              style={{ background: '#4F46E5' }}
            >
              <Plus size={15} /> Add First Client
            </button>
          )}
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <AnimatePresence>
            {filtered.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                onView={() => navigate(`/clients/${client.id}`)}
                onEdit={() => navigate(`/clients/${client.id}/edit`)}
                onDelete={() => setDeleteConfirm(client.id)}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (() => {
          const targetClient = clients.find(c => c.id === deleteConfirm);
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 overflow-y-auto py-8"
              onClick={() => setDeleteConfirm(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg rounded-2xl p-6 shadow-2xl my-auto"
                style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
              >
                <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
                  <AlertCircle size={22} className="text-red-500" />
                </div>
                <h3 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                  Delete Client
                </h3>
                
                <div className="space-y-4 mb-6">
                  <div className="p-3.5 rounded-xl text-xs space-y-1.5" style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-400">Client Name:</span>
                      <span className="font-bold text-slate-200">{targetClient?.clientName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold text-slate-400">Employees:</span>
                      <span className="font-bold text-red-400">{targetClient?.totalEmployees ?? 0}</span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-red-400 mb-2 uppercase tracking-wider">The following data will be permanently deleted:</h4>
                    <ul className="text-xs space-y-1 text-slate-300 grid grid-cols-2 gap-x-4 pl-4 list-disc">
                      <li>Client Profile</li>
                      <li>Employee Records</li>
                      <li>Employee Login Accounts</li>
                      <li>Employee Documents</li>
                      <li>Onboarding Data</li>
                      <li>Attendance Records</li>
                      <li>Leave Records</li>
                      <li>Payroll Records</li>
                      <li>Salary History</li>
                      <li>Bank Details</li>
                      <li>Approval History</li>
                      <li>Uploaded Documents</li>
                      <li>Reports</li>
                      <li>Client Configuration</li>
                      <li>Form Builder Configuration</li>
                      <li>Role Assignments (Client-specific)</li>
                      <li>Any other client-related records</li>
                    </ul>
                  </div>

                  <p className="text-[11px] text-yellow-500 font-semibold bg-yellow-500/10 p-2.5 rounded-xl border border-yellow-500/20">
                    ⚠️ A backup will be generated before deletion. This action cannot be undone.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setDeleteConfirm(null)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold border"
                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleDelete(deleteConfirm)}
                    className="flex-[1.5] py-2.5 rounded-xl text-xs font-bold text-white bg-red-500 hover:bg-red-600 transition-colors"
                  >
                    Generate Backup & Delete
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
