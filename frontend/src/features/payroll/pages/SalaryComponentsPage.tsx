import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit2, DollarSign, Settings, Scale, ShieldAlert, Save } from 'lucide-react';
import { mockSalaryComponents } from '@/services/mockData';
import { formatCurrency } from '@/lib/utils';
import { useUIStore } from '@/stores/uiStore';
import { Link } from 'react-router-dom';

export default function SalaryComponentsPage() {
  const { addToast } = useUIStore();
  
  // Rules State
  const [pfWageCeiling, setPfWageCeiling] = useState(15000);
  const [pfCapped, setPfCapped] = useState(true);
  const [esicGrossLimit, setEsicGrossLimit] = useState(21000);
  const [ptMaxDeduction, setPtMaxDeduction] = useState(200);

  const [components, setComponents] = useState(mockSalaryComponents);

  const earnings = components.filter((c) => c.type === 'earning');
  const deductions = components.filter((c) => c.type === 'deduction');

  const toggle = (id: string) => {
    setComponents((prev) => prev.map((c) => c.id === id ? { ...c, isActive: !c.isActive } : c));
    addToast({ title: 'Salary component updated', variant: 'success' });
  };

  const handleSaveStatutoryRules = () => {
    addToast({
      title: 'Statutory Rules Saved',
      description: `PF Cap: ${pfCapped ? `₹${pfWageCeiling.toLocaleString()}` : 'No Cap'}, ESIC Limit: ₹${esicGrossLimit.toLocaleString()}`,
      variant: 'success'
    });
  };

  const ComponentCard = ({ comp }: { comp: typeof components[0] }) => (
    <div className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${!comp.isActive ? 'opacity-50' : ''}`}
         style={{ background: 'rgba(99,102,241,0.04)', border: '1px solid rgba(99,102,241,0.1)' }}>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{comp.name}</span>
          {!comp.isActive && <span className="badge-neutral text-[9px]">Inactive</span>}
        </div>
        {comp.description && <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{comp.description}</p>}
      </div>
      <div className="text-right">
        <p className="text-sm font-bold" style={{ color: comp.type === 'earning' ? '#10B981' : '#EF4444' }}>
          {comp.calculationType === 'percentage' ? `${comp.value}%` : formatCurrency(comp.value)}
        </p>
        <p className="text-[10px] capitalize" style={{ color: 'var(--text-secondary)' }}>{comp.calculationType}</p>
      </div>
      <div className="flex gap-2">
        <button className="w-7 h-7 rounded-lg flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-slate-300">
          <Edit2 size={12} />
        </button>
        <button onClick={() => toggle(comp.id)}
                className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
                style={{ background: comp.isActive ? 'rgba(16,185,129,0.1)' : 'rgba(100,116,139,0.1)', color: comp.isActive ? '#10B981' : '#64748b' }}>
          <div className="w-3 h-3 rounded-full" style={{ background: 'currentColor' }} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Salary & Statutory Configurations</h1>
          <p className="page-subtitle">Configure earnings, statutory deductions, PF caps, and ESIC thresholds</p>
        </div>
        <div className="flex gap-2">
          <Link to="/payroll/processing" className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 transition-colors">
            <DollarSign size={13} /> Process Payroll
          </Link>
          <button className="btn-primary flex items-center gap-1 text-xs px-3.5 py-2"><Plus size={14} /> Add Component</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Earnings and Deductions list */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="glass-card p-6">
            <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              <span className="text-emerald-500 mr-2">▲</span> Earnings ({earnings.length})
            </h2>
            <div className="space-y-3">
              {earnings.map((c) => <ComponentCard key={c.id} comp={c} />)}
            </div>
          </div>
          <div className="glass-card p-6">
            <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              <span className="text-red-400 mr-2">▼</span> Deductions ({deductions.length})
            </h2>
            <div className="space-y-3">
              {deductions.map((c) => <ComponentCard key={c.id} comp={c} />)}
            </div>
          </div>
        </div>

        {/* Right column: Statutory rules cap panel */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">Statutory Compliance</h3>
          <div className="glass-card p-5 flex flex-col gap-5 border border-slate-800/80 bg-slate-900/5">
            <div className="flex items-center gap-2 text-indigo-400 font-semibold text-xs pb-2 border-b border-slate-800">
              <Scale size={14} />
              <span>Statutory Ceiling Rules</span>
            </div>

            {/* PF rules */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">EPF Wage Ceiling</span>
                <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pfCapped}
                    onChange={(e) => setPfCapped(e.target.checked)}
                    className="accent-indigo-600 rounded"
                  />
                  Enable Cap
                </label>
              </div>
              <p className="text-[10px] text-slate-500">Cap Provident Fund calculation at statutory wage ceiling (e.g. ₹15,000 basic salary)</p>
              {pfCapped && (
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-bold">₹</span>
                  <input
                    type="number"
                    value={pfWageCeiling}
                    onChange={(e) => setPfWageCeiling(Number(e.target.value))}
                    className="input-field pl-7 w-full text-xs font-mono"
                  />
                </div>
              )}
            </div>

            {/* ESIC rules */}
            <div className="flex flex-col gap-2.5 border-t border-slate-800/60 pt-4">
              <span className="text-xs font-bold text-slate-300">ESIC Wage Ceiling</span>
              <p className="text-[10px] text-slate-500">Wages above this gross monthly salary are exempt from ESIC deductions (Standard is ₹21,000)</p>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-bold">₹</span>
                <input
                  type="number"
                  value={esicGrossLimit}
                  onChange={(e) => setEsicGrossLimit(Number(e.target.value))}
                  className="input-field pl-7 w-full text-xs font-mono"
                />
              </div>
            </div>

            {/* Professional Tax rules */}
            <div className="flex flex-col gap-2.5 border-t border-slate-800/60 pt-4">
              <span className="text-xs font-bold text-slate-300">Professional Tax (PT)</span>
              <p className="text-[10px] text-slate-500">Standard Professional Tax deducted monthly for gross wages exceeding states' slab limits (e.g., ₹200)</p>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-bold">₹</span>
                <input
                  type="number"
                  value={ptMaxDeduction}
                  onChange={(e) => setPtMaxDeduction(Number(e.target.value))}
                  className="input-field pl-7 w-full text-xs font-mono"
                />
              </div>
            </div>

            <button
              onClick={handleSaveStatutoryRules}
              className="btn-primary w-full flex items-center justify-center gap-1.5 text-xs py-2 mt-2 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700"
            >
              <Save size={13} />
              Save Ceilings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
