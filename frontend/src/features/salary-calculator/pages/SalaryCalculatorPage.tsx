import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Calculator, FileText, Download, Printer, Save, Settings,
  ChevronLeft, ChevronRight, CheckCircle2, History, Loader2,
} from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import SalaryInputPanel from '../components/SalaryInputPanel';
import DeductionTypeSelector from '../components/DeductionTypeSelector';
import SalaryBreakdownPreview from '../components/SalaryBreakdownPreview';
import SalaryConfigPanel from '../components/SalaryConfigPanel';
import { useSalaryCalculator, DEFAULT_CONFIG } from '../hooks/useSalaryCalculator';
import type { CalculatorState, SalaryCalculatorConfigData } from '../types/salaryCalculator.types';
import { salaryCalculatorService } from '@/services/salaryCalculatorService';

// ─── Initial State ────────────────────────────────────────────────────────────

const INITIAL_STATE: CalculatorState = {
  salaryType: 'MONTHLY',
  salaryBasis: 'MONTHLY_GROSS',
  inputAmount: '',
  employmentScheme: 'GENERAL',
  deductionType: 'PF_ESIC',
  tdsPercent: '10',
  customTds: false,
};

// ─── Tabs ────────────────────────────────────────────────────────────────────

type TabId = 'setup' | 'config';

