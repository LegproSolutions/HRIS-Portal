import { useState, useRef, useEffect } from 'react';
import { X, Upload, Camera, CheckCircle2, RotateCcw, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedModal } from '@/components/animations';

interface DocumentUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentLabel: string;
  documentKey: string;
  onUploadSuccess: (key: string, fileData: string) => void; // base64 or mock url
  initialFile?: string;
}

export default function DocumentUploadModal({
  isOpen,
  onClose,
  documentLabel,
  documentKey,
  onUploadSuccess,
  initialFile = ''
}: DocumentUploadModalProps) {
  const [method, setMethod] = useState<'upload' | 'camera'>('upload');
  const [uploadedFile, setUploadedFile] = useState<string>(initialFile);
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<string>('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (initialFile) {
      setUploadedFile(initialFile);
      setFileName(`${documentKey}_preset.png`);
      setFileSize('1.2 MB');
    } else {
      setUploadedFile('');
      setFileName('');
      setFileSize('');
    }
  }, [initialFile, documentKey, isOpen]);

  // Clean up camera stream on unmount or close
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('File size exceeds the 5MB limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setUploadedFile(event.target.result as string);
        setFileName(file.name);
        setFileSize((file.size / (1024 * 1024)).toFixed(2) + ' MB');
      }
    };
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      console.error('Error accessing webcam: ', err);
      setCameraError('Could not access camera. Please check permissions.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const dataUrl = canvas.toDataURL('image/jpeg');
        setUploadedFile(dataUrl);
        setFileName(`${documentKey}_captured_${Date.now()}.jpg`);
        setFileSize('850 KB');
        stopCamera();
        setMethod('upload'); // Switch back to see preview
      }
    }
  };

  const handleConfirm = () => {
    if (uploadedFile) {
      onUploadSuccess(documentKey, uploadedFile);
      onClose();
    }
  };

  const handleRemove = () => {
    setUploadedFile('');
    setFileName('');
    setFileSize('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-[#0F172A] p-6 shadow-2xl text-slate-100 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <h3 className="text-lg font-bold text-slate-200">Upload {documentLabel}</h3>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Banner */}
        <div className="mt-4 p-3 rounded-xl bg-blue-500/5 border border-blue-500/20 text-xs text-blue-400 flex items-start gap-2.5">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 shrink-0" />
          <p>
            Please upload a clear and valid image or document of your {documentLabel}.
            Supported formats: JPG, PNG, PDF. Max size: 5MB.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mt-6 border-b border-slate-800 pb-px">
          <button
            onClick={() => {
              stopCamera();
              setMethod('upload');
            }}
            className={`flex items-center gap-2 pb-3 text-sm font-semibold border-b-2 transition-all ${
              method === 'upload'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload size={16} /> Upload from device
          </button>
          <button
            onClick={() => setMethod('camera')}
            className={`flex items-center gap-2 pb-3 text-sm font-semibold border-b-2 transition-all ${
              method === 'camera'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Camera size={16} /> Capture from camera
          </button>
        </div>

        {/* Body Content */}
        <div className="mt-6 min-h-[260px] flex flex-col justify-center">
          {method === 'upload' ? (
            <div>
              {!uploadedFile ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center border-2 border-dashed border-slate-800 hover:border-blue-500/40 rounded-xl py-12 px-6 cursor-pointer bg-slate-900/20 hover:bg-slate-900/40 transition-all text-center"
                >
                  <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-850 flex items-center justify-center mb-4 text-slate-400">
                    <Upload size={24} />
                  </div>
                  <span className="text-sm font-bold text-slate-350">Click to upload</span>
                  <span className="text-xs text-slate-500 mt-1">JPG, PNG, PDF (Max. 5MB)</span>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*,.pdf"
                    className="hidden"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  {/* File preview */}
                  <div className="rounded-xl border border-slate-850 bg-slate-950/40 overflow-hidden aspect-[4/3] flex items-center justify-center p-2 relative">
                    {uploadedFile.startsWith('data:application/pdf') || uploadedFile.endsWith('.pdf') ? (
                      <div className="flex flex-col items-center text-slate-500">
                        <ImageIcon size={48} />
                        <span className="text-xs mt-2 font-semibold">PDF Document</span>
                      </div>
                    ) : (
                      <img src={uploadedFile} alt="Preview" className="max-w-full max-h-full object-contain rounded" />
                    )}
                  </div>

                  {/* Actions & info */}
                  <div className="flex flex-col gap-4">
                    <div>
                      <div className="text-sm font-semibold truncate text-slate-300">{fileName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{fileSize}</div>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                      <CheckCircle2 size={14} /> Upload successful
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        onClick={() => {
                          if (uploadedFile.startsWith('data:')) {
                            const win = window.open();
                            win?.document.write(`<iframe src="${uploadedFile}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
                      >
                        Preview
                      </button>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
                      >
                        Replace
                      </button>
                      <button
                        onClick={handleRemove}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-950/40 text-red-400 hover:bg-red-950/60 border border-red-900/30 transition-colors"
                      >
                        Remove
                      </button>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/*,.pdf"
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              {cameraError && (
                <div className="w-full text-center text-xs text-red-400 bg-red-500/5 border border-red-500/20 p-2.5 rounded-lg">
                  {cameraError}
                </div>
              )}

              <div className="w-full max-w-sm rounded-xl border border-slate-850 bg-slate-950/60 overflow-hidden aspect-[4/3] flex items-center justify-center relative">
                <div className={`flex flex-col items-center text-slate-500 ${cameraActive ? 'hidden' : 'flex'}`}>
                  <Camera size={40} className="mb-2" />
                  <span className="text-xs">Camera preview will appear here</span>
                </div>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                <canvas ref={canvasRef} className="hidden" />
              </div>

              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 transition-colors text-white"
                >
                  <Camera size={14} /> Start Camera
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 transition-colors text-white"
                  >
                    Capture Photo
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:bg-slate-800 transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!uploadedFile}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Confirm Upload
          </button>
        </div>
      </motion.div>
    </div>
  );
}
