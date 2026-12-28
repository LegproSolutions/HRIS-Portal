import { useState } from 'react';
import { motion } from 'framer-motion';
import { Package, User, Calendar, CheckCircle2, Loader2 } from 'lucide-react';
import { mockAssets, mockEmployees } from '@/services/mockData';
import { useUIStore } from '@/stores/uiStore';

export default function AssetAssignmentPage() {
  const { addToast } = useUIStore();
  const [selectedAsset, setSelectedAsset] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const availableAssets = mockAssets.filter((a) => a.status === 'available');
  const activeEmployees = mockEmployees.filter((e) => e.status === 'active');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000));
    setLoading(false);
    setDone(true);
    const asset = availableAssets.find((a) => a.id === selectedAsset);
    const emp = activeEmployees.find((e) => e.id === selectedEmployee);
    addToast({ title: 'Asset Assigned!', description: `${asset?.name ?? 'Asset'} assigned to ${emp?.fullName ?? 'employee'}.`, variant: 'success' });
    setTimeout(() => { setDone(false); setSelectedAsset(''); setSelectedEmployee(''); setNotes(''); }, 2000);
  };

  const chosenAsset = availableAssets.find((a) => a.id === selectedAsset);
  const chosenEmployee = activeEmployees.find((e) => e.id === selectedEmployee);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Asset Assignment</h1>
        <p className="page-subtitle">Assign available assets to employees</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="glass-card p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Select Asset *</label>
                <select className="input-field" value={selectedAsset} onChange={(e) => setSelectedAsset(e.target.value)} required>
                  <option value="">Choose an available asset...</option>
                  {availableAssets.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} ({a.assetTag})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Assign To *</label>
                <select className="input-field" value={selectedEmployee} onChange={(e) => setSelectedEmployee(e.target.value)} required>
                  <option value="">Choose an employee...</option>
                  {activeEmployees.map((e) => (
                    <option key={e.id} value={e.id}>{e.fullName} — {e.department}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Assignment Date</label>
                <input type="date" className="input-field" defaultValue={new Date().toISOString().split('T')[0]} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Notes</label>
                <textarea className="input-field resize-none" rows={3} placeholder="Optional notes..." value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <button type="submit" disabled={loading || done} className="w-full btn-primary justify-center py-3">
                {loading ? <Loader2 size={16} className="animate-spin" /> : done ? <CheckCircle2 size={16} /> : <Package size={16} />}
                {loading ? 'Assigning...' : done ? 'Assigned!' : 'Assign Asset'}
              </button>
            </form>
          </div>
        </div>

        {/* Preview */}
        <div className="space-y-4">
          {chosenAsset && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-secondary)' }}>Asset Preview</h3>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.12)' }}>
                  <Package size={18} style={{ color: '#4F46E5' }} />
                </div>
                <div>
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{chosenAsset.name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{chosenAsset.assetTag}</p>
                </div>
              </div>
              {[
                { l: 'Category', v: chosenAsset.category },
                { l: 'Brand', v: chosenAsset.brand },
                { l: 'Condition', v: chosenAsset.condition },
                { l: 'S/N', v: chosenAsset.serialNumber },
              ].map((r) => (
                <div key={r.l} className="flex justify-between text-xs py-1.5 border-b" style={{ borderColor: 'var(--border-color)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{r.l}</span>
                  <span style={{ color: 'var(--text-primary)' }}>{r.v}</span>
                </div>
              ))}
            </motion.div>
          )}
          {chosenEmployee && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-secondary)' }}>Employee Preview</h3>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
                     style={{ background: '#4F46E5' }}>
                  {chosenEmployee.firstName[0]}{chosenEmployee.lastName[0]}
                </div>
                <div>
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{chosenEmployee.fullName}</p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{chosenEmployee.department} · {chosenEmployee.designation}</p>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
