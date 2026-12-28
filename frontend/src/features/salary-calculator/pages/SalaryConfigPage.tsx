import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Save, RefreshCw, Loader2, Shield, Info } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { salaryCalculatorService } from '@/services/salaryCalculatorService';
import { DEFAULT_CONFIG } from '../hooks/useSalaryCalculator';
import type { SalaryCalculatorConfigData } from '../types/salaryCalculator.types';

interface FieldDef {
  key: keyof SalaryCalculatorConfigData;
  label: string;
  unit: 'percent' | 'flat';
  description: string;
  section: string;
}

const FIELDS: FieldDef[] = [
  // Earnings
  { key: 'basicPct', label: 'Basic Salary', unit: 'percent', description: 'Percentage of gross salary allocated as basic pay', section: 'Earning Components' },
  { key: 'hraPct', label: 'HRA (House Rent Allowance)', unit: 'percent', description: 'Percentage of Basic salary paid as HRA', section: 'Earning Components' },
  { key: 'conveyancePct', label: 'Conveyance Allowance', unit: 'percent', description: 'Percentage of gross for travel/conveyance', section: 'Earning Components' },
  { key: 'medicalPct', label: 'Medical Allowance', unit: 'percent', description: 'Percentage of gross for medical reimbursement', section: 'Earning Components' },
  { key: 'otherAllowPct', label: 'Other Allowance', unit: 'percent', description: 'Any additional allowance as % of gross', section: 'Earning Components' },
  { key: 'bonusPct', label: 'Bonus', unit: 'percent', description: 'Monthly bonus as % of gross (statutory minimum 8.33%)', section: 'Earning Components' },
  // PF
  { key: 'employeePfPct', label: 'Employee PF %', unit: 'percent', description: "Employee's contribution to EPF (statutory: 12%)", section: 'PF (Provident Fund)' },
  { key: 'employerPfPct', label: 'Employer PF %', unit: 'percent', description: "Employer's contribution to EPF (statutory: 12%)", section: 'PF (Provident Fund)' },
  { key: 'pfWageCeiling', label: 'PF Wage Ceiling', unit: 'flat', description: 'Maximum basic salary on which PF is computed (₹15,000 statutory)', section: 'PF (Provident Fund)' },
  // ESIC
  { key: 'employeeEsicPct', label: 'Employee ESIC %', unit: 'percent', description: "Employee's ESIC contribution (statutory: 0.75%)", section: 'ESIC' },
  { key: 'employerEsicPct', label: 'Employer ESIC %', unit: 'percent', description: "Employer's ESIC contribution (statutory: 3.25%)", section: 'ESIC' },
  { key: 'esicGrossLimit', label: 'ESIC Gross Limit', unit: 'flat', description: 'Employees with gross above this are exempt from ESIC (₹21,000)', section: 'ESIC' },
  // Gratuity & Statutory
  { key: 'gratuityPct', label: 'Gratuity %', unit: 'percent', description: 'Employer gratuity provision as % of basic (statutory: 4.81%)', section: 'Gratuity & Statutory' },
  { key: 'professionalTax', label: 'Professional Tax', unit: 'flat', description: 'Monthly flat Professional Tax deduction (₹200 standard)', section: 'Gratuity & Statutory' },
  { key: 'labourWelfareFund', label: 'Labour Welfare Fund', unit: 'flat', description: 'Monthly LWF deduction (flat amount, state-specific)', section: 'Gratuity & Statutory' },
];

const SECTIONS = Array.from(new Set(FIELDS.map((f) => f.section)));

export default function SalaryConfigPage() {
  const { addToast } = useUIStore();
  const [config, setConfig] = useState<SalaryCalculatorConfigData>({ ...DEFAULT_CONFIG });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await salaryCalculatorService.getConfig();
        setConfig(data);
      } catch {
        // Use defaults if API unavailable (no auth / dev mode)
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleChange = (key: keyof SalaryCalculatorConfigData, value: number | boolean) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const handleReset = () => {
    setConfig({ ...DEFAULT_CONFIG });
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await salaryCalculatorService.updateConfig(config);
      addToast({ title: 'Salary formula configuration saved', variant: 'success' });
      setDirty(false);
    } catch {
      addToast({ title: 'Failed to save configuration', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="page-header flex items-start justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Shield size={20} className="text-indigo-400" />
            Salary Formula Configuration
          </h1>
          <p className="page-subtitle">Configure all salary formula percentages and statutory thresholds. These values apply to all salary calculations across the organisation.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all"
            style={{ border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}
          >
            <RefreshCw size={13} /> Reset Defaults
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="btn-primary flex items-center gap-1.5 text-xs px-4 py-2 disabled:opacity-50"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            Save Configuration
          </button>
        </div>
      </div>

      {dirty && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 p-3 rounded-xl text-sm"
          style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', color: '#F59E0B' }}
        >
          <Info size={14} />
          You have unsaved changes. Click "Save Configuration" to apply them.
        </motion.div>
      )}

      {loading ? (
        <div className="flex flex-col gap-4">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton h-40 rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {SECTIONS.map((section) => {
            const sectionFields = FIELDS.filter((f) => f.section === section);
            return (
              <motion.div
                key={section}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-6"
              >
                <h2 className="text-sm font-bold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <Settings size={14} className="text-indigo-400" />
                  {section}
                </h2>
                <div className="flex flex-col gap-4">
                  {sectionFields.map((field) => (
                    <div key={field.key} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor={`cfg-${field.key}`} className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {field.label}
                        </label>
                        {field.key === 'pfCapped' ? null : (
                          <span className="text-[9px] px-1.5 py-0.5 rounded" style={{ background: 'rgba(99,102,241,0.1)', color: '#818CF8' }}>
                            {field.unit === 'percent' ? '% value' : '₹ flat'}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{field.description}</p>
                      {field.key === 'pfCapped' ? (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <div
                            onClick={() => handleChange('pfCapped', !config.pfCapped)}
                            className="w-10 h-5 rounded-full relative transition-colors cursor-pointer flex-shrink-0"
                            style={{ background: config.pfCapped ? '#6366f1' : 'var(--border-color)' }}
                          >
                            <div className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all" style={{ left: config.pfCapped ? '1.375rem' : '0.125rem' }} />
                          </div>
                          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{config.pfCapped ? 'Capped at ceiling' : 'No cap (actual basic)'}</span>
                        </label>
                      ) : (
                        <div className="relative">
                          {field.unit === 'flat' && (
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold" style={{ color: 'var(--text-muted)' }}>₹</span>
                          )}
                          <input
                            id={`cfg-${field.key}`}
                            type="number"
                            min={0}
                            max={field.unit === 'percent' ? 100 : undefined}
                            step={field.unit === 'percent' ? 0.01 : 100}
                            value={config[field.key] as number}
                            onChange={(e) => handleChange(field.key, parseFloat(e.target.value) || 0)}
                            className="input-field w-full font-mono text-sm"
                            style={{
                              paddingLeft: field.unit === 'flat' ? '1.75rem' : undefined,
                              paddingRight: field.unit === 'percent' ? '2rem' : undefined,
                            }}
                          />
                          {field.unit === 'percent' && (
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold" style={{ color: 'var(--text-muted)' }}>%</span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
