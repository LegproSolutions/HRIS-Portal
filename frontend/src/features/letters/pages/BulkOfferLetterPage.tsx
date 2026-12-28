import { useState, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Download, Upload, CheckCircle, XCircle, AlertTriangle,
  FileSpreadsheet, Send, Loader2, ArrowLeft, ArrowRight,
  Users, Check
} from 'lucide-react';
import { parseCSVRows, generateOfferLetterTemplate, offerLetterApi, type BulkCandidateRow } from '@/services/letterService';
import { useUIStore } from '@/stores/uiStore';

// ─── Types ────────────────────────────────────────────────────────────────────

type Step = 1 | 2 | 3 | 4;

interface ProcessResult {
  email: string;
  name: string;
  success: boolean;
  error?: string;
}

// ─── Step Labels ──────────────────────────────────────────────────────────────

const STEPS = [
  { n: 1 as Step, label: 'Download Template', icon: Download },
  { n: 2 as Step, label: 'Upload File', icon: Upload },
  { n: 3 as Step, label: 'Validate & Review', icon: CheckCircle },
  { n: 4 as Step, label: 'Generate & Send', icon: Send },
];

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function BulkOfferLetterPage() {
  const navigate = useNavigate();
  const { addToast } = useUIStore();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>(1);
  const [rows, setRows] = useState<BulkCandidateRow[]>([]);
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<ProcessResult[]>([]);
  const [batchId] = useState(`BATCH-${Date.now()}`);

  // ─── Step 1: Download template ─────────────────────────────────────────────

  const handleDownloadTemplate = () => {
    generateOfferLetterTemplate();
    addToast({ title: 'Template downloaded! Fill it and come back to upload.', variant: 'success' });
  };

  // ─── Step 2: Upload & parse file ──────────────────────────────────────────

  const handleFileChange = useCallback(async (file: File) => {
    if (!file) return;

    try {
      // Try using xlsx if available, fall back to CSV
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const { read, utils } = await import('xlsx');
        const buffer = await file.arrayBuffer();
        const wb = read(buffer);
        const ws = wb.Sheets[wb.SheetNames[0]];
        const csvStr = utils.sheet_to_csv(ws);
        const parsed = parseCSVRows(csvStr);
        setRows(parsed);
        addToast({ title: `Parsed ${parsed.length} rows from Excel`, variant: 'success' });
      } else {
        const text = await file.text();
        const parsed = parseCSVRows(text);
        setRows(parsed);
        addToast({ title: `Parsed ${parsed.length} rows from CSV`, variant: 'success' });
      }
      setStep(3);
    } catch (err: any) {
      addToast({ title: 'Failed to parse file: ' + err.message, variant: 'error' });
    }
  }, [addToast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileChange(file);
  }, [handleFileChange]);

  // ─── Step 4: Generate ──────────────────────────────────────────────────────

  const handleGenerate = async () => {
    const validRows = rows.filter(r => r._valid);
    if (validRows.length === 0) {
      addToast({ title: 'No valid rows to process', variant: 'error' });
      return;
    }

    setProcessing(true);
    setStep(4);
    try {
      const payload = validRows.map(r => ({
        candidateName: r.candidateName,
        candidateEmail: r.candidateEmail,
        candidateMobile: r.candidateMobile,
        gender: r.gender,
        dob: r.dob,
        address: r.address,
        employeeCode: r.employeeCode,
        designation: r.designation,
        department: r.department,
        clientName: r.clientName,
        employmentType: r.employmentType,
        reportingManager: r.reportingManager,
        workLocation: r.workLocation,
        joiningDate: r.joiningDate,
        probationPeriod: r.probationPeriod,
        companyName: r.companyName,
        annualCTC: r.annualCTC,
      }));

      const resp = await offerLetterApi.createBulk(payload, batchId);
      const processedResults: ProcessResult[] = (resp.results ?? []).map((r: any, i: number) => ({
        email: r.email ?? validRows[i]?.candidateEmail ?? '',
        name: validRows[i]?.candidateName ?? '',
        success: r.success,
        error: r.error,
      }));
      setResults(processedResults);
    } catch (err: any) {
      addToast({ title: 'Bulk generation failed: ' + err.message, variant: 'error' });
    } finally {
      setProcessing(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  const validCount = rows.filter(r => r._valid).length;
  const errorCount = rows.filter(r => !r._valid).length;
  const successCount = results.filter(r => r.success).length;
  const failCount = results.filter(r => !r.success).length;

  const clientCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    rows.forEach(r => {
      if (r._valid) {
        const client = r.clientName || 'Internal / No Client';
        counts[client] = (counts[client] || 0) + 1;
      }
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [rows]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/letters/offer-letters')}
          className="p-2 rounded-xl hover:bg-indigo-500/10 text-indigo-400 transition-colors">
          <ArrowLeft size={16} />
        </button>
        <div>
          <h1 className="page-title flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm"
              style={{ background: 'linear-gradient(135deg,#10B981,#059669)' }}>
              <Users size={16} />
            </span>
            Bulk Offer Letter Generator
          </h1>
          <p className="page-subtitle">Generate offer letters for multiple candidates at once using an Excel/CSV file</p>
        </div>
      </div>

      {/* Stepper */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between relative">
          <div className="absolute top-4 left-0 right-0 h-0.5 z-0" style={{ background: 'var(--border-color)' }} />
          {STEPS.map(({ n, label, icon: Icon }) => (
            <div key={n} className="flex flex-col items-center gap-1.5 z-10">
              <button
                onClick={() => { if (n < step || (n === step)) {} }}
                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  n < step ? 'bg-emerald-500 text-white' :
                  n === step ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/30' :
                  'text-white'
                }`}
                style={n > step ? { background: 'var(--glass-bg)', border: '2px solid var(--border-color)' } : {}}
              >
                {n < step ? <Check size={14} /> : <Icon size={14} />}
              </button>
              <span className={`text-[10px] font-semibold whitespace-nowrap hidden sm:block ${n === step ? 'text-indigo-400' : ''}`}
                style={{ color: n === step ? undefined : 'var(--text-secondary)' }}>
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="step1"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="glass-card p-8 flex flex-col items-center gap-5 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.1)' }}>
              <FileSpreadsheet size={32} style={{ color: '#6366F1' }} />
            </div>
            <div>
              <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Download Excel Template</h2>
              <p className="text-sm max-w-md" style={{ color: 'var(--text-secondary)' }}>
                Download the pre-formatted CSV template, fill in candidate details for all rows, then upload it in the next step.
              </p>
            </div>

            <div className="glass-card p-4 text-left w-full max-w-md text-xs space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
              <div className="font-bold text-xs mb-2" style={{ color: 'var(--text-primary)' }}>Required Columns</div>
              {['Candidate Name', 'Email', 'Designation'].map(c => (
                <div key={c} className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
                  <span className="font-semibold">{c}</span>
                </div>
              ))}
              <div className="font-bold text-xs mb-2 mt-3" style={{ color: 'var(--text-primary)' }}>Optional Columns</div>
              {['Mobile', 'Department', 'Client Name', 'Work Location', 'Joining Date', 'Annual CTC', 'Reporting Manager', 'Employee Code'].map(c => (
                <div key={c} className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-400 flex-shrink-0" />
                  {c}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button onClick={handleDownloadTemplate}
                className="btn-primary flex items-center gap-2">
                <Download size={14} /> Download Template (.csv)
              </button>
              <button onClick={() => setStep(2)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold hover:bg-indigo-500/10 text-indigo-400 transition-all"
                style={{ borderColor: 'rgba(99,102,241,0.3)' }}>
                Skip — I have a file ready <ArrowRight size={12} />
              </button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="step2"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="glass-card p-8 flex flex-col items-center gap-5 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.1)' }}>
              <Upload size={32} style={{ color: '#10B981' }} />
            </div>
            <div>
              <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Upload Your File</h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Accepts .csv, .xlsx, or .xls files</p>
            </div>

            <div
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}
              onClick={() => fileRef.current?.click()}
              className="w-full max-w-lg border-2 border-dashed rounded-2xl p-10 cursor-pointer hover:bg-indigo-500/5 transition-all"
              style={{ borderColor: 'rgba(99,102,241,0.3)' }}
            >
              <FileSpreadsheet size={36} className="mx-auto mb-3 opacity-40" style={{ color: 'var(--text-secondary)' }} />
              <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                Drag & drop your file here, or <span className="text-indigo-400 font-bold">click to browse</span>
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Supports CSV, Excel (.xlsx, .xls)</p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFileChange(f); }}
            />
            <button onClick={() => setStep(1)} className="text-xs text-indigo-400 hover:underline">← Back</button>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="step3"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="flex flex-col gap-4">
            {/* Summary bar */}
            <div className="glass-card p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Validation Results</h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {rows.length} rows parsed · <span className="text-emerald-400 font-semibold">{validCount} valid</span>
                    {errorCount > 0 && <> · <span className="text-red-400 font-semibold">{errorCount} errors</span></>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setStep(2)} className="text-xs text-indigo-400 hover:underline">← Re-upload</button>
                  <button
                    disabled={validCount === 0}
                    onClick={handleGenerate}
                    className="btn-primary flex items-center gap-2 text-xs disabled:opacity-50"
                  >
                    Generate {validCount} Offer Letters <ArrowRight size={12} />
                  </button>
                </div>
              </div>

              {clientCounts.length > 0 && (
                <div className="border-t pt-3 flex flex-wrap gap-2 items-center" style={{ borderColor: 'var(--border-color)' }}>
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Candidates by Client:</span>
                  {clientCounts.map(c => (
                    <span key={c.name} className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {c.name}: <strong className="text-white font-bold">{c.count}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Table */}
            <div className="glass-card overflow-hidden">
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 z-10" style={{ background: 'var(--glass-bg)' }}>
                    <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                      {['Row', 'Status', 'Candidate Name', 'Email', 'Designation', 'Client Name', 'CTC', 'Issues'].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 font-semibold uppercase tracking-wider text-[10px]"
                          style={{ color: 'var(--text-secondary)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                    {rows.map((r, index) => (
                      <tr key={r._rowIndex} className={r._valid ? '' : 'bg-red-500/5'}>
                        <td className="px-4 py-2.5 font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>{index + 1}</td>
                        <td className="px-4 py-2.5">
                          {r._valid
                            ? <span className="flex items-center gap-1 text-emerald-400"><CheckCircle size={12} /> Valid</span>
                            : <span className="flex items-center gap-1 text-red-400"><XCircle size={12} /> Error</span>
                          }
                        </td>
                        <td className="px-4 py-2.5 font-semibold" style={{ color: 'var(--text-primary)' }}>{r.candidateName || <span className="text-red-400">—</span>}</td>
                        <td className="px-4 py-2.5" style={{ color: 'var(--text-secondary)' }}>{r.candidateEmail || <span className="text-red-400">—</span>}</td>
                        <td className="px-4 py-2.5" style={{ color: 'var(--text-secondary)' }}>{r.designation || '—'}</td>
                        <td className="px-4 py-2.5" style={{ color: 'var(--text-secondary)' }}>{r.clientName || '—'}</td>
                        <td className="px-4 py-2.5 font-mono" style={{ color: '#F59E0B' }}>
                          {r.annualCTC ? `₹${Number(r.annualCTC).toLocaleString('en-IN')}` : '—'}
                        </td>
                        <td className="px-4 py-2.5">
                          {r._errors.length > 0
                            ? <span className="text-red-400">{r._errors.join('; ')}</span>
                            : <span style={{ color: 'var(--text-muted)' }}>—</span>
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div key="step4"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="flex flex-col gap-4">
            {processing ? (
              <div className="glass-card p-10 flex flex-col items-center gap-4 text-center">
                <Loader2 size={36} className="animate-spin" style={{ color: '#6366F1' }} />
                <div>
                  <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Generating Offer Letters…</h2>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Processing {rows.filter(r => r._valid).length} candidates</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {/* Summary */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Total Processed', value: results.length, color: '#6366F1', bg: 'rgba(99,102,241,0.1)' },
                    { label: 'Generated Successfully', value: successCount, color: '#10B981', bg: 'rgba(16,185,129,0.1)' },
                    { label: 'Failed', value: failCount, color: '#EF4444', bg: 'rgba(239,68,68,0.1)' },
                  ].map(s => (
                    <div key={s.label} className="glass-card stat-card">
                      <div className="text-2xl font-black mb-0.5" style={{ color: s.color }}>{s.value}</div>
                      <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Results table */}
                <div className="glass-card overflow-hidden">
                  <div className="p-4 border-b font-bold text-sm" style={{ color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}>
                    Processing Report
                  </div>
                  <div className="overflow-x-auto max-h-72">
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 z-10" style={{ background: 'var(--glass-bg)' }}>
                        <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                          {['Candidate', 'Email', 'Result', 'Details'].map(h => (
                            <th key={h} className="text-left px-4 py-2 font-semibold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                        {results.map((r, i) => (
                          <tr key={i} className={r.success ? '' : 'bg-red-500/5'}>
                            <td className="px-4 py-2.5 font-semibold" style={{ color: 'var(--text-primary)' }}>{r.name}</td>
                            <td className="px-4 py-2.5" style={{ color: 'var(--text-secondary)' }}>{r.email}</td>
                            <td className="px-4 py-2.5">
                              {r.success
                                ? <span className="flex items-center gap-1 text-emerald-400 font-semibold"><CheckCircle size={12} /> Generated</span>
                                : <span className="flex items-center gap-1 text-red-400 font-semibold"><XCircle size={12} /> Failed</span>
                              }
                            </td>
                            <td className="px-4 py-2.5" style={{ color: 'var(--text-secondary)' }}>{r.error ?? '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={() => navigate('/letters/offer-letters')} className="btn-primary flex items-center gap-2 text-xs">
                    View All Offer Letters <ArrowRight size={12} />
                  </button>
                  <button onClick={() => { setStep(1); setRows([]); setResults([]); }}
                    className="text-xs text-indigo-400 hover:underline">
                    Generate Another Batch
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
