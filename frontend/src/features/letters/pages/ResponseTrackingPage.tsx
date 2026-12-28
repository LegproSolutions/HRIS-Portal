import { useState, useEffect, useMemo, useRef } from 'react';
import { Mail, CheckCircle2, XCircle, HeartHandshake, HelpCircle, Calendar, Filter, RefreshCw, Eye, AlertTriangle, Search, FileSpreadsheet } from 'lucide-react';
import { offerLetterApi } from '@/services/letterService';
import { useUIStore } from '@/stores/uiStore';
import { formatDate, formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';

interface OfferLetterStats {
  total: number;
  generated: number;
  sent: number;
  viewed: number;
  accepted: number;
  rejected: number;
  thankYou: number;
  expired: number;
  failed: number;
  draft: number;
  pending: number;
}

export default function ResponseTrackingPage() {
  const { addToast } = useUIStore();
  const { user } = useAuthStore();
  const isSupervisor = user?.role && ['manager', 'client_admin', 'plant_manager', 'supervisor'].includes(user.role.toLowerCase());

  const [letters, setLetters] = useState<any[]>([]);
  const [stats, setStats] = useState<OfferLetterStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [searchName, setSearchName] = useState('');
  const [searchEmail, setSearchEmail] = useState('');
  const [searchMobile, setSearchMobile] = useState('');
  const [searchClient, setSearchClient] = useState('');
  const [searchDept, setSearchDept] = useState('');
  const [searchDesg, setSearchDesg] = useState('');
  const [statusFilter, setStatusFilter] = useState(isSupervisor ? 'accepted' : 'all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [addingEmployeeId, setAddingEmployeeId] = useState<string | null>(null);

  useEffect(() => {
    if (isSupervisor) {
      setStatusFilter('accepted');
    }
  }, [isSupervisor]);

  const handleAddEmployee = async (id: string) => {
    try {
      setAddingEmployeeId(id);
      await offerLetterApi.addEmployee(id);
      addToast({
        title: '🎉 Employee Created',
        description: 'Candidate has been successfully added as employee and mapped to the client.',
        variant: 'success'
      });
      fetchData(true);
    } catch (err: any) {
      addToast({
        title: 'Error adding employee',
        description: err.response?.data?.message || err.message || 'Failed to create employee',
        variant: 'error'
      });
    } finally {
      setAddingEmployeeId(null);
    }
  };

  // Keep a reference to the previous state of letters to detect new responses
  const prevLettersRef = useRef<any[]>([]);

  // Format a Date to "27 July 2026, 10:45 AM" format
  const formatNotificationTime = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  // Fetch data function
  const fetchData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const [listRes, statsRes] = await Promise.all([
        offerLetterApi.list(),
        offerLetterApi.stats()
      ]);

      // Filter to only include trackable statuses (SENT, VIEWED, ACCEPTED, REJECTED, THANK_YOU_RESPONSE, EXPIRED)
      const trackableLetters = listRes.filter((l: any) => 
        ['SENT', 'VIEWED', 'ACCEPTED', 'REJECTED', 'THANK_YOU_RESPONSE', 'EXPIRED'].includes(l.status)
      );

      // Detect new responses for real-time notification alerts
      if (prevLettersRef.current.length > 0) {
        trackableLetters.forEach((cur: any) => {
          const prev = prevLettersRef.current.find(p => p.id === cur.id);
          if (prev && prev.status !== cur.status) {
            // Check if status transitioned to ACCEPTED or REJECTED
            if (cur.status === 'ACCEPTED') {
              addToast({
                title: `✅ Offer Accepted`,
                description: `Candidate: ${cur.candidateName}\nDesignation: ${cur.designation}\nClient: ${cur.clientName || 'Internal'}\nResponse Time: ${formatNotificationTime(cur.responseDate || cur.updatedAt)}`,
                variant: 'success'
              });
            } else if (cur.status === 'REJECTED') {
              addToast({
                title: `❌ Offer Rejected`,
                description: `Candidate: ${cur.candidateName}\nDesignation: ${cur.designation}\nReason: ${cur.remarks || 'No reason provided.'}`,
                variant: 'error'
              });
            }
          }
        });
      }

      setLetters(trackableLetters);
      prevLettersRef.current = trackableLetters;
      setStats(statsRes);
    } catch (err: any) {
      console.error('Error fetching tracking data:', err);
      if (!silent) addToast({ title: 'Failed to load tracking data: ' + err.message, variant: 'error' });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchData();

    // Real-Time automatic update (poll every 5 seconds)
    const interval = setInterval(() => {
      fetchData(true);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'Candidate Name', 'Email Address', 'Mobile Number', 'Client Name',
      'Department', 'Designation', 'Offer Status', 'Candidate Response',
      'Sent On', 'Viewed On', 'Responded On', 'Remarks'
    ];

    const rows = filteredLetters.map(l => [
      l.candidateName,
      l.candidateEmail,
      l.candidateMobile || '',
      l.clientName || 'Internal',
      l.department || '',
      l.designation,
      l.status,
      ['ACCEPTED', 'REJECTED', 'THANK_YOU_RESPONSE'].includes(l.status) ? l.status : 'Pending',
      l.sentAt ? formatDate(l.sentAt) : '',
      l.viewedAt ? formatDate(l.viewedAt) : '',
      l.responseDate ? formatDate(l.responseDate) : '',
      l.remarks || ''
    ]);

    const csvContent = [headers, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `offer_letter_responses_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ title: 'Exported responses successfully', variant: 'success' });
  };

  // Status mapping
  const getStatusLabel = (status: string) => {
    switch (status.toUpperCase()) {
      case 'ACCEPTED':
        return { label: 'Accepted', color: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20', icon: <CheckCircle2 size={12} /> };
      case 'REJECTED':
        return { label: 'Rejected', color: 'text-red-700 dark:text-red-400 bg-red-500/10 border-red-500/20', icon: <XCircle size={12} /> };
      case 'THANK_YOU_RESPONSE':
        return { label: 'Thank You Response', color: 'text-indigo-700 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20', icon: <HeartHandshake size={12} /> };
      case 'VIEWED':
        return { label: 'Viewed', color: 'text-cyan-700 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20', icon: <Eye size={12} /> };
      case 'SENT':
        return { label: 'Sent', color: 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/20', icon: <Mail size={12} /> };
      case 'EXPIRED':
        return { label: 'Expired', color: 'text-slate-700 dark:text-slate-400 bg-slate-500/10 border-slate-500/20', icon: <AlertTriangle size={12} /> };
      case 'EMPLOYEE_CREATED':
        return { label: 'Employee Created', color: 'text-indigo-700 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20', icon: <CheckCircle2 size={12} /> };
      default:
        return { label: status, color: 'text-slate-700 dark:text-slate-400 bg-slate-500/10 border-slate-500/20', icon: <HelpCircle size={12} /> };
    }
  };

  // Filtered letters
  const filteredLetters = useMemo(() => {
    return letters.filter(l => {
      // Search matches
      if (searchName && !l.candidateName.toLowerCase().includes(searchName.toLowerCase())) return false;
      if (searchEmail && !l.candidateEmail.toLowerCase().includes(searchEmail.toLowerCase())) return false;
      if (searchMobile && !(l.candidateMobile || '').includes(searchMobile)) return false;
      if (searchClient && !(l.clientName || '').toLowerCase().includes(searchClient.toLowerCase())) return false;
      if (searchDept && !(l.department || '').toLowerCase().includes(searchDept.toLowerCase())) return false;
      if (searchDesg && !l.designation.toLowerCase().includes(searchDesg.toLowerCase())) return false;

      // Status match
      if (statusFilter !== 'all') {
        if (statusFilter === 'pending' && !['SENT', 'VIEWED'].includes(l.status)) return false;
        if (statusFilter !== 'pending' && l.status !== statusFilter.toUpperCase()) return false;
      }

      // Date Range match (response date or send date if pending)
      let matchDate = true;
      const targetDateStr = l.responseDate || l.sentAt || l.createdAt;
      if (targetDateStr) {
        const targetDate = new Date(targetDateStr);
        if (startDate) {
          const start = new Date(startDate);
          start.setHours(0, 0, 0, 0);
          if (targetDate < start) matchDate = false;
        }
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          if (targetDate > end) matchDate = false;
        }
      }

      return matchDate;
    });
  }, [letters, searchName, searchEmail, searchMobile, searchClient, searchDept, searchDesg, statusFilter, startDate, endDate]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm shadow-sm"
              style={{ background: 'linear-gradient(135deg,#6366F1,#4F46E5)' }}>
              <RefreshCw size={16} />
            </span>
            {isSupervisor ? 'Accepted Candidates' : 'Offer Letter Response Tracking'}
          </h1>
          <p className="page-subtitle">
            {isSupervisor 
              ? 'Review candidates who accepted their offer letters to add them as employees and initiate onboarding' 
              : 'Track candidate decisions, responses, and engagement real-time'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors shadow-sm"
          >
            <FileSpreadsheet size={14} />
            Export to Excel
          </button>
          <button 
            onClick={() => fetchData()}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition-colors shadow-sm"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Force Sync
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {!isSupervisor && (
        <div className="grid grid-cols-2 lg:grid-cols-7 gap-4">
          {[
            { label: 'Total Offers', value: stats?.total ?? 0, icon: <Mail size={16} />, color: '#4F46E5', filterKey: 'all' },
            { label: 'Sent', value: stats?.sent ?? 0, icon: <Mail size={16} />, color: '#D97706', filterKey: 'sent' },
            { label: 'Viewed', value: stats?.viewed ?? 0, icon: <Eye size={16} />, color: '#0891B2', filterKey: 'viewed' },
            { label: 'Accepted', value: stats?.accepted ?? 0, icon: <CheckCircle2 size={16} />, color: '#047857', filterKey: 'accepted' },
            { label: 'Rejected', value: stats?.rejected ?? 0, icon: <XCircle size={16} />, color: '#DC2626', filterKey: 'rejected' },
            { label: 'Expired', value: stats?.expired ?? 0, icon: <AlertTriangle size={16} />, color: '#4B5563', filterKey: 'expired' },
            { label: 'Pending Response', value: stats?.pending ?? 0, icon: <HelpCircle size={16} />, color: '#DB2777', filterKey: 'pending' },
          ].map(s => (
            <div 
              key={s.label} 
              onClick={() => setStatusFilter(s.filterKey)}
              className={`glass-card p-4 flex flex-col justify-between min-h-[90px] cursor-pointer border transition-all shadow-sm ${
                statusFilter === s.filterKey ? 'ring-2 ring-indigo-500/50' : 'hover:border-indigo-500/30'
              }`}
              style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
            >
              <div className="flex justify-between items-center text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                <span className="text-[10px] leading-tight">{s.label}</span>
                <span style={{ color: s.color }}>{s.icon}</span>
              </div>
              <div className="text-2xl font-black mt-2" style={{ color: 'var(--text-primary)' }}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Advanced Filter Panel */}
      <div className="glass-card p-5 flex flex-col gap-4 border shadow-sm" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
          <Filter size={14} className="text-indigo-600 dark:text-indigo-400" /> SEARCH & FILTERS
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>Candidate Name</span>
            <input 
              type="text"
              placeholder="Search Name..."
              value={searchName}
              onChange={e => setSearchName(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl border font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>Email</span>
            <input 
              type="text"
              placeholder="Search Email..."
              value={searchEmail}
              onChange={e => setSearchEmail(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl border font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>Mobile Number</span>
            <input 
              type="text"
              placeholder="Search Mobile..."
              value={searchMobile}
              onChange={e => setSearchMobile(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl border font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          {!isSupervisor && (
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>Client Name</span>
              <input 
                type="text"
                placeholder="Search Client..."
                value={searchClient}
                onChange={e => setSearchClient(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-xl border font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
                style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              />
            </div>
          )}

          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>Department</span>
            <input 
              type="text"
              placeholder="Search Dept..."
              value={searchDept}
              onChange={e => setSearchDept(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl border font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>Designation</span>
            <input 
              type="text"
              placeholder="Search Desg..."
              value={searchDesg}
              onChange={e => setSearchDesg(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl border font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 items-center pt-3 border-t" style={{ borderColor: 'var(--border-color)' }}>
          {/* Date pickers */}
          <div className="flex items-center gap-2">
            <Calendar size={14} style={{ color: 'var(--text-muted)' }} />
            <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>Date Range:</span>
            <input 
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="px-2.5 py-1 text-xs rounded-xl border font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>to</span>
            <input 
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="px-2.5 py-1 text-xs rounded-xl border font-semibold outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>

          <button
            onClick={() => {
              setSearchName('');
              setSearchEmail('');
              setSearchMobile('');
              setSearchClient('');
              setSearchDept('');
              setSearchDesg('');
              setStatusFilter(isSupervisor ? 'accepted' : 'all');
              setStartDate('');
              setEndDate('');
            }}
            className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline font-bold uppercase ml-auto"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Response Tracking Table */}
      <div className="glass-card overflow-hidden border shadow-sm" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        {loading ? (
          <div className="p-10 text-center flex flex-col items-center gap-2">
            <RefreshCw size={24} className="animate-spin text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>Loading responses...</span>
          </div>
        ) : filteredLetters.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <Mail size={32} className="opacity-30 text-indigo-500" />
            <span>No candidate responses found matching the selected filters.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead style={{ background: 'var(--bg-primary)' }}>
                <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
                  {isSupervisor ? (
                    ['Candidate Name', 'Mobile Number', 'Email Address', 'Department', 'Designation', 'Joining Date', 'Offer Accepted Date', 'Annual CTC', 'Status', 'Action'].map(h => (
                      <th key={h} className="px-5 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>{h}</th>
                    ))
                  ) : (
                    ['Candidate Name', 'Email Address', 'Mobile Number', 'Client Name', 'Department', 'Designation', 'Joining Date', 'Offer Status', 'Response Date', 'Employee Status'].map(h => (
                      <th key={h} className="px-5 py-3 font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>{h}</th>
                    ))
                  )}
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {filteredLetters.map(l => {
                  const s = getStatusLabel(l.status);
                  
                  if (isSupervisor) {
                    return (
                      <tr key={l.id} className="hover:bg-black/5 transition-colors">
                        <td className="px-5 py-3 font-bold whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>{l.candidateName}</td>
                        <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{l.candidateMobile || '—'}</td>
                        <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{l.candidateEmail}</td>
                        <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{l.department || '—'}</td>
                        <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{l.designation}</td>
                        <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{l.joiningDate || '—'}</td>
                        <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                          {l.responseDate ? formatDate(l.responseDate) : '—'}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap font-mono font-bold text-amber-700 dark:text-amber-400">
                          {l.annualCTC ? formatCurrency(parseFloat(l.annualCTC)) : '—'}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold border text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20">
                            Accepted
                          </span>
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <button
                            onClick={() => handleAddEmployee(l.id)}
                            disabled={addingEmployeeId === l.id}
                            className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors disabled:opacity-50 shadow-sm"
                          >
                            {addingEmployeeId === l.id ? 'Adding...' : 'Add Employee'}
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={l.id} className="hover:bg-black/5 transition-colors">
                      <td className="px-5 py-3 font-bold whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>{l.candidateName}</td>
                      <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{l.candidateEmail}</td>
                      <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{l.candidateMobile || '—'}</td>
                      <td className="px-5 py-3 font-bold whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>{l.clientName || 'Internal'}</td>
                      <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{l.department || '—'}</td>
                      <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{l.designation}</td>
                      <td className="px-5 py-3 font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{l.joiningDate || '—'}</td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold border ${s.color}`}>
                          {s.icon} {s.label}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-mono text-[9px] font-medium whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                        {l.responseDate ? formatDate(l.responseDate) : '—'}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold border ${
                          l.employeeStatus === 'Onboarding Completed'
                            ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                            : l.employeeStatus === 'Onboarding Started'
                            ? 'text-cyan-700 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20'
                            : l.employeeStatus === 'Employee Created'
                            ? 'text-indigo-700 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
                            : 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/20'
                        }`}>
                          {l.employeeStatus || 'Waiting for Supervisor'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
