import type { SalaryBreakdown } from '../types/salaryCalculator.types';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Building2, IndianRupee } from 'lucide-react';

interface Props {
  breakdown: SalaryBreakdown;
  loading?: boolean;
}

function fmt(n: number): string {
  if (!n) return '₹0';
  return '₹' + n.toLocaleString('en-IN');
}

function Row({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</span>
      <span className="text-xs font-semibold font-mono" style={{ color: color ?? 'var(--text-primary)' }}>
        {fmt(value)}
      </span>
    </div>
  );
}

function Divider({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      className="flex items-center justify-between py-2.5 px-3 rounded-xl mt-1 mb-1"
      style={{ background: `${color}14`, border: `1px solid ${color}30` }}
    >
      <span className="text-xs font-bold" style={{ color }}>{label}</span>
      <span className="text-sm font-bold font-mono" style={{ color }}>{fmt(value)}</span>
    </div>
  );
}

export default function SalaryBreakdownPreview({ breakdown, loading }: Props) {
  const hasData = breakdown.monthlyGross > 0;

  return (
    <div className="h-full flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#4F46E5,#7C3AED)' }}>
          <IndianRupee size={16} className="text-white" />
        </div>
        <div>
          <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Monthly Salary Structure</h3>
          <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>Live preview — updates instantly</p>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col gap-2">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="skeleton h-6 rounded-lg" />
          ))}
        </div>
      ) : !hasData ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 opacity-40">
          <IndianRupee size={48} className="text-indigo-400" />
          <p className="text-sm text-center" style={{ color: 'var(--text-secondary)' }}>
            Enter a salary amount to see the<br />complete salary structure
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-0.5 overflow-y-auto pr-1">
          {/* Earnings */}
          <div className="flex items-center gap-1.5 mb-1">
            <TrendingUp size={13} className="text-emerald-600 dark:text-emerald-500" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-500">Earnings</span>
          </div>
          <Row label="Basic Salary" value={breakdown.basicSalary} />
          <Row label="HRA" value={breakdown.hra} />
          {breakdown.specialAllowance > 0 && <Row label="Special Allowance" value={breakdown.specialAllowance} />}
          {breakdown.conveyanceAllowance > 0 && <Row label="Conveyance Allowance" value={breakdown.conveyanceAllowance} />}
          {breakdown.medicalAllowance > 0 && <Row label="Medical Allowance" value={breakdown.medicalAllowance} />}
          {breakdown.otherAllowance > 0 && <Row label="Other Allowance" value={breakdown.otherAllowance} />}
          {breakdown.bonus > 0 && <Row label="Bonus" value={breakdown.bonus} />}
          <Divider label="Gross Salary" value={breakdown.monthlyGross} color="#047857" />

          {/* Deductions */}
          {breakdown.totalDeductions > 0 && (
            <>
              <div className="flex items-center gap-1.5 mt-2 mb-1">
                <TrendingDown size={13} className="text-red-500" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-red-500">Deductions</span>
              </div>
              {breakdown.employeePf > 0 && <Row label="Employee PF (EPF)" value={breakdown.employeePf} color="#DC2626" />}
              {breakdown.employeeEsic > 0 && <Row label="Employee ESIC" value={breakdown.employeeEsic} color="#DC2626" />}
              {breakdown.professionalTax > 0 && <Row label="Professional Tax" value={breakdown.professionalTax} color="#DC2626" />}
              {breakdown.labourWelfareFund > 0 && <Row label="Labour Welfare Fund" value={breakdown.labourWelfareFund} color="#DC2626" />}
              {breakdown.tds > 0 && <Row label="TDS" value={breakdown.tds} color="#DC2626" />}
              <Divider label="Total Deductions" value={breakdown.totalDeductions} color="#DC2626" />
            </>
          )}

          {/* Net Salary */}
          <motion.div
            key={breakdown.monthlyNetSalary}
            initial={{ scale: 0.97 }}
            animate={{ scale: 1 }}
            className="flex items-center justify-between py-3 px-3 rounded-xl my-1 shadow-sm"
            style={{ background: 'linear-gradient(135deg,rgba(79,70,229,0.12),rgba(124,58,237,0.12))', border: '1px solid rgba(99,102,241,0.3)' }}
          >
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Net Salary (In-Hand)</span>
            <span className="text-base font-black font-mono text-indigo-600 dark:text-indigo-400">{fmt(breakdown.monthlyNetSalary)}</span>
          </motion.div>

          {/* Employer Contributions */}
          {breakdown.totalEmployerContribution > 0 && (
            <>
              <div className="flex items-center gap-1.5 mt-2 mb-1">
                <Building2 size={13} className="text-cyan-600 dark:text-cyan-400" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-600 dark:text-cyan-400">Employer Contributions</span>
              </div>
              {breakdown.employerPf > 0 && <Row label="Employer PF" value={breakdown.employerPf} color="#0891B2" />}
              {breakdown.employerEsic > 0 && <Row label="Employer ESIC" value={breakdown.employerEsic} color="#0891B2" />}
              {breakdown.gratuity > 0 && <Row label="Gratuity" value={breakdown.gratuity} color="#0891B2" />}
              <Divider label="Total Employer Cost" value={breakdown.totalEmployerContribution} color="#0891B2" />
            </>
          )}

          {/* Annual CTC */}
          <motion.div
            key={breakdown.annualCTC}
            initial={{ scale: 0.97 }}
            animate={{ scale: 1 }}
            className="flex items-center justify-between py-3 px-3 rounded-xl mt-2 shadow-sm"
            style={{ background: 'linear-gradient(135deg,rgba(245,158,11,0.12),rgba(217,119,6,0.12))', border: '1px solid rgba(245,158,11,0.3)' }}
          >
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">Annual CTC</p>
              <p className="text-[10px] font-medium text-amber-800/80 dark:text-amber-500/60">incl. all employer contributions</p>
            </div>
            <span className="text-base font-black font-mono text-amber-700 dark:text-amber-400">{fmt(breakdown.annualCTC)}</span>
          </motion.div>

          {/* Annual Gross */}
          <div className="flex items-center justify-between py-2 px-3 mt-1 rounded-lg border" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
            <span className="text-[10px] font-semibold" style={{ color: 'var(--text-secondary)' }}>Annual Gross Salary</span>
            <span className="text-xs font-bold font-mono" style={{ color: 'var(--text-primary)' }}>{fmt(breakdown.annualGross)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
