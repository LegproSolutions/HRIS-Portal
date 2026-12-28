import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Circle, Clock } from 'lucide-react';
import { mockExits } from '@/services/mockData';
import { useUIStore } from '@/stores/uiStore';

const defaultChecklist = [
  { id: 'c1', category: 'IT', title: 'Return laptop and accessories', assignedTo: 'IT Department', completed: false },
  { id: 'c2', category: 'IT', title: 'Revoke system access and credentials', assignedTo: 'IT Department', completed: false },
  { id: 'c3', category: 'Finance', title: 'Submit final expense claims', assignedTo: 'Finance Team', completed: false },
  { id: 'c4', category: 'Finance', title: 'Clear any outstanding advances', assignedTo: 'Finance Team', completed: false },
  { id: 'c5', category: 'HR', title: 'Complete exit interview', assignedTo: 'HR', completed: false },
  { id: 'c6', category: 'HR', title: 'Handover document review', assignedTo: 'HR', completed: false },
  { id: 'c7', category: 'Manager', title: 'Complete knowledge transfer', assignedTo: 'Reporting Manager', completed: false },
  { id: 'c8', category: 'Manager', title: 'Project handover completion', assignedTo: 'Reporting Manager', completed: false },
  { id: 'c9', category: 'Admin', title: 'Return access card / ID badge', assignedTo: 'Admin Team', completed: false },
  { id: 'c10', category: 'Admin', title: 'Vacate office workstation', assignedTo: 'Admin Team', completed: false },
];

export default function ClearanceWorkflowPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToast } = useUIStore();
  const exit = mockExits.find((e) => e.id === id) ?? mockExits[0];
  const [items, setItems] = useState(() =>
    defaultChecklist.map((item, i) => ({ ...item, completed: i < exit.clearanceProgress / 12 }))
  );

  const toggle = (itemId: string) => {
    setItems((prev) => prev.map((it) => it.id === itemId ? { ...it, completed: !it.completed } : it));
  };

  const completedCount = items.filter((i) => i.completed).length;
  const progress = Math.round((completedCount / items.length) * 100);
  const categories = Array.from(new Set(items.map((i) => i.category)));

  const handleFinalize = () => {
    addToast({ title: 'Clearance Completed!', description: `${exit.employeeName}'s clearance has been finalized.`, variant: 'success' });
    navigate('/exit');
  };

  return (
    <div>
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
        <ArrowLeft size={14} /> Back to Exit Management
      </button>

      <div className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Clearance Workflow</h1>
          <p className="page-subtitle">{exit.employeeName} · LWD: {exit.lastWorkingDay}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-32 h-2 rounded-full" style={{ background: 'rgba(99,102,241,0.1)' }}>
            <motion.div animate={{ width: `${progress}%` }} className="h-full rounded-full"
                        style={{ background: progress === 100 ? '#10B981' : 'linear-gradient(90deg, #4F46E5, #8B5CF6)' }} />
          </div>
          <span className="text-sm font-bold" style={{ color: progress === 100 ? '#10B981' : '#4F46E5' }}>{progress}%</span>
          {progress === 100 && (
            <button onClick={handleFinalize} className="btn-primary">
              <CheckCircle2 size={14} /> Finalize
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {categories.map((cat) => (
          <div key={cat} className="glass-card overflow-hidden">
            <div className="px-4 py-3 border-b flex items-center gap-2"
                 style={{ borderColor: 'var(--border-color)', background: 'rgba(99,102,241,0.03)' }}>
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#4F46E5' }}>{cat}</span>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {items.filter((i) => i.category === cat).map((item) => (
                <motion.div key={item.id} layout
                            className="flex items-center gap-4 px-4 py-3.5 hover:bg-black/5 cursor-pointer transition-colors"
                            onClick={() => toggle(item.id)}>
                  <motion.div animate={{ scale: item.completed ? [1, 1.2, 1] : 1 }}>
                    {item.completed
                      ? <CheckCircle2 size={18} style={{ color: '#10B981' }} />
                      : <Circle size={18} style={{ color: 'var(--text-secondary)' }} />
                    }
                  </motion.div>
                  <div className="flex-1">
                    <p className="text-sm" style={{ color: 'var(--text-primary)', textDecoration: item.completed ? 'line-through' : 'none', opacity: item.completed ? 0.6 : 1 }}>
                      {item.title}
                    </p>
                    <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>Assigned to: {item.assignedTo}</p>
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
