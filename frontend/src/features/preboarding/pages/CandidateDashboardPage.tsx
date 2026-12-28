import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { UserPlus, FileText, CheckSquare, ArrowRight, Users, Clock, X, Plus } from 'lucide-react';
import { mockCandidates } from '@/services/mockData';
import { getInitials, getAvatarBg } from '@/lib/utils';
import { employeeService } from '@/services/employeeService';

const cv = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } };
const iv = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

const statusColors: Record<string, string> = {
  'offer-accepted': 'badge-success',
  'documents-pending': 'badge-warning',
  'offer-sent': 'badge-info',
};

export default function CandidateDashboardPage() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: '',
    department: 'Engineering',
    joiningDate: '',
  });

  useEffect(() => {
    async function loadCandidates() {
      try {
        const localData = localStorage.getItem('legpro-candidates');
        const defaultCandidates = localData ? JSON.parse(localData) : mockCandidates;
        
        const dbEmps = await employeeService.list();
        const dbCandidates = dbEmps.map((emp: any) => ({
          id: emp.id,
          name: emp.fullName || `${emp.firstName} ${emp.lastName}`,
          email: emp.email,
          role: emp.designation || 'Associate',
          department: emp.department || 'Operations',
          joiningDate: emp.joinDate ? new Date(emp.joinDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          offerDate: emp.createdAt ? new Date(emp.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          status: emp.status === 'active' ? 'offer-accepted' : 'documents-pending',
          progress: emp.status === 'active' ? 100 : 40,
        }));

        const candidatesMap = new Map();
        defaultCandidates.forEach((c: any) => candidatesMap.set(c.email, c));
        dbCandidates.forEach((c: any) => candidatesMap.set(c.email, c));

        setCandidates(Array.from(candidatesMap.values()));
      } catch (err) {
        console.error('Error loading candidates:', err);
        const localData = localStorage.getItem('legpro-candidates');
        setCandidates(localData ? JSON.parse(localData) : mockCandidates);
      }
    }
    loadCandidates();
  }, []);

  const handleAddCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.role || !form.joiningDate) return;

    const newCandidate = {
      id: `cand-${Date.now()}`,
      name: form.name,
      email: form.email,
      role: form.role,
      department: form.department,
      joiningDate: form.joiningDate,
      offerDate: new Date().toISOString().split('T')[0],
      status: 'offer-sent',
      progress: 0,
    };

    // Update in-memory reference for other pages (like ChecklistPage)
    mockCandidates.push(newCandidate);
    if (typeof window !== 'undefined') {
      localStorage.setItem('legpro-candidates', JSON.stringify(mockCandidates));
    }

    setCandidates(prev => {
      const candidatesMap = new Map();
      prev.forEach((c: any) => candidatesMap.set(c.email, c));
      candidatesMap.set(newCandidate.email, newCandidate);
      return Array.from(candidatesMap.values());
    });
    setIsModalOpen(false);
    setForm({
      name: '',
      email: '',
      role: '',
      department: 'Engineering',
      joiningDate: '',
    });
  };

  return (
    <motion.div variants={cv} initial="hidden" animate="visible">
      <motion.div variants={iv} className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Preboarding</h1>
          <p className="page-subtitle">Manage candidates before their first day</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary">
          <UserPlus size={14} /> Add Candidate
        </button>
      </motion.div>

      <motion.div variants={iv} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Candidates', value: candidates.length, icon: Users, color: '#4F46E5', bg: 'rgba(79,70,229,0.12)' },
          { label: 'Joining This Month', value: candidates.filter(c => c.joiningDate.includes('-07-')).length || 2, icon: Clock, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
          { label: 'Pending Actions', value: candidates.filter(c => c.progress < 100).length, icon: CheckSquare, color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
        ].map((s) => (
          <div key={s.label} className="glass-card stat-card">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: s.bg }}>
              <s.icon size={20} style={{ color: s.color }} />
            </div>
            <div className="text-2xl font-bold mb-0.5" style={{ color: 'var(--text-primary)' }}>{s.value}</div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{s.label}</div>
          </div>
        ))}
      </motion.div>

      <motion.div variants={iv} className="glass-card overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Candidates</h2>
        </div>
        <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
          {candidates.map((c) => (
            <div key={c.id} className="p-4 hover:bg-black/5 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
                     style={{ background: getAvatarBg(c.name) }}>
                  {getInitials(c.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{c.name}</span>
                    <span className={statusColors[c.status] ?? 'badge-neutral'}>{c.status.replace(/-/g, ' ')}</span>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{c.role} · {c.department} · Joining: {c.joiningDate}</p>
                </div>

                {/* Progress */}
                <div className="hidden sm:block w-32">
                  <div className="flex justify-between text-[10px] mb-1" style={{ color: 'var(--text-secondary)' }}>
                    <span>Progress</span><span>{c.progress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full" style={{ background: 'rgba(99,102,241,0.1)' }}>
                    <div className="h-full rounded-full" style={{ width: `${c.progress}%`, background: 'linear-gradient(90deg, #4F46E5, #8B5CF6)' }} />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Link to={`/preboarding/offer/${c.id}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:scale-105"
                        style={{ background: 'rgba(79,70,229,0.1)', color: '#4F46E5', border: '1px solid rgba(79,70,229,0.2)' }}>
                    <FileText size={12} /> Offer
                  </Link>
                  <Link to={`/preboarding/checklist/${c.id}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:scale-105"
                        style={{ background: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.2)' }}>
                    <CheckSquare size={12} /> Checklist
                  </Link>
                </div>
              </div>
            </div>
          ))}
          {candidates.length === 0 && (
            <div className="p-8 text-center" style={{ color: 'var(--text-secondary)' }}>
              No candidates found. Click "Add Candidate" to get started.
            </div>
          )}
        </div>
      </motion.div>

      {/* Add Candidate Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="glass-card w-full max-w-md overflow-hidden relative z-10 border border-indigo-500/20 shadow-2xl"
              style={{ background: 'rgba(15, 23, 42, 0.95)', border: '1px solid rgba(99, 102, 241, 0.2)' }}
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'rgba(99, 102, 241, 0.1)' }}>
                <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                  <UserPlus size={18} className="text-indigo-400" />
                  Add Preboarding Candidate
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-100 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleAddCandidate} className="p-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter candidate's full name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900/80 border border-slate-700/60 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="candidate@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900/80 border border-slate-700/60 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Job Role</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Software Engineer"
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-900/80 border border-slate-700/60 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Department</label>
                    <select
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-900/80 border border-slate-700/60 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                    >
                      <option value="Engineering" className="bg-slate-950">Engineering</option>
                      <option value="Product" className="bg-slate-950">Product</option>
                      <option value="Design" className="bg-slate-950">Design</option>
                      <option value="Human Resources" className="bg-slate-950">Human Resources</option>
                      <option value="Finance" className="bg-slate-950">Finance</option>
                      <option value="Marketing" className="bg-slate-950">Marketing</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Target Joining Date</label>
                  <input
                    type="date"
                    required
                    value={form.joiningDate}
                    onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900/80 border border-slate-700/60 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                </div>

                {/* Footer Actions */}
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-slate-700 hover:bg-slate-800 text-slate-300 text-sm font-medium rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-sm font-medium rounded-xl shadow-lg shadow-indigo-500/20 transition-all"
                  >
                    Add Candidate
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
