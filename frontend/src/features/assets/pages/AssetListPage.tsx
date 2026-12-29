import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Package, Search, Plus, CheckCircle2, Wrench, Archive, Loader2, X, AlertCircle } from 'lucide-react';
import { api } from '@/services/api';
import { formatCurrency } from '@/lib/utils';
import { useUIStore } from '@/stores/uiStore';

// ── Status config ─────────────────────────────────────────────
const statusConfig: Record<string, { badgeClass: string; label: string }> = {
  AVAILABLE:   { badgeClass: 'badge-success',  label: 'Available' },
  ASSIGNED:    { badgeClass: 'badge-info',     label: 'Assigned' },
  MAINTENANCE: { badgeClass: 'badge-warning',  label: 'Maintenance' },
  RETIRED:     { badgeClass: 'badge-neutral',  label: 'Retired' },
  LOST:        { badgeClass: 'badge-danger',   label: 'Lost' },
  DISPOSED:    { badgeClass: 'badge-neutral',  label: 'Disposed' },
};

const conditionBadge: Record<string, string> = {
  EXCELLENT: 'badge-success',
  GOOD:      'badge-info',
  FAIR:      'badge-warning',
  POOR:      'badge-danger',
  DAMAGED:   'badge-danger',
};

const ALL_STATUSES = ['all', 'AVAILABLE', 'ASSIGNED', 'MAINTENANCE', 'RETIRED', 'LOST', 'DISPOSED'];
const ALL_CATEGORIES = [
  'All', 'LAPTOP', 'DESKTOP', 'MOBILE', 'TABLET', 'MONITOR',
  'KEYBOARD', 'MOUSE', 'HEADSET', 'CHAIR', 'DESK', 'CHARGER', 'ACCESSORY', 'OTHER',
];

