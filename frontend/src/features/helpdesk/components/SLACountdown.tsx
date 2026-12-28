import { useState, useEffect } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { Ticket as ITicket } from '@/services/helpdeskService';

export function SLACountdown({ ticket }: { ticket: ITicket }) {
  const [remaining, setRemaining] = useState<number | null>(null);
  const closed = ['CLOSED','RESOLVED','CANCELLED'].includes(ticket.status);

  useEffect(() => {
    if (closed || !ticket.slaResolutionAt) return;
    const calc = () => {
      const diff = new Date(ticket.slaResolutionAt!).getTime() - Date.now();
      setRemaining(Math.max(0, diff));
    };
    calc();
    const id = setInterval(calc, 60_000);
    return () => clearInterval(id);
  }, [ticket.slaResolutionAt, closed]);

  if (closed || !ticket.slaResolutionAt) return null;

  if (ticket.slaBreached || remaining === 0) {
    return (
      <div className="flex items-center gap-1.5 text-xs font-semibold text-red-500">
        <AlertTriangle size={12} />
        <span>SLA Breached</span>
      </div>
    );
  }

  if (remaining === null) return null;
  const hours = Math.floor(remaining / 3_600_000);
  const mins = Math.floor((remaining % 3_600_000) / 60_000);
  const isWarning = hours < 4;

  return (
    <div className={`flex items-center gap-1.5 text-xs font-semibold ${isWarning ? 'text-amber-500' : 'text-emerald-500'}`}>
      <Clock size={12} />
      <span>{hours}h {mins}m remaining</span>
    </div>
  );
}
