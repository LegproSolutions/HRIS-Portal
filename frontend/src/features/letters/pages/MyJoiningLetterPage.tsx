import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Users, Building2, Calendar, Loader2, CheckCircle, Mail, MapPin, Briefcase } from 'lucide-react';
import { joiningLetterApi } from '@/services/letterService';

const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.07 } } };
const iv = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } };

export default function MyJoiningLetterPage() {
  const [letters, setLetters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any | null>(null);

  useEffect(() => {
    joiningLetterApi.getMine()
      .then(data => {
        const arr = Array.isArray(data) ? data : [];
        setLetters(arr);
        if (arr.length > 0) setSelected(arr[0]);
      })
      .catch(() => setLetters([]))
      .finally(() => setLoading(false));
  }, []);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={28} className="animate-spin" style={{ color: '#6366F1' }} />
      </div>
    );
  }

  if (letters.length === 0) {
    return (
      <motion.div variants={cv} initial="hidden" animate="visible" className="flex flex-col items-center justify-center h-64 gap-3 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.1)' }}>
          <FileText size={28} style={{ color: '#6366F1' }} />
        </div>
        <div>
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>No Joining Letter Found</h2>
          <p className="text-xs mt-1 max-w-sm" style={{ color: 'var(--text-secondary)' }}>
            Your joining letter will appear here once your onboarding is approved by HR.
          </p>
        </div>
      </motion.div>
    );
  }

  const letter = selected;

  return (
    <motion.div variants={cv} initial="hidden" animate="visible" className="flex flex-col gap-6">
      {/* Header */}
      <motion.div variants={iv} className="page-header flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm"
              style={{ background: 'linear-gradient(135deg,#10B981,#059669)' }}>
              <CheckCircle size={16} />
            </span>
            My Joining Letter
          </h1>
          <p className="page-subtitle">Your official appointment letter from the company</p>
        </div>
        <button onClick={handlePrint}
          className="btn-primary flex items-center gap-2 text-xs print:hidden">
          <Download size={14} /> Download / Print
        </button>
      </motion.div>

      {/* If multiple letters, show tabs */}
      {letters.length > 1 && (
        <motion.div variants={iv} className="flex items-center gap-2 overflow-x-auto print:hidden">
          {letters.map((l, i) => (
            <button
              key={l.id}
              onClick={() => setSelected(l)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selected?.id === l.id ? 'bg-indigo-600 text-white' : 'hover:bg-indigo-500/10 text-indigo-400'
              }`}
            >
              Letter {i + 1} — {new Date(l.generatedAt ?? l.createdAt).toLocaleDateString('en-IN')}
            </button>
          ))}
        </motion.div>
      )}

      {/* Letter Document */}
      {letter && (
        <motion.div variants={iv} id="joining-letter-doc"
          className="glass-card overflow-hidden"
          style={{ maxWidth: '860px', margin: '0 auto', width: '100%' }}>
          {/* Letterhead */}
          <div className="p-8 border-b" style={{ borderColor: 'var(--border-color)', background: 'linear-gradient(135deg, rgba(99,102,241,0.06), rgba(16,185,129,0.04))' }}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-black" style={{ color: 'var(--text-primary)' }}>
                  {letter.companyName ?? 'LEGPRO Technologies Pvt. Ltd.'}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Human Resources Department</p>
              </div>
              <div className="text-right text-xs" style={{ color: 'var(--text-secondary)' }}>
                <div>Date: {new Date(letter.generatedAt ?? letter.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                {letter.employeeCode && <div className="mt-0.5">Emp. Code: <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{letter.employeeCode}</span></div>}
              </div>
            </div>
          </div>

          {/* Letter Body */}
          <div className="p-8 space-y-5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)', fontFamily: 'Georgia, serif' }}>
            <div>
              <p className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>APPOINTMENT LETTER</p>
            </div>

            <p>Dear <strong style={{ color: 'var(--text-primary)' }}>{letter.employeeName}</strong>,</p>

            <p>
              We are pleased to inform you that you have been appointed as{' '}
              <strong style={{ color: 'var(--text-primary)' }}>{letter.designation ?? 'Employee'}</strong>
              {letter.department ? ` in the ${letter.department} department` : ''} at{' '}
              <strong style={{ color: 'var(--text-primary)' }}>{letter.companyName ?? 'LEGPRO Technologies Pvt. Ltd.'}</strong>.
              Your appointment is subject to the terms and conditions mentioned in this letter.
            </p>

            {/* Employment Details */}
            <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--border-color)' }}>
              <div className="px-4 py-2 text-xs font-bold uppercase tracking-wider" style={{ background: 'rgba(99,102,241,0.06)', color: 'var(--text-primary)' }}>
                Employment Details
              </div>
              <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {[
                  { icon: Briefcase, label: 'Designation', value: letter.designation },
                  { icon: Building2, label: 'Department', value: letter.department },
                  { icon: Users, label: 'Reporting Manager', value: letter.reportingManager },
                  { icon: MapPin, label: 'Work Location', value: letter.workLocation },
                  { icon: Calendar, label: 'Date of Joining', value: letter.joiningDate ? new Date(letter.joiningDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : undefined },
                  { icon: Briefcase, label: 'Employment Type', value: letter.employmentType },
                  { icon: Mail, label: 'Employee Email', value: letter.employeeEmail },
                ].filter(row => row.value).map(row => (
                  <div key={row.label} className="flex items-center gap-3 px-4 py-2.5">
                    <row.icon size={14} style={{ color: '#6366F1', flexShrink: 0 }} />
                    <span className="text-xs w-36 flex-shrink-0" style={{ color: 'var(--text-secondary)' }}>{row.label}</span>
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* CTC */}
            {letter.annualCTC && (
              <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--border-color)' }}>
                <div className="px-4 py-2 text-xs font-bold uppercase tracking-wider" style={{ background: 'rgba(245,158,11,0.06)', color: 'var(--text-primary)' }}>
                  Compensation
                </div>
                <div className="px-4 py-3 flex items-center gap-3">
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Annual CTC</span>
                  <span className="text-lg font-black font-mono" style={{ color: '#F59E0B' }}>
                    ₹{Number(letter.annualCTC).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>per annum</span>
                </div>
              </div>
            )}

            <p>
              Your employment will be governed by the company's policies and procedures as amended from time to time.
              Please sign and return a copy of this letter as an indication of your acceptance of the terms and conditions.
            </p>

            <p>We look forward to welcoming you to our team and wish you a successful career with us.</p>

            {/* Signature */}
            <div className="pt-6 flex items-end justify-between">
              <div>
                <p className="font-bold" style={{ color: 'var(--text-primary)' }}>For {letter.companyName ?? 'LEGPRO Technologies Pvt. Ltd.'}</p>
                <div className="h-10 mt-3 border-b w-40" style={{ borderColor: 'var(--border-color)' }} />
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Authorised Signatory</p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Human Resources</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold" style={{ color: '#10B981' }}>ACCEPTED</p>
                <div className="h-10 mt-3 border-b w-40" style={{ borderColor: 'var(--border-color)' }} />
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{letter.employeeName}</p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Employee Signature</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
