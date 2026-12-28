import { motion } from 'framer-motion';
import { generateAttendance } from '@/services/mockData';

const attendance = generateAttendance(30);

export default function TimesheetsPage() {
  const weeks: Record<string, typeof attendance> = {};
  attendance.forEach((a) => {
    const date = new Date(a.date);
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - date.getDay() + 1);
    const key = weekStart.toISOString().split('T')[0];
    if (!weeks[key]) weeks[key] = [];
    weeks[key].push(a);
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Timesheets</h1>
        <p className="page-subtitle">Your weekly work hour records</p>
      </div>

      <div className="space-y-4">
        {Object.entries(weeks).slice(0, 4).map(([weekStart, records]) => {
          const totalHours = records.reduce((sum, r) => sum + (r.workingHours ?? 0), 0);
          return (
            <div key={weekStart} className="glass-card overflow-hidden">
              <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
                <div>
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Week of {new Date(weekStart).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                  <span className="ml-3 text-xs" style={{ color: 'var(--text-secondary)' }}>{records.length} days</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold" style={{ color: totalHours >= 40 ? '#10B981' : '#F59E0B' }}>
                    {totalHours.toFixed(1)}h / 40h
                  </span>
                  <span className={`badge-${totalHours >= 40 ? 'success' : 'warning'}`}>
                    {totalHours >= 40 ? 'Complete' : 'Partial'}
                  </span>
                </div>
              </div>
              <table className="data-table">
                <thead>
                  <tr><th>Date</th><th>Check In</th><th>Check Out</th><th>Hours</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id}>
                      <td className="text-xs">{r.date}</td>
                      <td className="text-xs">{r.checkIn ?? '—'}</td>
                      <td className="text-xs">{r.checkOut ?? '—'}</td>
                      <td className="text-xs font-medium">{r.workingHours ? `${r.workingHours.toFixed(1)}h` : '—'}</td>
                      <td>
                        <span className={`badge-${r.status === 'present' ? 'success' : r.status === 'late' ? 'warning' : r.status === 'absent' ? 'danger' : 'neutral'}`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
    </div>
  );
}
