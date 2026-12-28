import { motion } from 'framer-motion';
import { ArrowRightLeft, Plus, MapPin } from 'lucide-react';
import { mockEmployees } from '@/services/mockData';
import { getInitials, getAvatarBg } from '@/lib/utils';

const transfers = mockEmployees.slice(10, 16).map((e, i) => ({
  id: `tr-${i + 1}`,
  employeeId: e.id,
  employeeName: e.fullName,
  fromDept: e.department,
  toDept: ['Product', 'Engineering', 'Design', 'Marketing', 'HR', 'Sales'][i],
  fromLocation: e.location,
  toLocation: ['Hyderabad', 'Bangalore', 'Mumbai', 'Pune', 'Delhi', 'Chennai'][i],
  effectiveDate: `2025-0${7 + i % 3}-01`,
  status: ['pending', 'approved', 'pending', 'approved', 'rejected', 'pending'][i],
  reason: 'Business need / Skill alignment',
}));

export default function TransfersPage() {
  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Transfers</h1>
          <p className="page-subtitle">Department and location transfers</p>
        </div>
        <button className="btn-primary"><Plus size={14} /> Initiate Transfer</button>
      </div>

      <div className="space-y-3">
        {transfers.map((t, i) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                      className="glass-card p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
                   style={{ background: getAvatarBg(t.employeeName) }}>
                {getInitials(t.employeeName)}
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{t.employeeName}</p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Effective: {t.effectiveDate}</p>
              </div>
            </div>

            <div className="flex-1 flex items-center gap-3 flex-wrap">
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>From</p>
                <p className="text-xs font-semibold px-2.5 py-1 rounded-lg" style={{ background: 'rgba(99,102,241,0.08)', color: '#4F46E5' }}>{t.fromDept}</p>
                <p className="text-[10px] mt-1 flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}><MapPin size={9} />{t.fromLocation}</p>
              </div>
              <ArrowRightLeft size={16} style={{ color: 'var(--text-secondary)' }} />
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>To</p>
                <p className="text-xs font-semibold px-2.5 py-1 rounded-lg" style={{ background: 'rgba(16,185,129,0.08)', color: '#10B981' }}>{t.toDept}</p>
                <p className="text-[10px] mt-1 flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}><MapPin size={9} />{t.toLocation}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className={`badge-${t.status === 'approved' ? 'success' : t.status === 'rejected' ? 'danger' : 'warning'}`}>{t.status}</span>
              {t.status === 'pending' && (
                <div className="flex gap-1">
                  <button className="px-2.5 py-1 rounded-lg text-[10px] font-semibold text-white" style={{ background: '#10B981' }}>Approve</button>
                  <button className="px-2.5 py-1 rounded-lg text-[10px] font-semibold" style={{ background: 'rgba(239,68,68,0.1)', color: '#EF4444' }}>Reject</button>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
