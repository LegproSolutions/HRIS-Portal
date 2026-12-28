import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, FileSpreadsheet, AlertCircle, CheckCircle2, ChevronRight,
  Database, Users, Building2, Calendar, FileText, ArrowRight, Loader2, RefreshCw
} from 'lucide-react';
import { clientService } from '@/services/clientService';
import { attendanceService } from '@/services/attendanceService';
import { useUIStore } from '@/stores/uiStore';
import type { Client } from '@/types/client';

const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } };
const iv = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0 } };

export default function AttendanceImportPage() {
  const { addToast } = useUIStore();

  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [attendanceType, setAttendanceType] = useState<'INTERNAL' | 'EXTERNAL'>('EXTERNAL');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const [stats, setStats] = useState<{ clientCount: number; employeeCount: number; history: any[] } | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  
  // Import result state
  const [result, setResult] = useState<{
    success: boolean;
    total: number;
    successCount: number;
    failedCount: number;
    updatedCount: number;
    errors: { row: number; employeeCode?: string; employeeName?: string; error: string }[];
  } | null>(null);

  // Load clients and stats
  const loadStatsAndHistory = async () => {
    try {
      setLoadingHistory(true);
      const [clientList, backendStats, historyData] = await Promise.all([
        clientService.list(),
        attendanceService.getUploadStats(),
        attendanceService.getUploadHistory()
      ]);
      setClients(clientList.filter(c => c.attendanceSource === 'CLIENT_UPLOAD'));
      setStats(backendStats);
      setHistory(historyData?.logs || []);
    } catch (err) {
      console.error('Failed to load import dashboard details', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadStatsAndHistory();
  }, []);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      const ext = droppedFile.name.split('.').pop()?.toLowerCase();
      if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
        setFile(droppedFile);
      } else {
        addToast({ title: 'Invalid File', description: 'Please drop a valid Excel (.xlsx, .xls) or CSV file.', variant: 'error' });
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (attendanceType === 'EXTERNAL' && !selectedClientId) {
      addToast({ title: 'Validation Error', description: 'Please select a Client Partner.', variant: 'error' });
      return;
    }
    if (!file) {
      addToast({ title: 'Validation Error', description: 'Please choose or drop an Excel attendance sheet.', variant: 'error' });
      return;
    }

    try {
      setUploading(true);
      setResult(null);
      const res = await attendanceService.import(attendanceType, selectedClientId || null, month, year, file);
      
      setResult({
        success: res.validationStatus,
        total: res.total,
        successCount: res.success,
        failedCount: res.failed,
        updatedCount: res.updated,
        errors: res.errors
      });

      if (!res.validationStatus) {
        addToast({ 
          title: 'Validation Failed', 
          description: `Attendance validation failed with ${res.failed} errors. No records were saved.`, 
          variant: 'error' 
        });
      } else {
        addToast({ 
          title: 'Import Successful', 
          description: `All ${res.success} attendance records successfully imported/updated!`, 
          variant: 'success' 
        });
        setFile(null);
      }
      loadStatsAndHistory();
    } catch (err: any) {
      console.error(err);
      addToast({ title: 'Import Failed', description: err.response?.data?.message || 'Failed to process attendance sheet.', variant: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const getMonthName = (m: number): string => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[m - 1] || '';
  };

  return (
    <motion.div variants={cv} initial="hidden" animate="visible" className="flex flex-col gap-6">
      {/* Header */}
      <motion.div variants={iv} className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Client-Deployed Attendance Import</h1>
          <p className="page-subtitle">Process client-provided biometric/timesheet files & populate associate payroll registers</p>
        </div>
        <button 
          onClick={loadStatsAndHistory} 
          className="p-2 rounded-xl border border-slate-800 hover:bg-slate-800 transition-colors"
          style={{ color: 'var(--text-secondary)' }}
        >
          <RefreshCw size={14} className={loadingHistory ? 'animate-spin' : ''} />
        </button>
      </motion.div>

      {/* Stats Cards */}
      <motion.div variants={iv} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-5 flex items-center gap-4 border" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Building2 size={24} />
          </div>
          <div>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Excel-Mapped Clients</span>
            <h3 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{stats?.clientCount ?? 0}</h3>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4 border" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Users size={24} />
          </div>
          <div>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Total Active Workforce</span>
            <h3 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{stats?.employeeCount ?? 0}</h3>
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4 border" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-purple-500/10 text-purple-600 dark:text-purple-400">
            <Database size={24} />
          </div>
          <div>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Upload Logs Saved</span>
            <h3 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{history.length}</h3>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Import Panel */}
        <motion.div variants={iv} className="glass-card p-6 lg:col-span-2 flex flex-col gap-5 border" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-2 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
            <FileSpreadsheet className="text-indigo-600 dark:text-indigo-400" size={18} />
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Import Excel Sheet</h2>
          </div>

          <form onSubmit={handleImportSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Select Attendance Type</label>
              <div className="grid grid-cols-2 gap-2 p-1.5 rounded-xl border" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
                <button
                  type="button"
                  onClick={() => { setAttendanceType('INTERNAL'); setSelectedClientId(''); }}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${attendanceType === 'INTERNAL' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                >
                  Internal Attendance
                </button>
                <button
                  type="button"
                  onClick={() => setAttendanceType('EXTERNAL')}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${attendanceType === 'EXTERNAL' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                >
                  External Client Attendance
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {attendanceType === 'EXTERNAL' ? (
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Client Partner</label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                    className="border rounded-xl text-xs px-3 py-2.5 w-full outline-none focus:ring-2 focus:ring-indigo-500 font-semibold transition-colors"
                    style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                  >
                    <option value="">Select client...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.clientName} ({c.clientCode})</option>)}
                  </select>
                </div>
              ) : (
                <div className="hidden md:block" />
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Month</label>
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="border rounded-xl text-xs px-3 py-2.5 w-full outline-none focus:ring-2 focus:ring-indigo-500 font-semibold transition-colors"
                  style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                    <option key={m} value={m}>{getMonthName(m)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Year</label>
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="border rounded-xl text-xs px-3 py-2.5 w-full outline-none focus:border-indigo-500 font-semibold transition-colors"
                  style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  {[2025, 2026, 2027, 2028].map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dropzone */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center gap-3 transition-colors ${
                dragActive ? 'border-indigo-500 bg-indigo-500/10' : 'hover:border-indigo-500'
              }`}
              style={{ background: 'var(--bg-primary)', borderColor: dragActive ? '#6366F1' : 'var(--border-color)' }}
            >
              <input
                type="file"
                id="file-upload"
                onChange={handleFileChange}
                accept=".xlsx,.xls,.csv"
                className="hidden"
              />
              
              <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <Upload size={20} />
              </div>

              {file ? (
                <div className="text-center">
                  <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{file.name}</p>
                  <p className="text-[10px] font-medium mt-0.5" style={{ color: 'var(--text-muted)' }}>{(file.size / 1024).toFixed(1)} KB</p>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="text-[10px] font-bold text-red-600 dark:text-red-400 hover:underline mt-1"
                  >
                    Remove File
                  </button>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <label htmlFor="file-upload" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer">
                      Click to upload
                    </label>{' '}
                    or drag & drop
                  </p>
                  <p className="text-[10px] mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>Excel sheets (.xlsx, .xls) or CSV files up to 10MB</p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs shadow-md"
              style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)' }}
            >
              {uploading ? (
                <><Loader2 size={14} className="animate-spin" /> Analyzing & Processing Sheet...</>
              ) : (
                <><FileSpreadsheet size={14} /> Validate & Process Attendance</>
              )}
            </button>
          </form>

          {/* Results Summary */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 p-4 border rounded-2xl space-y-3"
                style={{ background: 'var(--bg-primary)', borderColor: result.failedCount > 0 ? '#F59E0B' : '#10B981' }}
              >
                <div className="flex items-center gap-2">
                  {result.failedCount > 0 ? (
                    <AlertCircle className="text-amber-500" size={18} />
                  ) : (
                    <CheckCircle2 className="text-emerald-500" size={18} />
                  )}
                  <h3 className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    Import Process Complete — {result.successCount} succeeded, {result.failedCount} failed
                  </h3>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 rounded-xl border" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                    <span className="text-[10px] font-semibold block" style={{ color: 'var(--text-muted)' }}>Total Rows</span>
                    <span className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{result.total}</span>
                  </div>
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold block">Succeeded</span>
                    <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">{result.successCount}</span>
                  </div>
                  <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                    <span className="text-[10px] text-indigo-700 dark:text-indigo-400 font-bold block">Updated/Upserted</span>
                    <span className="text-base font-bold text-indigo-700 dark:text-indigo-400">{result.updatedCount}</span>
                  </div>
                  <div className="p-2.5 bg-red-500/10 border border-red-500/20 rounded-xl">
                    <span className="text-[10px] text-red-700 dark:text-red-400 font-bold block">Failed Rows</span>
                    <span className="text-base font-bold text-red-700 dark:text-red-400">{result.failedCount}</span>
                  </div>
                </div>

                {result.failedCount > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400 block">Validation Failures:</span>
                    <div className="max-h-48 overflow-y-auto space-y-1.5 pr-2">
                      {result.errors.map((err, idx) => (
                        <div key={idx} className="text-[10px] p-2 rounded-xl border" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                          <span className="font-bold text-indigo-600 dark:text-indigo-400">Row {err.row}:</span>{' '}
                          {err.employeeCode && <span style={{ color: 'var(--text-muted)' }}>[{err.employeeCode}]</span>}{' '}
                          <span className="text-red-600 dark:text-red-400 font-semibold">{err.error}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Mapped Clients & Configs */}
        <motion.div variants={iv} className="glass-card p-6 flex flex-col gap-4 border" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-2 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
            <Building2 className="text-indigo-600 dark:text-indigo-400" size={18} />
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Active Excel Mappings</h2>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[380px] pr-1">
            {clients.length === 0 ? (
              <div className="text-center py-10 italic text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                No clients are currently configured for Excel attendance imports. Add a client mapping under Client Master.
              </div>
            ) : (
              clients.map(c => (
                <div key={c.id} className="p-3.5 rounded-xl border space-y-1.5" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)' }}>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{c.clientName}</span>
                    <span className="text-[9px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-full font-bold uppercase">{c.clientCode}</span>
                  </div>
                  <div className="text-[10px] space-y-0.5">
                    <div style={{ color: 'var(--text-secondary)' }}>Mapping Status: <span className="text-emerald-600 dark:text-emerald-400 font-bold">Active</span></div>
                    <div style={{ color: 'var(--text-secondary)' }}>Mapped Fields: <span className="font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>{Object.keys(c.excelMapping || {}).length} columns</span></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>

      {/* Upload Log History */}
      <motion.div variants={iv} className="glass-card overflow-hidden border" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="p-4 border-b flex justify-between items-center" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)' }}>
          <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Upload & Verification History Log</h2>
        </div>

        {loadingHistory ? (
          <div className="py-16 text-center text-xs flex justify-center items-center gap-2" style={{ color: 'var(--text-muted)' }}>
            <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600" />
            Loading upload log history...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table w-full text-xs text-left">
              <thead className="uppercase font-semibold" style={{ background: 'var(--bg-primary)', color: 'var(--text-muted)' }}>
                <tr>
                  <th className="p-3">Client</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Month & Year</th>
                  <th className="p-3">File Name</th>
                  <th className="p-3">Uploaded By</th>
                  <th className="p-3">Upload Time</th>
                  <th className="p-3">Total Rows</th>
                  <th className="p-3">Success</th>
                  <th className="p-3">Failed</th>
                  <th className="p-3">Validation Status</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center italic text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                      No upload logs found.
                    </td>
                  </tr>
                ) : (
                  history.map((row) => (
                    <tr key={row.id} className="hover:bg-black/5 transition-colors">
                      <td className="p-3 font-bold" style={{ color: 'var(--text-primary)' }}>
                        {row.attendanceType === 'INTERNAL' ? 'Internal HRMS' : (row.client?.clientName || 'Unknown Client')}
                      </td>
                      <td className="p-3">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${row.attendanceType === 'INTERNAL' ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20' : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'}`}>
                          {row.attendanceType || 'EXTERNAL'}
                        </span>
                      </td>
                      <td className="p-3" style={{ color: 'var(--text-secondary)' }}>
                        {getMonthName(row.month)} {row.year}
                      </td>
                      <td className="p-3 font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {row.fileName}
                      </td>
                      <td className="p-3" style={{ color: 'var(--text-secondary)' }}>
                        {row.uploadedBy?.email || 'System'}
                      </td>
                      <td className="p-3" style={{ color: 'var(--text-secondary)' }}>
                        {new Date(row.uploadDate).toLocaleString('en-IN')}
                      </td>
                      <td className="p-3 font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {row.totalRecords}
                      </td>
                      <td className="p-3 font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        {row.successRecords}
                      </td>
                      <td className={`p-3 font-mono font-bold ${row.failedRecords > 0 ? 'text-red-600 dark:text-red-400' : ''}`} style={{ color: row.failedRecords > 0 ? undefined : 'var(--text-muted)' }}>
                        {row.failedRecords}
                      </td>
                      <td className="p-3">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                          row.validationStatus ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                        }`}>
                          {row.validationStatus ? 'True' : 'False'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
