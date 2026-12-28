import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Circle, ChevronRight } from 'lucide-react';
import { mockCandidates, mockOnboardingChecklist } from '@/services/mockData';

export default function ChecklistPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const candidate = mockCandidates.find((c) => c.id === id) ?? mockCandidates[0];
  const [items, setItems] = useState(mockOnboardingChecklist);

  const toggle = (itemId: string) => {
    setItems((prev) => prev.map((it) => it.id === itemId ? { ...it, completed: !it.completed } : it));
  };

  const completed = items.filter((i) => i.completed).length;
  const progress = Math.round((completed / items.length) * 100);

  const categories = Array.from(new Set(items.map((i) => i.category)));

  return (
    <div>
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
        <ArrowLeft size={14} /> Back
      </button>

      <div className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Preboarding Checklist</h1>
          <p className="page-subtitle">{candidate.name} · {completed}/{items.length} tasks completed</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-32 h-2 rounded-full" style={{ background: 'rgba(99,102,241,0.1)' }}>
            <motion.div
              animate={{ width: `${progress}%` }}
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #4F46E5, #8B5CF6)' }}
            />
          </div>
          <span className="text-sm font-bold" style={{ color: '#4F46E5' }}>{progress}%</span>
        </div>
      </div>

      <div className="space-y-4">
        {categories.map((cat) => (
          <div key={cat} className="glass-card overflow-hidden">
            <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--border-color)', background: 'rgba(99,102,241,0.03)' }}>
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#4F46E5' }}>{cat}</span>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {items.filter((i) => i.category === cat).map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  className="flex items-center gap-4 px-4 py-3.5 hover:bg-black/5 transition-colors cursor-pointer"
                  onClick={() => toggle(item.id)}
                >
                  <motion.div animate={{ scale: item.completed ? [1, 1.2, 1] : 1 }} transition={{ duration: 0.2 }}>
                    {item.completed
                      ? <CheckCircle2 size={18} style={{ color: '#10B981' }} />
                      : <Circle size={18} style={{ color: 'var(--text-secondary)' }} />
                    }
                  </motion.div>
                  <div className="flex-1">
                    <p className="text-sm font-medium" style={{ color: item.completed ? 'var(--text-secondary)' : 'var(--text-primary)', textDecoration: item.completed ? 'line-through' : 'none' }}>
                      {item.title}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Due: {item.dueDate}</p>
                  </div>
                  {item.completed && <span className="badge-success text-[10px]">Done</span>}
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
