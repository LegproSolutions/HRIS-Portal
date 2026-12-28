import { motion } from 'framer-motion';
import { TrendingUp, Plus } from 'lucide-react';
import { mockPromotions } from '@/services/mockData';
import { getInitials, getAvatarBg } from '@/lib/utils';

export default function PromotionsPage() {
  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Promotions</h1>
          <p className="page-subtitle">Internal career advancement requests</p>
        </div>
        <button className="btn-primary"><Plus size={14} /> Initiate Promotion</button>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex gap-3">
            {['All', 'Pending', 'Approved', 'Rejected'].map((t) => (
              <button key={t} className="px-3 py-1.5 rounded-lg text-xs font-medium" style={{ background: t === 'All' ? 'rgba(79,70,229,0.15)' : 'var(--border-color)', color: t === 'All' ? '#4F46E5' : 'var(--text-secondary)' }}>{t}</button>
            ))}
          </div>
        </div>
        <table className="data-table">
          <thead><tr><th>Employee</th><th>Department</th><th>Current Role</th><th>New Role</th><th>Hike</th><th>Effective</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {mockPromotions.map((p, i) => (
              <motion.tr key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
                         style={{ background: getAvatarBg(p.employeeName) }}>
                      {getInitials(p.employeeName)}
                    </div>
                    <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{p.employeeName}</span>
                  </div>
                </td>
                <td className="text-xs" style={{ color: 'var(--text-secondary)' }}>{p.department}</td>
                <td className="text-xs" style={{ color: 'var(--text-secondary)' }}>{p.currentDesignation}</td>
                <td className="text-xs font-medium" style={{ color: '#4F46E5' }}>{p.newDesignation}</td>
                <td>
                  <span className="flex items-center gap-1 text-xs font-bold text-emerald-500">
                    <TrendingUp size={10} /> +{p.salaryHike}%
                  </span>
                </td>
                <td className="text-xs" style={{ color: 'var(--text-secondary)' }}>{p.effectiveDate}</td>
                <td><span className={`badge-${p.status === 'approved' ? 'success' : p.status === 'rejected' ? 'danger' : 'warning'}`}>{p.status}</span></td>
                <td>
                  {p.status === 'pending' && (
                    <div className="flex gap-1">
                      <button className="px-2.5 py-1 rounded-lg text-[10px] font-semibold text-white" style={{ background: '#10B981' }}>Approve</button>
                      <button className="px-2.5 py-1 rounded-lg text-[10px] font-semibold" style={{ background: 'rgba(239,68,68,0.1)', color: '#EF4444' }}>Reject</button>
                    </div>
                  )}
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
