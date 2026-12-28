import type { CalculatorState, DeductionType } from '../types/salaryCalculator.types';

interface Props {
  state: CalculatorState;
  onChange: (partial: Partial<CalculatorState>) => void;
}

const TDS_PRESETS = [5, 10, 15, 20];

const DEDUCTION_OPTIONS: { value: DeductionType; label: string; description: string }[] = [
  {
    value: 'PF_ESIC',
    label: 'PF + ESIC',
    description: 'Employee & Employer PF (12%) + ESIC (0.75% / 3.25%)',
  },
  {
    value: 'PF_ESIC_PT',
    label: 'PF + ESIC + Professional Tax',
    description: 'All statutory deductions including Professional Tax & LWF',
  },
  {
    value: 'TDS',
    label: 'TDS Based',
    description: 'Tax Deducted at Source (applicable for high-salary / consultants)',
  },
];

export default function DeductionTypeSelector({ state, onChange }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white" style={{ background: 'linear-gradient(135deg,#4F46E5,#7C3AED)' }}>3</div>
        <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Deduction Type</h3>
      </div>

      <div className="flex flex-col gap-2">
        {DEDUCTION_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            id={`deduction-${opt.value.toLowerCase().replace(/_/g, '-')}`}
            onClick={() => onChange({ deductionType: opt.value })}
            className="flex items-start gap-3 p-3 rounded-xl border text-left transition-all"
            style={{
              background: state.deductionType === opt.value ? 'rgba(239,68,68,0.06)' : 'var(--bg-primary)',
              border: state.deductionType === opt.value ? '1.5px solid #DC2626' : '1px solid var(--border-color)',
            }}
          >
            <div
              className="w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all"
              style={{
                borderColor: state.deductionType === opt.value ? '#DC2626' : 'var(--border-color)',
                background: state.deductionType === opt.value ? '#DC2626' : 'transparent',
              }}
            >
              {state.deductionType === opt.value && (
                <div className="w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{opt.label}</span>
              <p className="text-[10px] mt-0.5 font-medium" style={{ color: 'var(--text-secondary)' }}>{opt.description}</p>
            </div>
          </button>
        ))}
      </div>

      {/* TDS Sub-Options */}
      {state.deductionType === 'TDS' && (
        <div className="pl-3 flex flex-col gap-3 pt-1">
          <p className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>TDS Percentage</p>
          <div className="grid grid-cols-4 gap-2">
            {TDS_PRESETS.map((pct) => (
              <button
                key={pct}
                onClick={() => onChange({ tdsPercent: String(pct), customTds: false })}
                className="py-2 rounded-lg text-xs font-bold border transition-all"
                style={{
                  background: !state.customTds && state.tdsPercent === String(pct) ? '#EF4444' : 'rgba(239,68,68,0.06)',
                  color: !state.customTds && state.tdsPercent === String(pct) ? '#fff' : '#EF4444',
                  border: !state.customTds && state.tdsPercent === String(pct) ? '1px solid #EF4444' : '1px solid rgba(239,68,68,0.2)',
                }}
              >
                {pct}%
              </button>
            ))}
          </div>
          <button
            onClick={() => onChange({ customTds: true, tdsPercent: '' })}
            className="text-xs font-medium py-2 px-3 rounded-lg border transition-all text-left"
            style={{
              background: state.customTds ? 'rgba(239,68,68,0.06)' : 'transparent',
              border: state.customTds ? '1px solid rgba(239,68,68,0.25)' : '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
            }}
          >
            ✏️ Custom percentage
          </button>
          {state.customTds && (
            <div className="relative">
              <input
                id="custom-tds-input"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={state.tdsPercent}
                onChange={(e) => onChange({ tdsPercent: e.target.value })}
                placeholder="Enter TDS %"
                className="input-field w-full pr-8 font-mono text-sm"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>%</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
