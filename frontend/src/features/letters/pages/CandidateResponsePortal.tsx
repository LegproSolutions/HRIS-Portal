import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, HeartHandshake, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '@/services/api';

export default function CandidateResponsePortal() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const choice = searchParams.get('choice') || 'accept';

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [candidateName, setCandidateName] = useState('');
  const [designation, setDesignation] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');

  // Determine status & display parameters
  const getChoiceConfig = () => {
    switch (choice) {
      case 'accept':
        return {
          statusValue: 'ACCEPTED',
          title: 'Accept Offer Letter',
          confirmText: 'Yes, Confirm & Accept Offer',
          colorClass: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
          btnClass: 'bg-emerald-600 hover:bg-emerald-500 text-white',
          desc: 'By accepting, you confirm your decision to join the organization on the specified date. We will start your pre-boarding process.',
          icon: <CheckCircle2 className="text-emerald-400" size={32} />,
        };
      case 'reject':
        return {
          statusValue: 'REJECTED',
          title: 'Decline Offer Letter',
          confirmText: 'Yes, Confirm & Decline Offer',
          colorClass: 'text-red-400 bg-red-500/10 border-red-500/20',
          btnClass: 'bg-red-600 hover:bg-red-500 text-white',
          desc: 'We are sorry to hear that you want to decline. If you wish, you can provide remarks or reasons for declining below.',
          icon: <XCircle className="text-red-400" size={32} />,
        };
      case 'thankyou':
      default:
        return {
          statusValue: 'THANK_YOU_RESPONSE',
          title: 'Acknowledge Offer Letter',
          confirmText: 'Yes, Confirm Acknowledgment',
          colorClass: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
          btnClass: 'bg-indigo-600 hover:bg-indigo-500 text-white',
          desc: 'Confirm to send a thank you acknowledgment to the HR team. This will notify them that you have received and read the offer.',
          icon: <HeartHandshake className="text-indigo-400" size={32} />,
        };
    }
  };

  const config = getChoiceConfig();

  // Load offer info & mark as Viewed
  useEffect(() => {
    const initView = async () => {
      try {
        setLoading(true);
        // Call public view endpoint to set status = VIEWED
        const res = await api.post(`/offer-letters/${id}/view`);
        const data = res.data?.data || res.data;
        if (data) {
          setCandidateName(data.candidateName || '');
          setDesignation(data.designation || '');
          setCompanyName(data.companyName || '');
        }
      } catch (err: any) {
        console.error('Error loading offer details:', err);
        setError('Failed to load offer letter or offer has been revoked/expired.');
      } finally {
        setLoading(false);
      }
    };
    if (id) {
      initView();
    }
  }, [id]);

  const handleConfirm = async () => {
    try {
      setSubmitting(true);
      setError('');

      await api.post(`/offer-letters/${id}/respond`, {
        response: config.statusValue,
        remarks: choice === 'reject' ? remarks : undefined,
      });

      // Redirect to success page
      navigate(`/offer-letters/response-success?status=${config.statusValue.toLowerCase()}`);
    } catch (err: any) {
      console.error('Submission failed:', err);
      const errMsg = err.response?.data?.message || err.message || 'Failed to submit response';
      if (errMsg.includes('already recorded')) {
        navigate(`/offer-letters/response-success?status=already_responded`);
      } else {
        setError(errMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: '#0B0F19' }}>
        <div className="text-center flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-indigo-400" size={36} />
          <span className="text-sm text-gray-400">Loading offer details...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: '#0B0F19' }}>
      <div 
        className="w-full max-w-lg p-8 rounded-2xl border"
        style={{ 
          background: 'rgba(17, 24, 39, 0.7)',
          backdropFilter: 'blur(16px)',
          borderColor: 'rgba(255, 255, 255, 0.08)',
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
        }}
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-indigo-500/10 border border-indigo-500/20">
            {config.icon}
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">{config.title}</h1>
            <p className="text-xs text-gray-400">Offer for {designation} at {companyName || 'LEGPRO'}</p>
          </div>
        </div>

        {error ? (
          <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-xs flex gap-2 items-start mb-6">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Unable to Proceed</p>
              <p className="mt-1 opacity-80">{error}</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="p-4 rounded-xl text-xs text-gray-300 leading-relaxed border border-white/5 bg-white/5">
              Hello <strong className="text-white">{candidateName}</strong>,
              <p className="mt-2">{config.desc}</p>
            </div>

            {choice === 'reject' && (
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-gray-300">Reason / Remarks (Optional)</label>
                <textarea
                  value={remarks}
                  onChange={e => setRemarks(e.target.value)}
                  placeholder="Tell us why you are declining this offer..."
                  className="w-full h-24 p-3 text-xs rounded-xl border bg-slate-900 border-white/10 text-white focus:outline-none focus:border-indigo-500/50 resize-none"
                />
              </div>
            )}

            <div className="flex gap-3 justify-end mt-2">
              <button
                disabled={submitting}
                onClick={() => navigate('/offer-letters/response-success?status=cancelled')}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-white/10 text-gray-400 hover:bg-white/5 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                disabled={submitting}
                onClick={handleConfirm}
                className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 ${config.btnClass}`}
              >
                {submitting && <Loader2 size={12} className="animate-spin" />}
                {config.confirmText}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
