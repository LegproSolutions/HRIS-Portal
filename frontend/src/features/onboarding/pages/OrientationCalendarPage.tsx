import { motion } from 'framer-motion';
import { Calendar, Clock, Users, MapPin } from 'lucide-react';

const events = [
  { id: 1, date: '01 Jul', day: 'Tue', title: 'Company Orientation', time: '9:00 AM - 11:00 AM', location: 'Main Conference Room', type: 'orientation', attendees: 8 },
  { id: 2, date: '01 Jul', day: 'Tue', title: 'IT Setup & Laptop Configuration', time: '11:30 AM - 1:00 PM', location: 'IT Department', type: 'it', attendees: 3 },
  { id: 3, date: '02 Jul', day: 'Wed', title: 'Meet Your Team', time: '10:00 AM - 11:00 AM', location: 'Engineering Floor', type: 'team', attendees: 12 },
  { id: 4, date: '02 Jul', day: 'Wed', title: 'HR Induction', time: '2:00 PM - 4:00 PM', location: 'HR Conference Room', type: 'hr', attendees: 5 },
  { id: 5, date: '03 Jul', day: 'Thu', title: 'Product Deep Dive', time: '10:00 AM - 12:00 PM', location: 'Product Lab', type: 'product', attendees: 6 },
  { id: 6, date: '04 Jul', day: 'Fri', title: 'Manager 1:1', time: '3:00 PM - 4:00 PM', location: 'Manager\'s Office', type: 'meeting', attendees: 2 },
  { id: 7, date: '07 Jul', day: 'Mon', title: 'Security & Compliance Training', time: '10:00 AM - 12:00 PM', location: 'Online / Zoom', type: 'training', attendees: 15 },
];

const typeColors: Record<string, { bg: string; text: string }> = {
  orientation: { bg: 'rgba(79,70,229,0.12)', text: '#4F46E5' },
  it: { bg: 'rgba(6,182,212,0.12)', text: '#06B6D4' },
  team: { bg: 'rgba(16,185,129,0.12)', text: '#10B981' },
  hr: { bg: 'rgba(139,92,246,0.12)', text: '#8B5CF6' },
  product: { bg: 'rgba(245,158,11,0.12)', text: '#F59E0B' },
  meeting: { bg: 'rgba(59,130,246,0.12)', text: '#3B82F6' },
  training: { bg: 'rgba(168,85,247,0.12)', text: '#A855F7' },
};

const groupedByDate = events.reduce<Record<string, typeof events>>((acc, e) => {
  if (!acc[e.date]) acc[e.date] = [];
  acc[e.date].push(e);
  return acc;
}, {});

export default function OrientationCalendarPage() {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orientation Calendar</h1>
        <p className="page-subtitle">Your first week schedule — July 2025</p>
      </div>

      <div className="space-y-6">
        {Object.entries(groupedByDate).map(([date, dayEvents]) => (
          <div key={date}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-2xl flex flex-col items-center justify-center text-white text-xs font-bold"
                   style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)' }}>
                <span className="text-lg leading-none">{date.split(' ')[0]}</span>
                <span className="text-[9px] opacity-80">{date.split(' ')[1]}</span>
              </div>
              <div>
                <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                  {dayEvents[0].day}, {date}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{dayEvents.length} event{dayEvents.length > 1 ? 's' : ''}</p>
              </div>
            </div>

            <div className="space-y-3 ml-5 pl-10" style={{ borderLeft: '2px solid rgba(99,102,241,0.2)' }}>
              {dayEvents.map((event, i) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="glass-card p-4 flex items-start gap-4"
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                       style={{ background: typeColors[event.type]?.bg ?? 'rgba(99,102,241,0.1)' }}>
                    <Calendar size={16} style={{ color: typeColors[event.type]?.text ?? '#4F46E5' }} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{event.title}</p>
                    <div className="flex flex-wrap gap-4 mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <span className="flex items-center gap-1.5"><Clock size={11} />{event.time}</span>
                      <span className="flex items-center gap-1.5"><MapPin size={11} />{event.location}</span>
                      <span className="flex items-center gap-1.5"><Users size={11} />{event.attendees} attendees</span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold capitalize"
                        style={{ background: typeColors[event.type]?.bg, color: typeColors[event.type]?.text }}>
                    {event.type}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