const TABS: { id: TabId; label: string; icon: typeof Calculator }[] = [
  { id: 'setup', label: 'Setup', icon: Calculator },
  { id: 'config', label: 'Formula Config', icon: Settings },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function SalaryCalculatorPage() {
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const [state, setState] = useState<CalculatorState>(INITIAL_STATE);
  const [config, setConfig] = useState<SalaryCalculatorConfigData>({ ...DEFAULT_CONFIG });
  const [activeTab, setActiveTab] = useState<TabId>('setup');
  const [saving, setSaving] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [draftName, setDraftName] = useState('');

  const handleChange = useCallback((partial: Partial<CalculatorState>) => {
    setState((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleConfigChange = useCallback((partial: Partial<SalaryCalculatorConfigData>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  }, []);

  const inputAmount = parseFloat(state.inputAmount) || 0;
  const tdsPercent = parseFloat(state.tdsPercent) || 0;

  const breakdown = useSalaryCalculator({
    salaryBasis: state.salaryBasis,
    inputAmount,
    employmentScheme: state.employmentScheme,
    deductionType: state.deductionType,
    tdsPercent,
    config,
  });

  // ── Actions ──────────────────────────────────────────────────────────────────

  const handleGenerateOfferLetter = () => {
    if (breakdown.monthlyGross === 0) {
      addToast({ title: 'Please enter a salary amount first', variant: 'error' });
      return;
    }
    navigate('/payroll/offer-letter-generator', {
      state: {
        salaryStructure: breakdown,
        salaryBasis: state.salaryBasis,
        employmentScheme: state.employmentScheme,
        deductionType: state.deductionType,
      },
    });
  };


  const handleSaveDraft = async () => {
    if (!draftName.trim()) return;
    setSaving(true);
    try {
      await salaryCalculatorService.saveDraft({
        name: draftName.trim(),
        salaryBasis: state.salaryBasis,
        inputAmount,
        employmentScheme: state.employmentScheme,
        deductionType: state.deductionType,
        tdsPercent: state.deductionType === 'TDS' ? tdsPercent : undefined,
        structureJson: breakdown,
      });
      addToast({ title: `Draft "${draftName}" saved successfully`, variant: 'success' });
      setShowSaveModal(false);
      setDraftName('');
    } catch {
      addToast({ title: 'Failed to save draft', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => window.print();

  const handleDownloadCSV = () => {
    if (!breakdown.monthlyGross) { addToast({ title: 'No salary data to export', variant: 'error' }); return; }
    const rows = [
      ['Component', 'Monthly (₹)', 'Annual (₹)'],
      ['--- EARNINGS ---', '', ''],
      ['Basic Salary', breakdown.basicSalary, breakdown.basicSalary * 12],
      ['HRA', breakdown.hra, breakdown.hra * 12],
      ['Special Allowance', breakdown.specialAllowance, breakdown.specialAllowance * 12],
      ['Conveyance', breakdown.conveyanceAllowance, breakdown.conveyanceAllowance * 12],
      ['Medical', breakdown.medicalAllowance, breakdown.medicalAllowance * 12],
      ['Other Allowance', breakdown.otherAllowance, breakdown.otherAllowance * 12],
      ['Bonus', breakdown.bonus, breakdown.bonus * 12],
      ['Gross Salary', breakdown.monthlyGross, breakdown.annualGross],
      ['--- DEDUCTIONS ---', '', ''],
      ['Employee PF', breakdown.employeePf, breakdown.employeePf * 12],
      ['Employee ESIC', breakdown.employeeEsic, breakdown.employeeEsic * 12],
      ['Professional Tax', breakdown.professionalTax, breakdown.professionalTax * 12],
      ['LWF', breakdown.labourWelfareFund, breakdown.labourWelfareFund * 12],
      ['TDS', breakdown.tds, breakdown.tds * 12],
      ['Total Deductions', breakdown.totalDeductions, breakdown.totalDeductions * 12],
      ['Net Salary (In-Hand)', breakdown.monthlyNetSalary, breakdown.monthlyNetSalary * 12],
      ['--- EMPLOYER ---', '', ''],
      ['Employer PF', breakdown.employerPf, breakdown.employerPf * 12],
      ['Employer ESIC', breakdown.employerEsic, breakdown.employerEsic * 12],
      ['Gratuity', breakdown.gratuity, breakdown.gratuity * 12],
      ['Annual CTC', '', breakdown.annualCTC],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `salary-structure-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'Salary structure exported as CSV', variant: 'success' });
  };

  const hasData = breakdown.monthlyGross > 0;

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="page-header flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
              style={{ background: 'linear-gradient(135deg,#4F46E5,#7C3AED)' }}>
              <Calculator size={16} />
            </span>
            Salary Calculator
          </h1>
          <p className="page-subtitle">Generate dynamic salary structures for offer letters — no manual calculations required</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowSaveModal(true)}
            disabled={!hasData}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all disabled:opacity-40 shadow-sm"
            style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.3)', color: '#4F46E5' }}
          >
            <Save size={13} /> Save Draft
          </button>
          <button
            onClick={handleDownloadCSV}
            disabled={!hasData}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all disabled:opacity-40 shadow-sm"
            style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)', color: '#047857' }}
          >
            <Download size={13} /> Export CSV
          </button>
          <button
            onClick={handlePrint}
            disabled={!hasData}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all disabled:opacity-40 shadow-sm"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
          >
            <Printer size={13} /> Print
          </button>
          <button
            onClick={handleGenerateOfferLetter}
            disabled={!hasData}
            className="btn-primary flex items-center gap-1.5 text-xs px-4 py-2 disabled:opacity-40 shadow-md font-semibold"
          >
            <FileText size={13} /> Generate Offer Letter
          </button>
        </div>
      </div>

      {/* ── Main Grid ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 flex-1 min-h-0">

        {/* Left – Input Wizard */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          {/* Tab bar */}
          <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid var(--border-color)' }}>
            {TABS.map((tab) => (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all"
                style={{
                  background: activeTab === tab.id ? 'linear-gradient(135deg,#4F46E5,#7C3AED)' : 'transparent',
                  color: activeTab === tab.id ? '#fff' : 'var(--text-primary)',
                }}
              >
                <tab.icon size={13} />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="glass-card p-5 flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
              >
                {activeTab === 'setup' ? (
                  <div className="flex flex-col gap-6">
                    <SalaryInputPanel state={state} onChange={handleChange} />
                    <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />
                    <DeductionTypeSelector state={state} onChange={handleChange} />
                  </div>
                ) : (
                  <SalaryConfigPanel
                    config={config}
                    onChange={handleConfigChange}
                    scheme={state.employmentScheme}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Middle – Summary Cards */}
        <div className="xl:col-span-3 flex flex-col gap-4">
          <h3 className="text-xs font-bold uppercase tracking-widest px-1" style={{ color: 'var(--text-secondary)' }}>Quick Summary</h3>

          {/* Summary stat cards */}
          {[
            { label: 'Monthly Gross', value: breakdown.monthlyGross, color: '#047857', bg: 'rgba(16,185,129,0.08)', border: '#059669' },
            { label: 'Total Deductions', value: breakdown.totalDeductions, color: '#DC2626', bg: 'rgba(239,68,68,0.08)', border: '#EF4444' },
            { label: 'Net Salary (In-Hand)', value: breakdown.monthlyNetSalary, color: '#4F46E5', bg: 'rgba(99,102,241,0.08)', border: '#6366F1' },
            { label: 'Employer Cost/mo', value: breakdown.totalEmployerContribution, color: '#0891B2', bg: 'rgba(34,211,238,0.08)', border: '#06B6D4' },
            { label: 'Annual CTC', value: breakdown.annualCTC, color: '#B45309', bg: 'rgba(245,158,11,0.08)', border: '#F59E0B' },
          ].map((card) => (
            <motion.div
              key={card.label}
              layout
              className="glass-card p-4 flex flex-col gap-1 shadow-sm"
              style={{ border: `1px solid ${card.border}35`, background: 'var(--bg-secondary)' }}
            >
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: card.color }}>{card.label}</p>
              <motion.p
                key={card.value}
                initial={{ opacity: 0.6, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-xl font-black font-mono"
                style={{ color: card.value > 0 ? card.color : 'var(--text-primary)' }}
              >
                {card.value > 0 ? `₹${card.value.toLocaleString('en-IN')}` : '—'}
              </motion.p>
              {card.value > 0 && card.label !== 'Annual CTC' && card.label !== 'Employer Cost/mo' && (
                <p className="text-[9px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                  ₹{(card.value * 12).toLocaleString('en-IN')} / year
                </p>
              )}
            </motion.div>
          ))}

          {/* Scheme badge */}
          <div className="glass-card p-4 shadow-sm" style={{ background: 'var(--bg-secondary)' }}>
            <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text-secondary)' }}>Active Rules</p>
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[10px] px-2 py-1 rounded-full font-bold" style={{ background: 'rgba(99,102,241,0.12)', color: '#4F46E5' }}>
                {state.employmentScheme}
              </span>
              <span className="text-[10px] px-2 py-1 rounded-full font-bold" style={{ background: 'rgba(239,68,68,0.12)', color: '#DC2626' }}>
                {state.deductionType.replace(/_/g, '+')}
              </span>
              {breakdown.pfApplicable && (
                <span className="text-[10px] px-2 py-1 rounded-full font-bold" style={{ background: 'rgba(16,185,129,0.12)', color: '#047857' }}>
                  PF ✓
                </span>
              )}
              {breakdown.esicApplicable && (
                <span className="text-[10px] px-2 py-1 rounded-full font-bold" style={{ background: 'rgba(34,211,238,0.12)', color: '#0891B2' }}>
                  ESIC ✓
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right – Live Breakdown Preview */}
        <div className="xl:col-span-5">
          <div className="glass-card p-5 h-full" style={{ border: '1px solid rgba(99,102,241,0.1)' }}>
            <SalaryBreakdownPreview breakdown={breakdown} />
          </div>
        </div>
      </div>

      {/* ── Save Draft Modal ─────────────────────────────────────── */}
      <AnimatePresence>
        {showSaveModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
            onClick={() => setShowSaveModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-card p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Save Salary Structure</h3>
              <p className="text-xs mb-4" style={{ color: 'var(--text-secondary)' }}>Give this salary structure a name to save it as a draft for future use.</p>
              <input
                id="draft-name-input"
                autoFocus
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveDraft()}
                placeholder="e.g. Senior Developer – General Staffing"
                className="input-field w-full mb-4"
              />
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowSaveModal(false)} className="px-4 py-2 rounded-xl text-sm border transition-colors" style={{ border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  Cancel
                </button>
                <button
                  onClick={handleSaveDraft}
                  disabled={saving || !draftName.trim()}
                  className="btn-primary flex items-center gap-2 px-4 py-2 text-sm disabled:opacity-50"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Save Draft
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
