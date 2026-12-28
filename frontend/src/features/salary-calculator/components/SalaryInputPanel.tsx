import type { CalculatorState, EmploymentScheme } from '../types/salaryCalculator.types';

interface Props {
  state: CalculatorState;
  onChange: (partial: Partial<CalculatorState>) => void;
}

const SCHEMES: { value: EmploymentScheme; label: string; description: string; badge?: string }[] = [
  {
    value: 'GENERAL',
    label: 'General Staffing',
    description: 'Standard PF, ESIC & Gratuity applicable',
  },
  {
    value: 'NAPS',
    label: 'NAPS',
    description: 'National Apprenticeship Promotion Scheme — No PF/ESIC',
    badge: 'Stipend',
  },
  {
    value: 'NATS',
    label: 'NATS',
    description: 'National Apprenticeship Training Scheme — No PF/ESIC',
    badge: 'Stipend',
  },
  {
    value: 'BVOC',
    label: 'B.Voc / D.Voc',
    description: 'Vocational degree scheme with stipend structure',
    badge: 'Vocational',
  },
  {
    value: 'FLEXI',
    label: 'Flexi Staffing',
    description: 'Configurable components with no auto-deductions',
    badge: 'Custom',
  },
];

export default function SalaryInputPanel({ state, onChange }: Props) {
  const inputAmount = parseFloat(state.inputAmount) || 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Step 1 – Salary Type */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white" style={{ background: 'linear-gradient(135deg,#4F46E5,#7C3AED)' }}>1</div>
          <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Salary Basis</h3>
        </div>

        {/* Salary Type Toggle */}
        <div className="grid grid-cols-2 gap-2">
          {(['MONTHLY', 'ANNUAL'] as const).map((type) => (
            <button
              key={type}
              onClick={() => {
                const newBasis = type === 'MONTHLY' ? 'MONTHLY_GROSS' : 'ANNUAL_CTC';
                onChange({ salaryType: type, salaryBasis: newBasis, inputAmount: '' });
              }}
              className="py-2.5 px-3 rounded-xl text-xs font-bold border transition-all"
              style={{
                background: state.salaryType === type ? 'linear-gradient(135deg,#4F46E5,#7C3AED)' : 'var(--bg-primary)',
                color: state.salaryType === type ? '#fff' : 'var(--text-primary)',
                border: state.salaryType === type ? '1px solid rgba(99,102,241,0.5)' : '1px solid var(--border-color)',
              }}
            >
              {type === 'MONTHLY' ? '📅 Monthly' : '📆 Annual CTC'}
            </button>
          ))}
        </div>

        {/* Monthly sub-option */}
        {state.salaryType === 'MONTHLY' && (
          <div className="grid grid-cols-2 gap-2 pl-3">
            {(['MONTHLY_GROSS', 'MONTHLY_CTC'] as const).map((basis) => (
              <button
                key={basis}
                onClick={() => onChange({ salaryBasis: basis, inputAmount: '' })}
                className="py-2 px-3 rounded-lg text-[11px] font-bold border transition-all"
                style={{
                  background: state.salaryBasis === basis ? 'rgba(99,102,241,0.15)' : 'var(--bg-primary)',
                  color: state.salaryBasis === basis ? '#4F46E5' : 'var(--text-primary)',
                  border: state.salaryBasis === basis ? '1px solid #4F46E5' : '1px solid var(--border-color)',
                }}
              >
                {basis === 'MONTHLY_GROSS' ? 'Monthly Gross' : 'Monthly CTC'}
              </button>
            ))}
          </div>
        )}

        {/* Amount Input */}
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>₹</span>
          <input
            id="salary-input-amount"
            type="number"
            min={0}
            value={state.inputAmount}
            onChange={(e) => onChange({ inputAmount: e.target.value })}
            placeholder={
              state.salaryBasis === 'MONTHLY_GROSS' ? 'e.g. 36000'
              : state.salaryBasis === 'MONTHLY_CTC' ? 'e.g. 40000'
              : 'e.g. 485000'
            }
            className="input-field pl-8 w-full font-mono text-sm font-semibold"
            style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          />
        </div>

        {inputAmount > 0 && (
          <p className="text-[10px] px-1 font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {state.salaryBasis === 'ANNUAL_CTC'
              ? `≈ ₹${(inputAmount / 12).toLocaleString('en-IN', { maximumFractionDigits: 0 })} / month`
              : `≈ ₹${(inputAmount * 12).toLocaleString('en-IN', { maximumFractionDigits: 0 })} / year`}
          </p>
        )}
      </div>

      {/* Divider */}
      <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />

      {/* Step 2 – Employment Scheme */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white" style={{ background: 'linear-gradient(135deg,#4F46E5,#7C3AED)' }}>2</div>
          <h3 className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Employment Scheme</h3>
        </div>

        <div className="flex flex-col gap-2">
          {SCHEMES.map((scheme) => (
            <button
              key={scheme.value}
              id={`scheme-${scheme.value.toLowerCase()}`}
              onClick={() => onChange({ employmentScheme: scheme.value })}
              className="flex items-start gap-3 p-3 rounded-xl border text-left transition-all"
              style={{
                background: state.employmentScheme === scheme.value ? 'rgba(99,102,241,0.08)' : 'var(--bg-primary)',
                border: state.employmentScheme === scheme.value ? '1.5px solid #4F46E5' : '1px solid var(--border-color)',
              }}
            >
              <div
                className="w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all"
                style={{
                  borderColor: state.employmentScheme === scheme.value ? '#4F46E5' : 'var(--border-color)',
                  background: state.employmentScheme === scheme.value ? '#4F46E5' : 'transparent',
                }}
              >
                {state.employmentScheme === scheme.value && (
                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{scheme.label}</span>
                  {scheme.badge && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'rgba(99,102,241,0.15)', color: '#4F46E5' }}>
                      {scheme.badge}
                    </span>
                  )}
                </div>
                <p className="text-[10px] mt-0.5 font-medium" style={{ color: 'var(--text-secondary)' }}>{scheme.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
