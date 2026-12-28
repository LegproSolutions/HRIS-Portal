import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { mockReviews } from '@/services/mockData';
import { getInitials, getAvatarBg } from '@/lib/utils';

const ratingDist = [
  { range: '4.5-5.0', count: 3, color: '#10B981' },
  { range: '4.0-4.4', count: 4, color: '#4F46E5' },
  { range: '3.5-3.9', count: 2, color: '#F59E0B' },
  { range: '3.0-3.4', count: 1, color: '#EF4444' },
];

export default function RatingsPage() {
  const sortedByRating = [...mockReviews].sort((a, b) => b.overallRating - a.overallRating);
  const avgRating = (mockReviews.reduce((s, r) => s + r.overallRating, 0) / mockReviews.length).toFixed(1);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Performance Ratings</h1>
        <p className="page-subtitle">H1 2025 · {mockReviews.length} reviews completed</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="glass-card p-6 flex flex-col items-center justify-center">
          <div className="text-5xl font-bold mb-2 gradient-text">{avgRating}</div>
          <div className="flex gap-0.5 mb-2">
            {[1,2,3,4,5].map((s) => (
              <Star key={s} size={18} style={{ color: '#F59E0B', fill: s <= parseFloat(avgRating) ? '#F59E0B' : 'none' }} />
            ))}
          </div>
          <p className="text-sm text-center" style={{ color: 'var(--text-secondary)' }}>Average team rating</p>
        </div>

        <div className="glass-card p-6 col-span-2">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Rating Distribution</h2>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={ratingDist} barSize={32} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Employees" fill="#4F46E5" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Individual Ratings Leaderboard</h2>
        </div>
        <table className="data-table">
          <thead><tr><th>#</th><th>Employee</th><th>Overall</th><th>Technical</th><th>Communication</th><th>Delivery</th><th>Status</th></tr></thead>
          <tbody>
            {sortedByRating.map((r, i) => (
              <tr key={r.id}>
                <td className="text-sm font-bold" style={{ color: i < 3 ? '#F59E0B' : 'var(--text-secondary)' }}>#{i + 1}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
                         style={{ background: getAvatarBg(r.employeeName) }}>
                      {getInitials(r.employeeName)}
                    </div>
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{r.employeeName}</span>
                  </div>
                </td>
                <td>
                  <div className="flex items-center gap-1">
                    <Star size={11} style={{ color: '#F59E0B', fill: '#F59E0B' }} />
                    <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{r.overallRating}</span>
                  </div>
                </td>
                <td className="text-xs" style={{ color: 'var(--text-secondary)' }}>{r.categories[0]?.rating}/5</td>
                <td className="text-xs" style={{ color: 'var(--text-secondary)' }}>{r.categories[1]?.rating}/5</td>
                <td className="text-xs" style={{ color: 'var(--text-secondary)' }}>{r.categories[4]?.rating}/5</td>
                <td><span className={`badge-${r.status === 'acknowledged' ? 'success' : r.status === 'submitted' ? 'info' : 'neutral'}`}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
