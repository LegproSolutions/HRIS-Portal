import { motion } from 'framer-motion';
import { Briefcase, MapPin, Users, Calendar, Plus, ArrowRight } from 'lucide-react';
import { mockInternalJobs } from '@/services/mockData';

const deptColors: Record<string, string> = {
  Product: '#4F46E5', Engineering: '#06B6D4', Design: '#8B5CF6', Marketing: '#F59E0B', HR: '#10B981',
};

export default function InternalJobsPage() {
  return (
    <div>
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Internal Job Board</h1>
          <p className="page-subtitle">Explore internal opportunities at LEGPRO</p>
        </div>
        <button className="btn-primary"><Plus size={14} /> Post Job</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {mockInternalJobs.map((job, i) => (
          <motion.div key={job.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                      className="glass-card p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold"
                   style={{ background: `${deptColors[job.department] ?? '#4F46E5'}20`, border: `1px solid ${deptColors[job.department] ?? '#4F46E5'}40` }}>
                <Briefcase size={18} style={{ color: deptColors[job.department] ?? '#4F46E5' }} />
              </div>
              <span className={`badge-${job.status === 'open' ? 'success' : 'neutral'}`}>{job.status}</span>
            </div>

            <div>
              <h3 className="text-sm font-bold mb-1" style={{ color: 'var(--text-primary)' }}>{job.title}</h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{job.department}</p>
            </div>

            <div className="flex flex-wrap gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <span className="flex items-center gap-1"><MapPin size={11} />{job.location}</span>
              <span className="flex items-center gap-1"><Users size={11} />{job.applicants} applicants</span>
              <span className="flex items-center gap-1"><Calendar size={11} />Closes: {job.closingDate}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg text-[10px] font-medium capitalize"
                    style={{ background: 'rgba(79,70,229,0.08)', color: '#4F46E5', border: '1px solid rgba(79,70,229,0.2)' }}>
                {job.type}
              </span>
              <button className="ml-auto flex items-center gap-1.5 text-xs font-medium hover:gap-2 transition-all"
                      style={{ color: '#4F46E5' }}>
                Apply <ArrowRight size={12} />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