// ── Add Asset Modal ────────────────────────────────────────────
interface AddAssetModalProps {
  onClose: () => void;
  onSaved: () => void;
}
function AddAssetModal({ onClose, onSaved }: AddAssetModalProps) {
  const { addToast } = useUIStore();
  const [form, setForm] = useState({
    name: '', assetTag: '', category: 'LAPTOP', brand: '', model: '',
    serialNumber: '', status: 'AVAILABLE', condition: 'GOOD',
    purchaseDate: '', purchasePrice: '', location: '', notes: '',
  });
  const [customCategory, setCustomCategory] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.assetTag) {
      addToast({ title: 'Required fields missing', description: 'Name and Asset Tag are required.', variant: 'error' });
      return;
    }
    
    // Use custom category if 'OTHER' is selected and text is provided
    let finalCategory = form.category;
    if (form.category === 'OTHER' && customCategory.trim()) {
      finalCategory = customCategory.trim();
    }
    
    try {
      setSaving(true);
      await api.post('/helpdesk/assets', {
        ...form,
        category: finalCategory,
        purchasePrice: form.purchasePrice ? parseFloat(form.purchasePrice) : undefined,
        purchaseDate: form.purchaseDate || undefined,
      });
      addToast({ title: 'Asset Added', description: `${form.name} has been registered.`, variant: 'success' });
      onSaved();
    } catch (err: any) {
      addToast({ title: 'Error', description: err.response?.data?.message || 'Failed to add asset.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-2xl shadow-2xl w-full max-w-lg mx-4 p-6 overflow-y-auto max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <X size={18} />
        </button>
        <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Add New Asset</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Asset Name *</label>
              <input className="input-field text-xs" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Dell Laptop" required />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Asset Tag *</label>
              <input className="input-field text-xs" value={form.assetTag} onChange={e => set('assetTag', e.target.value)} placeholder="e.g. AST-0012" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Category</label>
              <select className="input-field text-xs" value={form.category} onChange={e => set('category', e.target.value)}>
                {ALL_CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Condition</label>
              <select className="input-field text-xs" value={form.condition} onChange={e => set('condition', e.target.value)}>
                {['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          {form.category === 'OTHER' && (
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Custom Category Name *</label>
              <input 
                className="input-field text-xs" 
                value={customCategory} 
                onChange={e => setCustomCategory(e.target.value)} 
                placeholder="e.g. Projector, Router, Whiteboard" 
                required 
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Brand</label>
              <input className="input-field text-xs" value={form.brand} onChange={e => set('brand', e.target.value)} placeholder="e.g. Dell" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Model</label>
              <input className="input-field text-xs" value={form.model} onChange={e => set('model', e.target.value)} placeholder="e.g. Latitude 5520" />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Serial Number</label>
            <input className="input-field text-xs" value={form.serialNumber} onChange={e => set('serialNumber', e.target.value)} placeholder="Manufacturer serial number" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Purchase Date</label>
              <input type="date" className="input-field text-xs" value={form.purchaseDate} onChange={e => set('purchaseDate', e.target.value)} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Purchase Value (₹)</label>
              <input type="number" className="input-field text-xs" value={form.purchasePrice} onChange={e => set('purchasePrice', e.target.value)} placeholder="0.00" />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Location</label>
            <input className="input-field text-xs" value={form.location} onChange={e => set('location', e.target.value)} placeholder="e.g. Head Office, Store Room" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Notes</label>
            <textarea className="input-field text-xs resize-none" rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Any additional information..." />
          </div>
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 rounded-xl border text-xs font-semibold" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60 flex items-center justify-center gap-2">
              {saving ? <><Loader2 size={13} className="animate-spin" /> Saving...</> : 'Save Asset'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Assign Asset Modal ─────────────────────────────────────────
interface AssignAssetModalProps {
  asset: any;
  onClose: () => void;
  onAssigned: () => void;
}
function AssignAssetModal({ asset, onClose, onAssigned }: AssignAssetModalProps) {
  const { addToast } = useUIStore();
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadEmployees() {
      try {
        const res = await api.get('/employees', { params: { limit: 1000 } });
        // Handle different possible response structures
        let rawEmployees = [];
        const data = res.data?.data;
        if (Array.isArray(data)) rawEmployees = data;
        else if (data?.employees && Array.isArray(data.employees)) rawEmployees = data.employees;
        
        // Filter: Only Internal (no clientId) and Active/Probation employees
        const internalActiveEmployees = rawEmployees.filter((emp: any) => {
          const isActive = emp.status === 'ACTIVE' || emp.status === 'active' || emp.status === 'PROBATION' || emp.status === 'probation';
          const isInternal = !emp.clientId && !emp.client;
          return isActive && isInternal;
        });
        
        setEmployees(internalActiveEmployees);
      } catch (err) {
        console.error('Failed to load employees', err);
        setEmployees([]);
      } finally {
        setLoading(false);
      }
    }
    loadEmployees();
  }, []);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeId) {
      addToast({ title: 'Please select an employee', variant: 'warning' });
      return;
    }
    try {
      setSaving(true);
      await api.post(`/helpdesk/assets/${asset.id}/assign`, { employeeId: selectedEmployeeId });
      addToast({ title: 'Asset Assigned', description: `${asset.name} assigned successfully.`, variant: 'success' });
      onAssigned();
    } catch (err: any) {
      addToast({ title: 'Error', description: err.response?.data?.message || 'Failed to assign asset.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="relative bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <X size={18} />
        </button>
        <h2 className="text-base font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Assign Asset</h2>
        <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>{asset.name} ({asset.assetTag})</p>

        {loading ? (
          <div className="flex justify-center py-4"><Loader2 className="animate-spin text-indigo-500" size={24} /></div>
        ) : (
          <form onSubmit={handleAssign} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Select Employee</label>
              <select 
                className="input-field text-xs" 
                value={selectedEmployeeId} 
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                required
              >
                <option value="">-- Choose Employee --</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.fullName || emp.displayName} ({emp.employeeId || 'No ID'})</option>
                ))}
              </select>
            </div>
            
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={onClose} className="flex-1 py-2 rounded-xl border text-xs font-semibold" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                Cancel
              </button>
              <button type="submit" disabled={saving || !selectedEmployeeId} className="flex-1 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60 flex items-center justify-center gap-2">
                {saving ? <><Loader2 size={13} className="animate-spin" /> Assigning...</> : 'Assign'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ── Return Asset Modal ─────────────────────────────────────────
interface ReturnAssetModalProps {
  asset: any;
  onClose: () => void;
  onReturned: () => void;
}
function ReturnAssetModal({ asset, onClose, onReturned }: ReturnAssetModalProps) {
  const { addToast } = useUIStore();
  const [reasonCategory, setReasonCategory] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const RETURN_REASONS = [
    'Client Project Ended',
    'Employee Resigned / Terminated',
    'Asset Damaged / Faulty',
    'Asset Upgrade / Replacement',
    'Internal Transfer',
    'Other'
  ];

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonCategory) {
      addToast({ title: 'Please select a return reason', variant: 'warning' });
      return;
    }
    const assignmentId = asset.assignments?.find((a: any) => a.isActive)?.id;
    if (!assignmentId) {
      addToast({ title: 'No active assignment found', variant: 'error' });
      return;
    }
    
    try {
      setSaving(true);
      const finalNotes = reason ? `${reasonCategory} - ${reason}` : reasonCategory;
      await api.post(`/helpdesk/assets/assignments/${assignmentId}/return`, { notes: finalNotes });
      addToast({ title: 'Asset Returned', description: `${asset.name} has been returned successfully.`, variant: 'success' });
      onReturned();
    } catch (err: any) {
      addToast({ title: 'Error', description: err.response?.data?.message || 'Failed to return asset.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="relative bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <X size={18} />
        </button>
        <h2 className="text-base font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Return Asset</h2>
        <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>{asset.name} ({asset.assetTag})</p>

        <form onSubmit={handleReturn} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Return Reason *</label>
            <select 
              className="input-field text-xs" 
              value={reasonCategory} 
              onChange={(e) => setReasonCategory(e.target.value)}
              required
            >
              <option value="">-- Select Reason --</option>
              {RETURN_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">Additional Notes</label>
            <textarea 
              className="input-field text-xs resize-none" 
              rows={2}
              placeholder="Any other details? (Optional)"
              value={reason} 
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 rounded-xl border text-xs font-semibold" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
              Cancel
            </button>
            <button type="submit" disabled={saving || !reasonCategory} className="flex-1 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60 flex items-center justify-center gap-2">
              {saving ? <><Loader2 size={13} className="animate-spin" /> Returning...</> : 'Return Asset'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────
export default function AssetListPage() {
  const { addToast } = useUIStore();
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [assetToAssign, setAssetToAssign] = useState<any>(null);
  const [assetToReturn, setAssetToReturn] = useState<any>(null);

  const fetchAssets = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/helpdesk/assets', { params: { limit: 1000 } });
      setAssets(res.data.data?.assets || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load assets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAssets(); }, []);

  // Stats from live data
  const stats = useMemo(() => {
    const total = assets.length;
    const available = assets.filter(a => a.status === 'AVAILABLE').length;
    const assigned = assets.filter(a => a.status === 'ASSIGNED').length;
    const maintenance = assets.filter(a => a.status === 'MAINTENANCE').length;
    return [
      { label: 'Total Assets',  value: total,       color: '#4F46E5', bg: 'rgba(79,70,229,0.12)' },
      { label: 'Available',     value: available,   color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
      { label: 'Assigned',      value: assigned,    color: '#06B6D4', bg: 'rgba(6,182,212,0.12)' },
      { label: 'Maintenance',   value: maintenance, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
    ];
  }, [assets]);

  // Unique categories from real data
  const categories = useMemo(() => {
    const cats = Array.from(new Set(assets.map(a => a.category).filter(Boolean)));
    return ['All', ...cats];
  }, [assets]);

  const filtered = useMemo(() => {
    return assets.filter(a => {
      const q = search.toLowerCase();
      const matchSearch = !search ||
        (a.name || '').toLowerCase().includes(q) ||
        (a.assetTag || '').toLowerCase().includes(q) ||
        (a.serialNumber || '').toLowerCase().includes(q) ||
        (a.brand || '').toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || a.status === statusFilter;
      const matchCat = catFilter === 'All' || a.category === catFilter;
      return matchSearch && matchStatus && matchCat;
    });
  }, [assets, search, statusFilter, catFilter]);

  return (
    <div>
      {showAddModal && (
        <AddAssetModal
          onClose={() => setShowAddModal(false)}
          onSaved={() => { setShowAddModal(false); fetchAssets(); }}
        />
      )}

      {assetToAssign && (
        <AssignAssetModal
          asset={assetToAssign}
          onClose={() => setAssetToAssign(null)}
          onAssigned={() => { setAssetToAssign(null); fetchAssets(); }}
        />
      )}
      
      {assetToReturn && (
        <ReturnAssetModal
          asset={assetToReturn}
          onClose={() => setAssetToReturn(null)}
          onReturned={() => { setAssetToReturn(null); fetchAssets(); }}
        />
      )}

      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Asset Management</h1>
          <p className="page-subtitle">{assets.length} asset{assets.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowAddModal(true)} className="btn-primary flex items-center gap-1.5">
            <Plus size={14} /> Add Asset
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => {
          let filterValue = 'all';
          if (s.label === 'Available') filterValue = 'AVAILABLE';
          if (s.label === 'Assigned') filterValue = 'ASSIGNED';
          if (s.label === 'Maintenance') filterValue = 'MAINTENANCE';

          const isActive = statusFilter === filterValue;

          return (
            <div 
              key={s.label} 
              onClick={() => setStatusFilter(filterValue)}
              className={`glass-card stat-card relative overflow-hidden group hover:-translate-y-1 hover:shadow-xl transition-all duration-300 cursor-pointer border-2 ${isActive ? 'shadow-lg -translate-y-1' : 'border-transparent'}`}
              style={isActive ? { borderColor: s.color } : {}}
            >
              {/* Full background color fill on hover or if Active */}
              <div className={`absolute inset-0 transition-opacity duration-300 pointer-events-none ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} style={{ background: s.color }}></div>
              
              <div 
                className={`relative z-10 w-9 h-9 rounded-xl flex items-center justify-center mb-3 transition-all duration-300 ${isActive ? 'bg-white/20 scale-110' : 'group-hover:bg-white/20 group-hover:scale-110'}`} 
                style={{ background: s.bg }}
              >
                <Package size={16} className={`transition-colors duration-300 ${isActive ? '!text-white' : 'text-[color:var(--icon-color)] group-hover:!text-white'}`} style={{ '--icon-color': s.color } as any} />
              </div>
              
              <div 
                className={`relative z-10 text-2xl font-bold transition-all duration-300 ${isActive ? '!text-white translate-x-1' : 'text-[color:var(--text-primary)] group-hover:!text-white group-hover:translate-x-1'}`}
              >
                {s.value}
              </div>
              
              <div 
                className={`relative z-10 text-xs transition-all duration-300 ${isActive ? '!text-white/90 translate-x-1' : 'text-[color:var(--text-secondary)] group-hover:!text-white/90 group-hover:translate-x-1'}`}
              >
                {s.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="glass-card p-3 mb-4 flex flex-col sm:flex-row gap-3 flex-wrap items-center">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
          <input
            placeholder={`Search ${statusFilter !== 'all' ? statusConfig[statusFilter]?.label || statusFilter : ''} assets...`}
            className="input-field pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input-field w-full sm:w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          {ALL_STATUSES.map(s => (
            <option key={s} value={s}>{s === 'all' ? 'All Status' : (statusConfig[s]?.label || s)}</option>
          ))}
        </select>
        <select className="input-field w-full sm:w-40" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Table Area Header */}
      <div className="mb-2 px-2 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full" style={{ background: statusFilter === 'all' ? '#4F46E5' : stats.find(s => (s.label.toUpperCase() === statusFilter || (statusFilter === 'all' && s.label === 'Total Assets')))?.color || '#4F46E5' }}></div>
        <h3 className="text-sm font-bold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
          {statusFilter === 'all' ? 'All Assets Master List' : `${statusConfig[statusFilter]?.label || statusFilter} Assets List`}
        </h3>
      </div>
      
      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={28} className="animate-spin text-indigo-500" />
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Loading assets...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <AlertCircle size={28} className="text-red-500" />
            <span className="text-xs text-red-500">{error}</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Package size={36} className="opacity-30" style={{ color: 'var(--text-secondary)' }} />
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {assets.length === 0 ? 'No assets added yet. Click "+ Add Asset" to get started.' : `No ${statusFilter !== 'all' ? statusConfig[statusFilter]?.label : ''} assets match your search.`}
            </span>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Tag / S.No.</th>
                <th>Category</th>
                <th className="hidden md:table-cell">Condition</th>
                
                {/* Dynamic Columns Based on Tab */}
                {statusFilter === 'ASSIGNED' && <th className="hidden lg:table-cell">Assigned Employee</th>}
                {statusFilter !== 'ASSIGNED' && <th className="hidden lg:table-cell">Location</th>}
                
                <th className="hidden lg:table-cell">Value</th>
                {statusFilter === 'all' && <th>Status</th>}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((asset, i) => {
                const sc = statusConfig[asset.status];
                const activeAssignment = asset.assignments?.find((a: any) => a.isActive);
                const assigneeName = activeAssignment?.employee
                  ? (activeAssignment.employee.displayName || '—')
                  : '—';
                return (
                  <motion.tr key={asset.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}>
                          <Package size={12} style={{ color: '#4F46E5' }} />
                        </div>
                        <div>
                          <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{asset.name}</div>
                          {asset.brand && <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{asset.brand} {asset.model}</div>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="text-xs font-mono font-bold" style={{ color: 'var(--text-secondary)' }}>{asset.assetTag}</div>
                      <div className="text-[10px] font-mono" style={{ color: 'var(--text-muted)' }}>SN: {asset.serialNumber || 'N/A'}</div>
                    </td>
                    <td className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{asset.category}</td>
                    <td className="hidden md:table-cell">
                      <span className={conditionBadge[asset.condition] || 'badge-neutral'}>{asset.condition}</span>
                    </td>
                    
                    {/* Dynamic Columns */}
                    {statusFilter === 'ASSIGNED' && (
                      <td className="hidden lg:table-cell">
                        <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{assigneeName}</div>
                      </td>
                    )}
                    {statusFilter !== 'ASSIGNED' && (
                      <td className="hidden lg:table-cell text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {asset.location || '—'}
                      </td>
                    )}

                    <td className="hidden lg:table-cell text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                      {asset.purchasePrice ? formatCurrency(parseFloat(asset.purchasePrice)) : '—'}
                    </td>
                    {statusFilter === 'all' && (
                      <td>
                        <span className={sc?.badgeClass ?? 'badge-neutral'}>{sc?.label || asset.status}</span>
                      </td>
                    )}
                    <td>
                      {asset.status === 'AVAILABLE' && (
                        <button
                          onClick={() => setAssetToAssign(asset)}
                          className="text-[10px] font-bold uppercase tracking-wide px-3 py-1.5 rounded-lg transition-colors shadow-sm"
                          style={{ color: 'white', background: '#10B981' }}
                        >
                          Assign
                        </button>
                      )}
                      {asset.status === 'ASSIGNED' && (
                        <button
                          onClick={() => setAssetToReturn(asset)}
                          className="text-[10px] font-bold uppercase tracking-wide px-3 py-1.5 rounded-lg transition-colors shadow-sm"
                          style={{ color: '#4F46E5', background: 'white', border: '1px solid #4F46E5' }}
                        >
                          Return
                        </button>
                      )}
                      {!['AVAILABLE', 'ASSIGNED'].includes(asset.status) && (
                        <span className="text-[10px] font-medium px-2.5 py-1 rounded-lg" style={{ color: 'var(--text-muted)', background: 'var(--bg-secondary)' }}>
                          View
                        </span>
                      )}
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
