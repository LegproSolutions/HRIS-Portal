import { motion } from 'framer-motion';
import { Star, Clock, CheckCircle2, FileText } from 'lucide-react';
import { mockReviews } from '@/services/mockData';
import { getInitials, getAvatarBg } from '@/lib/utils';

const iv = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={12} style={{ color: star <= rating ? '#F59E0B' : '#94a3b8', fill: star <= rating ? '#F59E0B' : 'none' }} />
      ))}
      <span className="ml-1 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{rating.toFixed(1)}</span>
    </div>
  );
}

export default function ReviewsPage() {
  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Performance Reviews</h1>
          <p className="page-subtitle">H1 2025 review cycle</p>
        </div>
        <button className="btn-primary"><FileText size={14} /> New Review</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {mockReviews.map((review, i) => (
          <motion.div key={review.id} variants={iv} initial="hidden" animate="visible"
                      transition={{ delay: i * 0.06 }} className="glass-card p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
                     style={{ background: getAvatarBg(review.employeeName) }}>
                  {getInitials(review.employeeName)}
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{review.employeeName}</p>
                  <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>Reviewed by: {review.reviewerName}</p>
                </div>
              </div>
              <div className="text-right">
                <StarRating rating={review.overallRating} />
                <span className={`badge-${review.status === 'acknowledged' ? 'success' : review.status === 'submitted' ? 'info' : 'neutral'} text-[9px] mt-1`}>
                  {review.status}
                </span>
              </div>
            </div>

            <div className="space-y-2 mb-4">
              {review.categories.map((cat) => (
                <div key={cat.name} className="flex items-center gap-3">
                  <span className="text-[11px] w-28 shrink-0" style={{ color: 'var(--text-secondary)' }}>{cat.name}</span>
                  <div className="flex-1 h-1.5 rounded-full" style={{ background: 'rgba(99,102,241,0.1)' }}>
                    <div className="h-full rounded-full" style={{ width: `${(cat.rating / 5) * 100}%`, background: 'linear-gradient(90deg, #4F46E5, #8B5CF6)' }} />
                  </div>
                  <span className="text-[11px] font-semibold w-6 text-right" style={{ color: '#4F46E5' }}>{cat.rating}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <div>
                <p className="font-medium mb-1" style={{ color: '#10B981' }}>Strengths</p>
                {review.strengths.map((s) => <p key={s}>• {s}</p>)}
              </div>
              <div>
                <p className="font-medium mb-1" style={{ color: '#F59E0B' }}>Improvements</p>
                {review.improvements.map((s) => <p key={s}>• {s}</p>)}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
