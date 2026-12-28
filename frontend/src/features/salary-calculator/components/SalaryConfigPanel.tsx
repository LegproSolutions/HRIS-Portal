import { useState } from 'react';
import { ChevronDown, ChevronRight, Settings } from 'lucide-react';
import type { SalaryCalculatorConfigData } from '../types/salaryCalculator.types';

interface Props {
  config: SalaryCalculatorConfigData;
  onChange: (partial: Partial<SalaryCalculatorConfigData>) => void;
  scheme: string;
}

interface ConfigField {
  key: keyof SalaryCalculatorConfigData;
  label: string;
  unit: 'percent' | 'flat';
  help?: string;
}

const EARNINGS_FIELDS: ConfigField[] = [
  { key: 'basicPct', label: 'Basic Salary', unit: 'percent', help: '% of Gross' },
  { key: 'hraPct', label: 'HRA', unit: 'percent', help: '% of Basic' },
  { key: 'conveyancePct', label: 'Conveyance Allowance', unit: 'percent', help: '% of Gross' },
  { key: 'medicalPct', label: 'Medical Allowance', unit: 'percent', help: '% of Gross' },
  { key: 'otherAllowPct', label: 'Other Allowance', unit: 'percent', help: '% of Gross' },
  { key: 'bonusPct', label: 'Bonus', unit: 'percent', help: '% of Gross' },
];

const PF_FIELDS: ConfigField[] = [
  { key: 'employeePfPct', label: 'Employee PF', unit: 'percent' },
  { key: 'employerPfPct', label: 'Employer PF', unit: 'percent' },
  { key: 'pfWageCeiling', label: 'PF Wage Ceiling', unit: 'flat', help: '₹ cap on PF-applicable wages' },
];

const ESIC_FIELDS: ConfigField[] = [
  { key: 'employeeEsicPct', label: 'Employee ESIC', unit: 'percent' },
  { key: 'employerEsicPct', label: 'Employer ESIC', unit: 'percent' },
  { key: 'esicGrossLimit', label: 'ESIC Gross Limit', unit: 'flat', help: '₹ limit above which ESIC exempt' },
];

const OTHER_FIELDS: ConfigField[] = [
  { key: 'gratuityPct', label: 'Gratuity', unit: 'percent', help: '% of Basic' },
  { key: 'professionalTax', label: 'Professional Tax', unit: 'flat', help: '₹ flat deduction' },
  { key: 'labourWelfareFund', label: 'Labour Welfare Fund', unit: 'flat', help: '₹ flat deduction' },
];

function ConfigSection({
  title,
  fields,
  config,
  onChange,
  accent = '#6366f1',
  defaultOpen = true,
}: {
  title: string;
  fields: ConfigField[];
  config: SalaryCalculatorConfigData;
  onChange: (partial: Partial<SalaryCalculatorConfigData>) => void;
  accent?: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border overflow-hidden" style={{ border: '1px solid var(--border-color)' }}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-3 transition-colors hover:opacity-80"
        style={{ background: `${accent}10` }}
      >
        <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: accent }}>{title}</span>
        {open ? <ChevronDown size={13} style={{ color: accent }} /> : <ChevronRight size={13} style={{ color: accent }} />}
      </button>

      {open && (
        <div className="p-3 flex flex-col gap-3" style={{ background: 'rgba(0,0,0,0.02)' }}>
          {fields.map((field) => (
            <div key={field.key} className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>{field.label}</label>
                {field.help && <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{field.help}</span>}
              </div>
              <div className="relative">
                {field.unit === 'flat' && (
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold" style={{ color: 'var(--text-muted)' }}>₹</span>
                )}
                <input
                  id={`config-${field.key}`}
                  type="number"
                  min={0}
                  max={field.unit === 'percent' ? 100 : undefined}
                  step={field.unit === 'percent' ? 0.5 : 100}
                  value={config[field.key] as number}
                  onChange={(e) => onChange({ [field.key]: parseFloat(e.target.value) || 0 })}
                  className="input-field w-full text-xs font-mono"
                  style={{ paddingLeft: field.unit === 'flat' ? '1.75rem' : undefined, paddingRight: field.unit === 'percent' ? '1.75rem' : undefined }}
                />
                {field.unit === 'percent' && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold" style={{ color: 'var(--text-muted)' }}>%</span>
                )}
              </div>
            </div>
          ))}

          {/* PF Capped toggle */}
          {title === 'PF Configuration' && (
            <label className="flex items-center gap-2 cursor-pointer">
              <div
                onClick={() => onChange({ pfCapped: !config.pfCapped })}
                className="w-9 h-5 rounded-full relative transition-colors cursor-pointer flex-shrink-0"
                style={{ background: config.pfCapped ? '#6366f1' : 'var(--border-color)' }}
              >
                <div
                  className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all"
                  style={{ left: config.pfCapped ? '1.25rem' : '0.125rem' }}
                />
              </div>
              <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {config.pfCapped ? 'PF capped at ceiling' : 'PF on actual basic (no cap)'}
              </span>
            </label>
          )}
        </div>
      )}
    </div>
  );
}

export default function SalaryConfigPanel({ config, onChange, scheme }: Props) {
  const isPfApplicable = scheme !== 'NAPS' && scheme !== 'NATS';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 mb-1">
        <Settings size={14} style={{ color: 'var(--text-secondary)' }} />
        <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Salary Formula Configuration</h3>
      </div>
      <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
        Adjust component percentages below. Changes apply instantly to the live preview.
      </p>

      <ConfigSection
        title="Earning Components"
        fields={EARNINGS_FIELDS}
        config={config}
        onChange={onChange}
        accent="#10B981"
      />

      {isPfApplicable && (
        <>
          <ConfigSection
            title="PF Configuration"
            fields={PF_FIELDS}
            config={config}
            onChange={onChange}
            accent="#6366f1"
            defaultOpen={false}
          />
          <ConfigSection
            title="ESIC Configuration"
            fields={ESIC_FIELDS}
            config={config}
            onChange={onChange}
            accent="#8B5CF6"
            defaultOpen={false}
          />
        </>
      )}

      <ConfigSection
        title="Gratuity & Statutory"
        fields={OTHER_FIELDS}
        config={config}
        onChange={onChange}
        accent="#F59E0B"
        defaultOpen={false}
      />
    </div>
  );
}
