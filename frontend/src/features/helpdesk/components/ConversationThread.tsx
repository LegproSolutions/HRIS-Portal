import { motion } from 'framer-motion';
import { Lock, FileText, Download } from 'lucide-react';
import { TicketComment, TicketAttachment } from '@/services/helpdeskService';
import { getInitials, getAvatarBg, formatRelativeTime } from '@/lib/utils';

export function ConversationThread({ comments, attachments = [], isHR }: { comments: TicketComment[]; attachments?: TicketAttachment[]; isHR: boolean }) {
  if (!comments || comments.length === 0) return null;

  return (
    <div className="space-y-5">
      {comments.map((comment) => {
        const authorName = comment.author?.employee?.displayName || comment.author?.email?.split('@')[0] || 'User';
        const isInternal = comment.isInternal;

        if (isInternal && !isHR) return null;

        // Find attachments uploaded around the same time (within 30 seconds)
        const commentTime = new Date(comment.createdAt).getTime();
        
        const commentAttachments = attachments.filter(a => {
          const aTime = new Date(a.createdAt).getTime();
          return Math.abs(aTime - commentTime) < 30000;
        });

        return (
          <motion.div key={comment.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className={`flex gap-3 ${isInternal ? 'opacity-90' : ''}`}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 mt-0.5"
              style={{ background: getAvatarBg(authorName) }}>
              {getInitials(authorName)}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{authorName}</span>
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{formatRelativeTime(comment.createdAt)}</span>
                {isInternal && (
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold px-1.5 py-0.5 rounded"
                    style={{ background: 'rgba(245,158,11,0.15)', color: '#D97706' }}>
                    <Lock size={8} /> Internal Note
                  </span>
                )}
              </div>
              <div className={`p-3 rounded-xl text-xs leading-relaxed whitespace-pre-wrap`}
                style={isInternal
                  ? { background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', color: 'var(--text-primary)' }
                  : { background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)', color: 'var(--text-primary)' }}>
                {comment.content}
                
                {commentAttachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {commentAttachments.map((att) => (
                      <a key={att.id} href={att.fileUrl} target="_blank" rel="noreferrer"
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs hover:shadow transition-all"
                        style={{ background: 'rgba(255,255,255,0.7)', color: '#4F46E5', border: '1px solid rgba(99,102,241,0.15)' }}>
                        <FileText size={11} />
                        <span>{att.fileName}</span>
                        {att.fileSize && <span className="opacity-60">({(att.fileSize / 1024).toFixed(0)}KB)</span>}
                        <Download size={10} />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
