import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, HeartHandshake, XCircle, Info } from 'lucide-react';

export default function ResponseSuccessPage() {
  const [searchParams] = useSearchParams();
  const status = searchParams.get('status') || 'accepted';

  const getContent = () => {
    switch (status) {
      case 'accepted':
        return {
          title: 'Offer Accepted Successfully!',
          desc: 'Thank you for accepting our offer. We are excited to welcome you to our team! Our HR team will reach out to you shortly with next steps regarding pre-boarding and joining.',
          icon: <CheckCircle2 size={48} className="text-emerald-400" />,
          bgColor: 'rgba(16, 185, 129, 0.1)',
          borderColor: 'rgba(16, 185, 129, 0.2)',
        };
      case 'rejected':
        return {
          title: 'Offer Declined',
          desc: 'We have received your decision to decline the offer. We appreciate your time during the interview process and wish you all the best in your future endeavors.',
          icon: <XCircle size={48} className="text-red-400" />,
          bgColor: 'rgba(239, 68, 68, 0.1)',
          borderColor: 'rgba(239, 68, 68, 0.2)',
        };
      case 'thank_you_response':
      case 'thankyou':
        return {
          title: 'Thank You for Your Response!',
          desc: 'Thank you for acknowledging our offer. Your response has been recorded, and the HR team has been notified.',
          icon: <HeartHandshake size={48} className="text-indigo-400" />,
          bgColor: 'rgba(99, 102, 241, 0.1)',
          borderColor: 'rgba(99, 102, 241, 0.2)',
        };
      case 'already_responded':
        return {
          title: 'Response Already Captured',
          desc: 'You have already submitted your response for this offer letter. If you need to make changes or have questions, please contact the HR department directly.',
          icon: <Info size={48} className="text-amber-400" />,
          bgColor: 'rgba(245, 158, 11, 0.1)',
          borderColor: 'rgba(245, 158, 11, 0.2)',
        };
      case 'cancelled':
        return {
          title: 'Response Cancelled',
          desc: 'You have cancelled the response process. No changes were made to your offer letter status.',
          icon: <Info size={48} className="text-gray-400" />,
          bgColor: 'rgba(255, 255, 255, 0.05)',
          borderColor: 'rgba(255, 255, 255, 0.1)',
        };
      default:
        return {
          title: 'Response Recorded',
          desc: 'Thank you for your response. It has been successfully updated in our database.',
          icon: <CheckCircle2 size={48} className="text-emerald-400" />,
          bgColor: 'rgba(16, 185, 129, 0.1)',
          borderColor: 'rgba(16, 185, 129, 0.2)',
        };
    }
  };

  const content = getContent();

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: '#0B0F19' }}>
      <div 
        className="w-full max-w-md p-8 rounded-2xl flex flex-col items-center gap-6 text-center border"
        style={{ 
          background: 'rgba(17, 24, 39, 0.7)',
          backdropFilter: 'blur(16px)',
          borderColor: content.borderColor,
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
        }}
      >
        <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ backgroundColor: content.bgColor }}>
          {content.icon}
        </div>

        <div>
          <h1 className="text-xl font-bold mb-3 text-white">{content.title}</h1>
          <p className="text-sm leading-relaxed" style={{ color: '#9CA3AF' }}>{content.desc}</p>
        </div>

        <div className="w-full h-px" style={{ background: 'rgba(255, 255, 255, 0.08)' }} />
        
        <p className="text-xs" style={{ color: '#6B7280' }}>
          This is an automated tracking confirmation page. You may close this window.
        </p>
      </div>
    </div>
  );
}
