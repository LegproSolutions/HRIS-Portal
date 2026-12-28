import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, FileText, Download } from 'lucide-react';
import { api } from '@/services/api';

export default function OfferLetterPdfViewPage() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    api.get(`/offer-letters/${id}/pdf`, { responseType: 'blob' })
      .then(response => {
        const file = new Blob([response.data], { type: 'application/pdf' });
        const url = URL.createObjectURL(file);
        setBlobUrl(url);
        setLoading(false);

        // Attempt to open in a new blank tab
        const newTab = window.open('about:blank', '_blank');
        if (newTab) {
          newTab.document.write(`
            <html>
              <head>
                <title>Offer Letter</title>
                <style>
                  body, html { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; }
                  iframe { width: 100%; height: 100%; border: none; }
                </style>
              </head>
              <body>
                <iframe src="${url}"></iframe>
              </body>
            </html>
          `);
          newTab.document.close();
        } else {
          // If popup is blocked, redirect the current tab to the blob URL
          window.location.href = url;
        }
      })
      .catch(err => {
        console.error('Failed to load PDF:', err);
        setError('Failed to load the offer letter PDF. Please try again.');
        setLoading(false);
      });

    return () => {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-200">
        <Loader2 size={36} className="animate-spin text-indigo-500 mb-4" />
        <h1 className="text-base font-semibold">Opening Offer Letter PDF...</h1>
        <p className="text-xs text-slate-400 mt-1">Please wait while we secure your document.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-200 p-4 text-center">
        <FileText size={48} className="text-red-500 mb-4" />
        <h1 className="text-lg font-bold text-red-400">Error Loading Document</h1>
        <p className="text-sm text-slate-300 mt-2 max-w-md">{error}</p>
      </div>
    );
  }

  const openPdf = () => {
    if (!blobUrl) return;
    const newTab = window.open('about:blank', '_blank');
    if (newTab) {
      newTab.document.write(`
        <html>
          <head>
            <title>Offer Letter</title>
            <style>
              body, html { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; }
              iframe { width: 100%; height: 100%; border: none; }
            </style>
          </head>
          <body>
            <iframe src="${blobUrl}"></iframe>
          </body>
        </html>
      `);
      newTab.document.close();
    } else {
      window.location.href = blobUrl;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-200 p-4 text-center">
      <FileText size={48} className="text-indigo-500 mb-4" />
      <h1 className="text-lg font-bold">Offer Letter Ready</h1>
      <p className="text-sm text-slate-300 mt-2 max-w-md">
        If the PDF did not open automatically, please click the button below to view it.
      </p>
      {blobUrl && (
        <button
          onClick={openPdf}
          className="btn-primary mt-6 flex items-center gap-2 text-xs cursor-pointer"
        >
          <Download size={14} /> View / Download PDF
        </button>
      )}
    </div>
  );
}
