import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Download, CheckCircle2, Building2, Calendar } from 'lucide-react';
import { mockCandidates } from '@/services/mockData';
import type { SalaryBreakdown } from '@/features/salary-calculator/types/salaryCalculator.types';
import { offerLetterApi } from '@/services/letterService';

// ─── Location State from Salary Calculator ────────────────────────────────────

interface OfferLetterState {
  salaryStructure?: SalaryBreakdown;
  employmentScheme?: string;
  deductionType?: string;
  salaryBasis?: string;
}

function fmt(n: number): string {
  return '₹' + n.toLocaleString('en-IN');
}

export default function OfferLetterPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state ?? {}) as OfferLetterState;

  const [candidateData, setCandidateData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      offerLetterApi.getOne(id)
        .then(data => {
          setCandidateData(data);
        })
        .catch(err => {
          console.error('Failed to fetch offer letter:', err);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!loading && candidateData) {
      const timer = setTimeout(() => {
        window.print();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [loading, candidateData]);

  const dbCandidate = candidateData ? {
    name: candidateData.candidateName,
    role: candidateData.designation,
    department: candidateData.department || 'Engineering',
    joiningDate: candidateData.joiningDate || '—',
    offerDate: candidateData.joiningDate || '—',
    annualCTC: candidateData.annualCTC,
    workLocation: candidateData.workLocation || 'Bangalore, Karnataka',
    employmentType: candidateData.employmentType || 'Full-time, Permanent',
  } : null;

  const mockCandidate = mockCandidates.find((c) => c.id === id) ?? mockCandidates[0];
  const candidate = dbCandidate ?? mockCandidate;
  const salaryStructure = locationState.salaryStructure;

  // ── Determine Annual CTC display ──────────────────────────────────────────
  const annualCTCDisplay = salaryStructure
    ? `${fmt(salaryStructure.annualCTC)} per annum`
    : '₹18,00,000 per annum';

  const handlePrint = () => {
    const printElement = document.getElementById('offer-letter-document');
    if (!printElement) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Offer Letter – ${candidate.name || 'Candidate'}</title>
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: 'Inter', sans-serif; background: #ffffff; color: #111827; padding: 40px; }
            .glass-card { background: #ffffff; border: 1px solid #E2E8F0; border-radius: 1rem; padding: 2rem; }
            .border-b { border-bottom: 1px solid #E2E8F0; }
            .border-t { border-top: 1px solid #E2E8F0; }
            .divide-y > * + * { border-top: 1px solid #E2E8F0; }
            .flex { display: flex; }
            .items-center { align-items: center; }
            .justify-between { justify-content: space-between; }
            .text-sm { font-size: 0.875rem; }
            .text-xs { font-size: 0.75rem; }
            .text-lg { font-size: 1.125rem; }
            .font-bold { font-weight: 700; }
            .font-semibold { font-weight: 600; }
            .font-medium { font-weight: 500; }
            .font-mono { font-family: monospace; }
            .space-y-4 > * + * { margin-top: 1rem; }
            .space-y-3 > * + * { margin-top: 0.75rem; }
            .my-4 { margin-top: 1rem; margin-bottom: 1rem; }
            .my-6 { margin-top: 1.5rem; margin-bottom: 1.5rem; }
            .mb-8 { margin-bottom: 2rem; }
            .pb-6 { padding-bottom: 1.5rem; }
            .p-8 { padding: 2rem; }
            .p-5 { padding: 1.25rem; }
            .px-4 { padding-left: 1rem; padding-right: 1rem; }
            .py-2 { padding-top: 0.5rem; padding-bottom: 0.5rem; }
            .py-2.5 { padding-top: 0.625rem; padding-bottom: 0.625rem; }
            .py-3 { padding-top: 0.75rem; padding-bottom: 0.75rem; }
            .grid { display: grid; }
            .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .gap-8 { gap: 2rem; }
            .w-10 { width: 2.5rem; }
            .h-10 { height: 2.5rem; }
            .rounded-xl { border-radius: 0.75rem; }
            .text-white { color: #ffffff; }
            .bg-emerald-500 { background-color: #10B981; }
            .text-emerald-600 { color: #059669; }
            .text-red-400 { color: #F87171; }
            .text-cyan-500 { color: #06B6D4; }
            .text-right { text-align: right; }
            .text-left { text-align: left; }
            .w-32 { width: 8rem; }
            .mb-1 { margin-bottom: 0.25rem; }
            .mt-8 { margin-top: 2rem; }
            .pt-6 { padding-top: 1.5rem; }
            @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
          </style>
        </head>
        <body>${printElement.outerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); }, 400);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 py-8 px-4 print:p-0 print:bg-white print:min-h-0">
      {/* Top action bar (hidden during print) */}
      <div className="max-w-3xl mx-auto mb-6 flex justify-between items-center print:hidden bg-slate-800 p-4 rounded-xl border border-slate-700">
        <div className="text-white">
          <h1 className="text-sm font-bold">Offer Letter: {candidate.name}</h1>
          <p className="text-xs text-slate-400">Review your offer letter. Click the button to download or print.</p>
        </div>
        <button onClick={() => window.print()} className="btn-primary flex items-center gap-2 text-xs">
          <Download size={14} /> Click here to Download pdf
        </button>
      </div>

      <div id="offer-letter-document" className="glass-card p-8 max-w-3xl mx-auto bg-slate-950 text-slate-100 print:bg-white print:text-black print:p-0 print:border-none print:shadow-none">
        {/* Letterhead */}
        <div className="flex items-center justify-between mb-8 pb-6 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                 style={{ background: 'linear-gradient(135deg, #4F46E5, #8B5CF6)' }}>L</div>
            <div>
              <div className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>LEGPRO Technologies Pvt. Ltd.</div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>123, Tech Park, Bangalore - 560001</div>
            </div>
          </div>
          <div className="text-right text-xs" style={{ color: 'var(--text-secondary)' }}>
            <div>Date: {new Date().toLocaleDateString('en-IN')}</div>
            <div>Ref: OL-2025-{id?.slice(-3)}</div>
          </div>
        </div>

        <div className="space-y-4 text-sm" style={{ color: 'var(--text-primary)', lineHeight: '1.7' }}>
          <p className="font-semibold">Dear {candidate.name},</p>
          <p>
            We are delighted to extend an offer of employment to you for the position of{' '}
            <strong>{candidate.role}</strong> in the <strong>{candidate.department}</strong> department at{' '}
            LEGPRO Technologies Pvt. Ltd.
          </p>

          {/* Core offer details */}
          <div className="glass-card p-5 space-y-3 my-4" style={{ background: 'rgba(79,70,229,0.05)' }}>
            {[
              { label: 'Position', value: candidate.role },
              { label: 'Department', value: candidate.department },
              { label: 'Joining Date', value: candidate.joiningDate },
              { label: 'Annual CTC', value: annualCTCDisplay },
              { label: 'Work Location', value: candidate.workLocation },
              { label: 'Employment Type', value: candidate.employmentType },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between text-xs">
                <span style={{ color: 'var(--text-secondary)' }}>{row.label}</span>
                <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{row.value}</span>
              </div>
            ))}
          </div>

          {/* ── Dynamic Salary Breakup from Calculator ────────────────── */}
          {salaryStructure && salaryStructure.monthlyGross > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="my-6"
            >
              <p className="font-semibold mb-3">Salary Breakup (Monthly)</p>
              <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--border-color)' }}>
                {/* Earnings */}
                <div className="px-4 py-2" style={{ background: 'rgba(16,185,129,0.08)' }}>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500">Earnings</p>
                </div>
                {[
                  { label: 'Basic Salary', value: salaryStructure.basicSalary },
                  { label: 'HRA', value: salaryStructure.hra },
                  ...(salaryStructure.specialAllowance > 0 ? [{ label: 'Special Allowance', value: salaryStructure.specialAllowance }] : []),
                  ...(salaryStructure.conveyanceAllowance > 0 ? [{ label: 'Conveyance Allowance', value: salaryStructure.conveyanceAllowance }] : []),
                  ...(salaryStructure.medicalAllowance > 0 ? [{ label: 'Medical Allowance', value: salaryStructure.medicalAllowance }] : []),
                  ...(salaryStructure.otherAllowance > 0 ? [{ label: 'Other Allowance', value: salaryStructure.otherAllowance }] : []),
                  ...(salaryStructure.bonus > 0 ? [{ label: 'Bonus', value: salaryStructure.bonus }] : []),
                ].map((row) => (
                  <div key={row.label} className="flex justify-between px-4 py-2 text-xs border-b" style={{ borderColor: 'var(--border-color)' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{row.label}</span>
                    <span className="font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>{fmt(row.value)}</span>
                  </div>
                ))}
                <div className="flex justify-between px-4 py-2.5 text-xs font-bold" style={{ background: 'rgba(16,185,129,0.08)' }}>
                  <span className="text-emerald-600">Gross Salary</span>
                  <span className="font-mono text-emerald-600">{fmt(salaryStructure.monthlyGross)}</span>
                </div>

                {/* Deductions */}
                {salaryStructure.totalDeductions > 0 && (
                  <>
                    <div className="px-4 py-2" style={{ background: 'rgba(239,68,68,0.06)' }}>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-red-400">Deductions</p>
                    </div>
                    {[
                      { label: 'Employee PF', value: salaryStructure.employeePf },
                      { label: 'Employee ESIC', value: salaryStructure.employeeEsic },
                      { label: 'Professional Tax', value: salaryStructure.professionalTax },
                      { label: 'Labour Welfare Fund', value: salaryStructure.labourWelfareFund },
                      { label: 'TDS', value: salaryStructure.tds },
                    ].filter((r) => r.value > 0).map((row) => (
                      <div key={row.label} className="flex justify-between px-4 py-2 text-xs border-b" style={{ borderColor: 'var(--border-color)' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{row.label}</span>
                        <span className="font-mono font-semibold text-red-400">{fmt(row.value)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between px-4 py-2.5 text-xs font-bold" style={{ background: 'rgba(239,68,68,0.06)' }}>
                      <span className="text-red-400">Total Deductions</span>
                      <span className="font-mono text-red-400">{fmt(salaryStructure.totalDeductions)}</span>
                    </div>
                  </>
                )}

                {/* Net Salary */}
                <div className="flex justify-between px-4 py-3 text-sm font-black" style={{ background: 'linear-gradient(135deg,rgba(79,70,229,0.08),rgba(124,58,237,0.08))' }}>
                  <span style={{ color: '#6366f1' }}>Net Salary (In-Hand)</span>
                  <span className="font-mono" style={{ color: '#6366f1' }}>{fmt(salaryStructure.monthlyNetSalary)}</span>
                </div>

                {/* Employer Contributions */}
                {salaryStructure.totalEmployerContribution > 0 && (
                  <>
                    <div className="px-4 py-2" style={{ background: 'rgba(34,211,238,0.06)' }}>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-500">Employer Contributions</p>
                    </div>
                    {[
                      { label: 'Employer PF', value: salaryStructure.employerPf },
                      { label: 'Employer ESIC', value: salaryStructure.employerEsic },
                      { label: 'Gratuity', value: salaryStructure.gratuity },
                    ].filter((r) => r.value > 0).map((row) => (
                      <div key={row.label} className="flex justify-between px-4 py-2 text-xs border-b" style={{ borderColor: 'var(--border-color)' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{row.label}</span>
                        <span className="font-mono font-semibold text-cyan-500">{fmt(row.value)}</span>
                      </div>
                    ))}
                  </>
                )}

                {/* Annual CTC */}
                <div className="flex justify-between px-4 py-3 text-sm font-black" style={{ background: 'linear-gradient(135deg,rgba(245,158,11,0.1),rgba(234,179,8,0.1))' }}>
                  <span style={{ color: '#F59E0B' }}>Annual CTC</span>
                  <span className="font-mono" style={{ color: '#F59E0B' }}>{fmt(salaryStructure.annualCTC)}</span>
                </div>
              </div>
            </motion.div>
          )}

          <p>
            This offer is contingent upon successful completion of background verification and submission of
            required documents. Please sign and return a copy of this letter by <strong>{candidate.offerDate}</strong>.
          </p>
          <p>We look forward to welcoming you to the LEGPRO family!</p>

          <div className="mt-8 pt-6 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-xs mb-8" style={{ color: 'var(--text-secondary)' }}>Authorized Signatory</p>
                <div className="border-b w-32 mb-1" style={{ borderColor: 'var(--border-color)' }} />
                <p className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>Priya Sharma</p>
                <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>HR Manager, LEGPRO</p>
              </div>
              <div>
                <p className="text-xs mb-8" style={{ color: 'var(--text-secondary)' }}>Candidate Acceptance</p>
                <div className="border-b w-32 mb-1" style={{ borderColor: 'var(--border-color)' }} />
                <p className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{candidate.name}</p>
                <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>Date: ____________</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
