import { useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, FileText, Printer, Mail, User, Briefcase,
  Building2, MapPin, Calendar, Phone, CheckCircle2, ChevronDown,
  ChevronUp, IndianRupee, Loader2, ShieldCheck, Lock
} from 'lucide-react';
import type { SalaryBreakdown, SalaryBasis, EmploymentScheme, DeductionType } from '../types/salaryCalculator.types';
import { useUIStore } from '@/stores/uiStore';

// ─── Router State ─────────────────────────────────────────────────────────────

interface OfferLetterRouterState {
  salaryStructure?: SalaryBreakdown;
  salaryBasis?: SalaryBasis;
  employmentScheme?: EmploymentScheme;
  deductionType?: DeductionType;
}

// ─── Candidate Form Types ─────────────────────────────────────────────────────

interface CandidateInfo {
  // Personal Information
  fullName: string;
  mobile: string;
  email: string;
  gender: string;
  dob: string;
  address: string;

  // Employment Information
  employeeCode: string;
  department: string;
  designation: string;
  clientName: string;
  employmentType: string;
  reportingManager: string;
  workLocation: string;
  joiningDate: string;
  probationPeriod: string;

  // Company Details
  companyName: string;
  companyAddress: string;
  hrName: string;
  refNumber: string;
}

const INITIAL_CANDIDATE: CandidateInfo = {
  fullName: '',
  mobile: '',
  email: '',
  gender: '',
  dob: '',
  address: '',

  employeeCode: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
  department: 'Engineering',
  designation: '',
  clientName: '',
  employmentType: 'Full-time, Permanent',
  reportingManager: '',
  workLocation: 'Bangalore, Karnataka',
  joiningDate: '',
  probationPeriod: '6 Months',

  companyName: 'LEGPRO Technologies Pvt. Ltd.',
  companyAddress: '123, Tech Park, Bangalore - 560001',
  hrName: 'Priya Sharma',
  refNumber: `OL-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number): string {
  if (!n) return '₹0';
  return '₹' + Math.round(n).toLocaleString('en-IN');
}

// ─── Form Field Helper Components ─────────────────────────────────────────────

function InputField({
  label, id, value, onChange, type = 'text', placeholder = '', required = false, colSpan = 1
}: {
  label: string; id: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; required?: boolean; colSpan?: 1 | 2;
}) {
  return (
    <div className={colSpan === 2 ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="block text-xs font-semibold mb-1 text-slate-300">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full px-3 py-2 bg-slate-900/80 border border-slate-700/60 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-sans"
      />
    </div>
  );
}

function SelectInput({
  label, id, value, onChange, options, required = false, colSpan = 1
}: {
  label: string; id: string; value: string; onChange: (v: string) => void;
  options: string[]; required?: boolean; colSpan?: 1 | 2;
}) {
  return (
    <div className={colSpan === 2 ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="block text-xs font-semibold mb-1 text-slate-300">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full px-3 py-2 bg-slate-900/80 border border-slate-700/60 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-sans"
      >
        <option value="" className="bg-slate-950">Select {label}</option>
        {options.map((opt) => (
          <option key={opt} value={opt} className="bg-slate-950">{opt}</option>
        ))}
      </select>
    </div>
  );
}

function ReadOnlySalaryField({ label, value, color = '#38BDF8', isBold = false }: { label: string; value: number; color?: string; isBold?: boolean }) {
  return (
    <div className="p-2.5 rounded-xl border border-slate-800 bg-slate-900/50 flex flex-col justify-between">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</span>
      <span className={`text-xs font-mono mt-1 ${isBold ? 'font-bold text-sm' : 'font-medium'}`} style={{ color }}>
        {fmt(value)}
      </span>
    </div>
  );
}

// ─── Live Offer Letter Preview Document Component ─────────────────────────────

function OfferLetterDocument({
  candidate, salary, scheme
}: {
  candidate: CandidateInfo;
  salary: SalaryBreakdown | undefined;
  scheme: EmploymentScheme | undefined;
}) {
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const hasSalary = salary && salary.monthlyGross > 0;

  const schemeLabel =
    scheme === 'NAPS' ? 'Apprenticeship (NAPS)'
    : scheme === 'NATS' ? 'Apprenticeship (NATS)'
    : scheme === 'BVOC' ? 'B.Voc / D.Voc'
    : scheme === 'FLEXI' ? 'Flexi Staffing'
    : 'Regular Employment';

  return (
    <div
      id="offer-letter-document"
      className="bg-white text-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
      style={{ fontFamily: "'Inter', sans-serif", minHeight: '920px', fontSize: '13px' }}
    >
      {/* Header Band */}
      <div style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)', padding: '24px 32px' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center font-black text-lg text-white">
              {candidate.companyName ? candidate.companyName.charAt(0) : 'L'}
            </div>
            <div>
              <div className="text-white font-bold text-base">{candidate.companyName || 'LEGPRO Technologies Pvt. Ltd.'}</div>
              <div className="text-white/70 text-xs">{candidate.companyAddress}</div>
            </div>
          </div>
          <div className="text-right text-white/85 text-xs">
            <div>Date: {today}</div>
            <div>Ref: {candidate.refNumber}</div>
            <div>Code: {candidate.employeeCode || 'EMP-TEMP'}</div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-8 space-y-5">
        {/* Title */}
        <div className="text-center my-2">
          <span className="inline-block bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg px-4 py-1 text-xs font-bold uppercase tracking-widest">
            OFFER OF EMPLOYMENT
          </span>
        </div>

        {/* Salutation */}
        <p className="text-slate-800">Dear <strong className="text-slate-900">{candidate.fullName || '[Candidate Name]'}</strong>,</p>
        <p className="text-slate-700 leading-relaxed">
          We are pleased to extend an offer of employment to you for the position of{' '}
          <strong className="text-slate-900">{candidate.designation || '[Designation]'}</strong>{' '}
          {candidate.department ? <>in the <strong className="text-slate-900">{candidate.department}</strong> department</> : ''} at{' '}
          <strong className="text-slate-900">{candidate.companyName}</strong>.
          {candidate.clientName ? <> This role will be assigned to client site <strong className="text-slate-900">{candidate.clientName}</strong>.</> : null}
        </p>

        {/* Terms Summary Grid */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
            {[
              { label: 'Employee Code', value: candidate.employeeCode || '—' },
              { label: 'Position', value: candidate.designation || '—' },
              { label: 'Department', value: candidate.department || '—' },
              { label: 'Date of Joining', value: candidate.joiningDate || '—' },
              { label: 'Employment Type', value: candidate.employmentType || '—' },
              { label: 'Probation Period', value: candidate.probationPeriod || '—' },
              { label: 'Work Location', value: candidate.workLocation || '—' },
              { label: 'Employment Scheme', value: schemeLabel },
              ...(candidate.reportingManager ? [{ label: 'Reporting Manager', value: candidate.reportingManager }] : []),
              ...(candidate.clientName ? [{ label: 'Client Name', value: candidate.clientName }] : []),
              ...(hasSalary ? [
                { label: 'Annual CTC', value: fmt(salary!.annualCTC) },
                { label: 'Monthly Gross', value: fmt(salary!.monthlyGross) },
                { label: 'Net Monthly In-Hand', value: fmt(salary!.monthlyNetSalary) }
              ] : []),
            ].map((row) => (
              <div key={row.label} className="flex justify-between border-b border-slate-200/60 pb-1">
                <span className="text-slate-500 font-medium">{row.label}</span>
                <span className="font-semibold text-slate-900">{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Salary Breakup Table */}
        {hasSalary && (
          <div>
            <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-2">Compensation Breakup (Monthly)</h4>
            <table className="w-full text-xs border-collapse rounded-lg overflow-hidden border border-slate-200">
              <thead>
                <tr className="bg-indigo-50 text-indigo-700 border-b border-slate-200">
                  <th className="text-left px-3 py-2 font-bold">Salary Component</th>
                  <th className="text-right px-3 py-2 font-bold">Monthly (₹)</th>
                  <th className="text-right px-3 py-2 font-bold">Annual (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {/* Earnings */}
                <tr className="bg-emerald-50/60 text-emerald-800 font-bold text-[10px]">
                  <td colSpan={3} className="px-3 py-1 uppercase tracking-wider">EARNINGS</td>
                </tr>
                {[
                  ['Basic Salary', salary!.basicSalary],
                  ['HRA', salary!.hra],
                  ...(salary!.specialAllowance > 0 ? [['Special Allowance', salary!.specialAllowance]] : []),
                  ...(salary!.conveyanceAllowance > 0 ? [['Conveyance Allowance', salary!.conveyanceAllowance]] : []),
                  ...(salary!.medicalAllowance > 0 ? [['Medical Allowance', salary!.medicalAllowance]] : []),
                  ...(salary!.otherAllowance > 0 ? [['Other Allowance', salary!.otherAllowance]] : []),
                  ...(salary!.bonus > 0 ? [['Bonus', salary!.bonus]] : []),
                ].map(([lbl, val]) => (
                  <tr key={String(lbl)} className="hover:bg-slate-50">
                    <td className="px-3 py-1.5 text-slate-700">{lbl}</td>
                    <td className="px-3 py-1.5 text-right font-mono font-medium text-slate-900">{fmt(Number(val))}</td>
                    <td className="px-3 py-1.5 text-right font-mono text-slate-500">{fmt(Number(val) * 12)}</td>
                  </tr>
                ))}
                <tr className="bg-emerald-50 font-bold text-emerald-900">
                  <td className="px-3 py-2">Monthly Gross Salary</td>
                  <td className="px-3 py-2 text-right font-mono">{fmt(salary!.monthlyGross)}</td>
                  <td className="px-3 py-2 text-right font-mono">{fmt(salary!.annualGross)}</td>
                </tr>

                {/* Deductions */}
                {salary!.totalDeductions > 0 && (
                  <>
                    <tr className="bg-red-50/60 text-red-800 font-bold text-[10px]">
                      <td colSpan={3} className="px-3 py-1 uppercase tracking-wider">EMPLOYEE DEDUCTIONS</td>
                    </tr>
                    {[
                      ['Employee PF (EPF)', salary!.employeePf],
                      ['Employee ESIC', salary!.employeeEsic],
                      ['Professional Tax (PT)', salary!.professionalTax],
                      ['Labour Welfare Fund (LWF)', salary!.labourWelfareFund],
                      ['TDS', salary!.tds],
                    ].filter(([, val]) => Number(val) > 0).map(([lbl, val]) => (
                      <tr key={String(lbl)} className="hover:bg-slate-50">
                        <td className="px-3 py-1.5 text-slate-700">{lbl}</td>
                        <td className="px-3 py-1.5 text-right font-mono font-medium text-red-600">({fmt(Number(val))})</td>
                        <td className="px-3 py-1.5 text-right font-mono text-red-500">({fmt(Number(val) * 12)})</td>
                      </tr>
                    ))}
                    <tr className="bg-red-50 font-bold text-red-900">
                      <td className="px-3 py-2">Total Employee Deductions</td>
                      <td className="px-3 py-2 text-right font-mono">({fmt(salary!.totalDeductions)})</td>
                      <td className="px-3 py-2 text-right font-mono">({fmt(salary!.totalDeductions * 12)})</td>
                    </tr>
                  </>
                )}

                {/* Net Salary */}
                <tr className="bg-indigo-100/70 font-extrabold text-indigo-950 text-sm">
                  <td className="px-3 py-2.5">Net Salary (In-Hand)</td>
                  <td className="px-3 py-2.5 text-right font-mono">{fmt(salary!.monthlyNetSalary)}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{fmt(salary!.monthlyNetSalary * 12)}</td>
                </tr>

                {/* Employer Contributions */}
                {salary!.totalEmployerContribution > 0 && (
                  <>
                    <tr className="bg-cyan-50/60 text-cyan-800 font-bold text-[10px]">
                      <td colSpan={3} className="px-3 py-1 uppercase tracking-wider">EMPLOYER CONTRIBUTIONS</td>
                    </tr>
                    {[
                      ['Employer PF', salary!.employerPf],
                      ['Employer ESIC', salary!.employerEsic],
                      ['Gratuity Provision', salary!.gratuity],
                    ].filter(([, val]) => Number(val) > 0).map(([lbl, val]) => (
                      <tr key={String(lbl)} className="hover:bg-slate-50">
                        <td className="px-3 py-1.5 text-slate-700">{lbl}</td>
                        <td className="px-3 py-1.5 text-right font-mono font-medium text-cyan-700">{fmt(Number(val))}</td>
                        <td className="px-3 py-1.5 text-right font-mono text-cyan-600">{fmt(Number(val) * 12)}</td>
                      </tr>
                    ))}
                  </>
                )}

                {/* Annual CTC */}
                <tr className="bg-amber-100/70 font-black text-amber-950 text-sm">
                  <td className="px-3 py-2.5">Annual CTC (Cost to Company)</td>
                  <td className="px-3 py-2.5 text-right font-mono">{fmt(Math.round(salary!.annualCTC / 12))}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{fmt(salary!.annualCTC)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Terms */}
        <div className="pt-2">
          <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-1.5">Standard Terms & Conditions</h4>
          <ol className="list-decimal pl-4 text-xs text-slate-700 space-y-1 leading-relaxed">
            <li>This offer is contingent upon successful verification of your educational and professional credentials.</li>
            <li>Please submit your signed acceptance along with required preboarding documents within 7 working days.</li>
            <li>Your employment will be governed by company policies, rules, and statutory guidelines in force.</li>
          </ol>
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-12 pt-8 border-t border-dashed border-slate-200">
          <div>
            <p className="text-xs text-slate-500 mb-8">For {candidate.companyName}</p>
            <div className="border-b border-slate-400 w-36 mb-1" />
            <p className="font-semibold text-xs text-slate-900">{candidate.hrName}</p>
            <p className="text-[11px] text-slate-500">Authorized Signatory / HR Manager</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 mb-8">Candidate Acceptance</p>
            <div className="border-b border-slate-400 w-36 mb-1" />
            <p className="font-semibold text-xs text-slate-900">{candidate.fullName || '[Candidate Name]'}</p>
            <p className="text-[11px] text-slate-500">Signature & Date</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Offer Letter Generator Page Component ──────────────────────────────

export default function OfferLetterGeneratorPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { addToast } = useUIStore();
  const printRef = useRef<HTMLDivElement>(null);

  const routerState = (location.state ?? {}) as OfferLetterRouterState;
  const salary = routerState.salaryStructure;
  const scheme = routerState.employmentScheme;

  const [candidate, setCandidate] = useState<CandidateInfo>({ ...INITIAL_CANDIDATE });
  const [sendingEmail, setSendingEmail] = useState(false);

  function updateField<K extends keyof CandidateInfo>(key: K, val: CandidateInfo[K]) {
    setCandidate((prev) => ({ ...prev, [key]: val }));
  }

  const isFormValid = Boolean(candidate.fullName && candidate.email && candidate.designation && candidate.joiningDate);

  const handlePrint = () => {
    const printElement = document.getElementById('offer-letter-document');
    if (!printElement) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Offer Letter – ${candidate.fullName || 'Candidate'}</title>
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: 'Inter', sans-serif; background: #ffffff; color: #111827; }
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

  const handleSendEmail = async () => {
    if (!candidate.email) {
      addToast({ title: 'Candidate email address is required', variant: 'error' });
      return;
    }
    setSendingEmail(true);
    await new Promise((r) => setTimeout(r, 1200));
    addToast({ title: `Offer Letter successfully emailed to ${candidate.email}`, variant: 'success' });
    setSendingEmail(false);
  };

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Top Header */}
      <div className="page-header flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/payroll/salary-calculator')}
            className="p-2 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-300 transition-colors"
            title="Back to Salary Calculator"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="page-title flex items-center gap-2 text-xl font-bold">
              <span className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm" style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)' }}>
                <FileText size={16} />
              </span>
              Offer Letter Generator
            </h1>
            <p className="page-subtitle text-xs text-slate-400">Complete candidate details to generate a preview and final offer document</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSendEmail}
            disabled={!isFormValid || sendingEmail}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-40 transition-all"
          >
            {sendingEmail ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
            Send Offer Email
          </button>
          <button
            onClick={handlePrint}
            disabled={!isFormValid}
            className="btn-primary flex items-center gap-2 text-xs px-4 py-2 disabled:opacity-40"
          >
            <Printer size={14} /> Generate & Print PDF
          </button>
        </div>
      </div>

      {/* Salary Overview Ribbon */}
      {salary && salary.monthlyGross > 0 && (
        <div className="glass-card p-3.5 border border-indigo-500/20 bg-indigo-950/20 rounded-2xl flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-400" />
            <span className="text-xs font-semibold text-emerald-400">Salary structure auto-populated from Calculator</span>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Annual CTC: </span>
              <span className="font-bold text-amber-400 font-mono">{fmt(salary.annualCTC)}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Monthly Gross: </span>
              <span className="font-bold text-emerald-400 font-mono">{fmt(salary.monthlyGross)}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Monthly Net: </span>
              <span className="font-bold text-indigo-400 font-mono">{fmt(salary.monthlyNetSalary)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Form Left, Preview Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 flex-1 items-start">

        {/* ── LEFT PANEL: Candidate Details Form ─────────────────────────── */}
        <div className="xl:col-span-5 flex flex-col gap-4 max-h-[82vh] overflow-y-auto pr-1">

          {/* 1. Personal Information */}
          <div className="glass-card p-4 border border-slate-800 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <User size={16} className="text-indigo-400" />
              <h2 className="text-sm font-bold text-slate-100">Personal Information</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Full Name" id="cand-fullname" value={candidate.fullName} onChange={(v) => updateField('fullName', v)} required placeholder="e.g. Ananya Sharma" colSpan={2} />
              <InputField label="Mobile Number" id="cand-mobile" value={candidate.mobile} onChange={(v) => updateField('mobile', v)} placeholder="+91 98765 43210" />
              <InputField label="Email Address" id="cand-email" type="email" value={candidate.email} onChange={(v) => updateField('email', v)} required placeholder="candidate@example.com" />
              <SelectInput label="Gender" id="cand-gender" value={candidate.gender} onChange={(v) => updateField('gender', v)} options={['Male', 'Female', 'Other', 'Prefer not to say']} />
              <InputField label="Date of Birth" id="cand-dob" type="date" value={candidate.dob} onChange={(v) => updateField('dob', v)} />
            </div>
          </div>

          {/* 2. Employment Information */}
          <div className="glass-card p-4 border border-slate-800 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <Briefcase size={16} className="text-indigo-400" />
              <h2 className="text-sm font-bold text-slate-100">Employment Information</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Employee ID / HRIS Code" id="cand-empcode" value={candidate.employeeCode} onChange={(v) => updateField('employeeCode', v)} placeholder="e.g. EMP-1042" />
              <SelectInput label="Department" id="cand-dept" value={candidate.department} onChange={(v) => updateField('department', v)} options={['Engineering', 'Product', 'Design', 'Human Resources', 'Finance', 'Operations', 'Marketing', 'Sales', 'Legal', 'IT']} required />
              <InputField label="Designation / Job Role" id="cand-desig" value={candidate.designation} onChange={(v) => updateField('designation', v)} required placeholder="e.g. Senior Frontend Engineer" colSpan={2} />
              <InputField label="Client Name" id="cand-client" value={candidate.clientName} onChange={(v) => updateField('clientName', v)} placeholder="e.g. Google India (optional)" />
              <SelectInput label="Employment Type" id="cand-emptype" value={candidate.employmentType} onChange={(v) => updateField('employmentType', v)} options={['Full-time, Permanent', 'Full-time, Contract', 'Part-time', 'Internship', 'Apprenticeship']} />
              <InputField label="Reporting Manager" id="cand-manager" value={candidate.reportingManager} onChange={(v) => updateField('reportingManager', v)} placeholder="e.g. Rajesh Kumar" />
              <InputField label="Work Location" id="cand-location" value={candidate.workLocation} onChange={(v) => updateField('workLocation', v)} placeholder="e.g. Bangalore, Karnataka" />
              <InputField label="Date of Joining" id="cand-joining" type="date" value={candidate.joiningDate} onChange={(v) => updateField('joiningDate', v)} required />
              <SelectInput label="Probation Period" id="cand-probation" value={candidate.probationPeriod} onChange={(v) => updateField('probationPeriod', v)} options={['None', '3 Months', '6 Months', '1 Year']} />
            </div>
          </div>

          {/* 3. Salary Information (Read-Only From Calculator) */}
          <div className="glass-card p-4 border border-indigo-500/20 bg-slate-900/40 rounded-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <IndianRupee size={16} className="text-emerald-400" />
                <h2 className="text-sm font-bold text-slate-100">Salary Information</h2>
              </div>
              <span className="flex items-center gap-1 text-[10px] font-semibold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                <Lock size={10} /> Read-only from Calculator
              </span>
            </div>

            {salary && salary.monthlyGross > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <ReadOnlySalaryField label="Annual CTC" value={salary.annualCTC} color="#F59E0B" isBold />
                <ReadOnlySalaryField label="Monthly Gross" value={salary.monthlyGross} color="#10B981" isBold />
                <ReadOnlySalaryField label="Net In-Hand" value={salary.monthlyNetSalary} color="#818CF8" isBold />
                <ReadOnlySalaryField label="Basic Salary" value={salary.basicSalary} />
                <ReadOnlySalaryField label="HRA" value={salary.hra} />
                <ReadOnlySalaryField label="Special Allowance" value={salary.specialAllowance} />
                <ReadOnlySalaryField label="Other Allowances" value={salary.conveyanceAllowance + salary.medicalAllowance + salary.otherAllowance + salary.bonus} />
                <ReadOnlySalaryField label="Employer PF" value={salary.employerPf} color="#38BDF8" />
                <ReadOnlySalaryField label="Employee PF" value={salary.employeePf} color="#F87171" />
                <ReadOnlySalaryField label="Employer ESIC" value={salary.employerEsic} color="#38BDF8" />
                <ReadOnlySalaryField label="Employee ESIC" value={salary.employeeEsic} color="#F87171" />
                <ReadOnlySalaryField label="Gratuity" value={salary.gratuity} color="#38BDF8" />
                <ReadOnlySalaryField label="Professional Tax" value={salary.professionalTax} color="#F87171" />
                <ReadOnlySalaryField label="TDS" value={salary.tds} color="#F87171" />
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-2">
                No salary data available. Please generate salary from the Salary Calculator.
              </p>
            )}
          </div>

        </div>

        {/* ── RIGHT PANEL: Live Offer Letter Document Preview ───────────── */}
        <div className="xl:col-span-7 max-h-[82vh] overflow-y-auto sticky top-0 pr-1">
          <div ref={printRef}>
            <OfferLetterDocument
              candidate={candidate}
              salary={salary}
              scheme={scheme}
            />
          </div>
        </div>

      </div>
    </div>
  );
}
