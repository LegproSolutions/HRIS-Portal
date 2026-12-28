import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, ChevronRight, Building2, Save, Upload, FileText, Eye, Trash2, MapPin, Settings, User, Loader2
} from 'lucide-react';
import { useClientStore } from '@/stores/clientStore';
import { clientService } from '@/services/clientService';
import { useAuthStore } from '@/stores/authStore';
import type { CreateClientPayload, UpdateClientPayload } from '@/types/client';

const INDUSTRIES = [
  'Heavy Machinery & Agriculture',
  'Consumer Electronics',
  'Electronics Manufacturing',
  'FMCG & Diversified',
  'Automotive Components',
  'Auto Components',
  'Information Technology',
  'Pharmaceuticals',
  'Textiles & Apparel',
  'Steel & Metals',
  'Chemical & Petrochemical',
  'Food Processing',
  'Logistics & Supply Chain',
  'Healthcare',
  'Other',
];

interface FieldConfig {
  key: keyof CreateClientPayload;
  label: string;
  placeholder?: string;
  required?: boolean;
  type?: string;
  span?: number;
  options?: string[];
}

const FIELDS: FieldConfig[] = [
  { key: 'clientName',       label: 'Client Name',          placeholder: 'Client Name as Per GST',           required: true },
  { key: 'clientCode',       label: 'Client Code',          placeholder: 'e.g. CNH001',                   required: true },
  { key: 'contactPerson',    label: 'Contact Person',       placeholder: 'Full name',                     required: true },
  { key: 'contactNumber',    label: 'Contact Number',       placeholder: '+91-98XXXXXXXX',                required: true, type: 'tel' },
  { key: 'email',            label: 'Email Address',        placeholder: 'hr@company.com',                type: 'email' },
  { key: 'gstNumber',        label: 'GST Number/PAN',           placeholder: '27AABCC1234A1Z5' },
  { key: 'gstType',          label: 'GST Type',                 placeholder: 'Select GST Type', options: ['IGST', 'SGST', 'CGST'] },
  { key: 'agreementType',    label: 'Type of Agreement',        placeholder: 'Select Agreement Type', options: ['General Staffing', 'B.Voc / D.Voc', 'NAPS', 'NATS', 'Flexi'] },
  { key: 'attendanceCycle',  label: 'Attendance Cycle',         placeholder: 'e.g. 1st to 30th' },
  { key: 'maxSalary',        label: 'Max Salary',               placeholder: 'e.g. 50000' },
  { key: 'contractStartDate',label: 'Agreement Start Date',     required: true, type: 'date' },
  { key: 'contractEndDate',  label: 'Agreement End Date',       required: true, type: 'date' },
];

type FormData = Partial<CreateClientPayload> & { status?: string };
type FormErrors = Partial<Record<keyof CreateClientPayload | 'status', string>>;

function validate(data: FormData): FormErrors {
  const errors: FormErrors = {};
  
  const clientNameStr = (data.clientName || '').trim();
  if (!clientNameStr) {
    errors.clientName = 'Client Name is required.';
  } else if (clientNameStr.length < 2 || clientNameStr.length > 100 || !/^[A-Za-z\s'-]+$/.test(clientNameStr) || /\s{2,}/.test(clientNameStr)) {
    errors.clientName = 'Please enter a valid client name.';
  }
  
  const clientCodeStr = (data.clientCode || '').trim();
  if (!clientCodeStr) {
    errors.clientCode = 'Client code is required';
  } else if (!/^[A-Za-z0-9_-]{5,10}$/.test(clientCodeStr)) {
    errors.clientCode = 'Please enter a valid Client ID.';
  }
  
  if (!data.contactPerson?.trim()) errors.contactPerson = 'Contact person is required';
  
  const contactNumberStr = (data.contactNumber || '').trim();
  if (!contactNumberStr) {
    errors.contactNumber = 'Contact number is required';
  } else if (!/^[6-9]\d{9}$/.test(contactNumberStr)) {
    errors.contactNumber = 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
  }
  
  const emailStr = (data.email || '').trim();
  if (emailStr && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr)) {
    errors.email = 'Please enter a valid email address.';
  }
  
  if (data.gstNumber?.trim() && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(data.gstNumber)) {
    errors.gstNumber = 'Please enter a valid 15-character GSTIN format (e.g. 27AABCC1234A1Z5)';
  }
  
  if (!data.industry || data.industry.trim() === '' || data.industry.trim() === 'Other') {
    errors.industry = 'Please select an industry.';
  }

  const addressStr = (data.address as string || '').trim();
  if (addressStr && (!/^[A-Za-z0-9\s,.\-/#]+$/.test(addressStr) || addressStr.length > 255)) {
    errors.address = 'Please enter a valid address.';
  }

  const orgType = data.organizationType || 'EXTERNAL';
  if (orgType === 'EXTERNAL') {
    if (!data.contractStartDate || !data.contractEndDate) {
      const msg = 'Required for external clients';
      if (!data.contractStartDate) errors.contractStartDate = msg;
      if (!data.contractEndDate) errors.contractEndDate = msg;
    } else if (new Date(data.contractStartDate) > new Date(data.contractEndDate)) {
      errors.contractEndDate = 'End date must be after start date';
    }
  }
  
  return errors;
}

const DocumentPreview = ({ file, url }: { file: File | null, url?: string }) => {
  const previewUrl = file ? URL.createObjectURL(file) : url;
  if (!previewUrl) return null;

  const isImage = file?.type.startsWith('image/') || url?.match(/\.(jpg|jpeg|png|gif)$/i);
  const isPdf = file?.type === 'application/pdf' || url?.endsWith('.pdf');

  return (
    <div className="mt-4 p-2 bg-black/5 rounded-xl border" style={{ borderColor: 'var(--border-color)' }}>
      <div className="relative w-full h-[400px] rounded-lg overflow-hidden bg-white/5 flex items-center justify-center">
        {isImage ? (
          <img src={file ? previewUrl : `${previewUrl}&t=${Date.now()}`} alt="Preview" className="max-w-full max-h-full object-contain" />
        ) : isPdf ? (
           <iframe src={file ? `${previewUrl}#view=FitH` : `${previewUrl}&t=${Date.now()}#view=FitH`} className="w-full h-full border-0" title="PDF Preview" />
        ) : (
           <div className="w-full h-full flex flex-col items-center justify-center text-gray-500">
             <FileText className="w-12 h-12 mb-2 opacity-50" />
             <p className="text-sm font-medium">Preview not available</p>
             <p className="text-xs mt-1">Please download to view this document type.</p>
             <a href={file ? previewUrl : `${previewUrl}&download=true`} download={file?.name || 'document'} className="mt-4 px-4 py-2 bg-indigo-600/10 text-indigo-500 hover:bg-indigo-600/20 rounded-lg text-sm font-medium transition-colors">
                Download File
             </a>
           </div>
        )}
      </div>
    </div>
  );
};

export default function CreateClientPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  
  const { clients } = useClientStore();
  const token = useAuthStore(state => state.token);

  const [form, setForm] = useState<Partial<CreateClientPayload>>({
    organizationType: 'EXTERNAL',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [showCustomIndustry, setShowCustomIndustry] = useState(false);
  const [customIndustry, setCustomIndustry] = useState('');
  
  const [agreementFile, setAgreementFile] = useState<File | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (isEdit && clients.length > 0) {
      const client = clients.find(c => c.id === id);
      if (client) {
        setForm({
          clientName: client.clientName,
          clientCode: client.clientCode,
          organizationType: client.organizationType,
          industry: client.industry,
          address: client.address,
          contactPerson: client.contactPerson,
          contactNumber: client.contactNumber,
          email: client.email,
          gstNumber: client.gstNumber,
          gstType: client.gstType,
          agreementType: client.agreementType,
          attendanceCycle: client.attendanceCycle,
          maxSalary: client.maxSalary,
          contractStartDate: client.contractStartDate ? client.contractStartDate.split('T')[0] : '',
          contractEndDate: client.contractEndDate ? client.contractEndDate.split('T')[0] : '',
          status: client.status,
          attendanceSource: client.attendanceSource || 'INTERNAL',
          excelMapping: client.excelMapping || {
            employeeCode: 'Emp ID',
            date: 'Date',
            checkIn: 'In Time',
            checkOut: 'Out Time',
            status: 'Status'
          },
          copyAgreement: client.copyAgreement,
          units: client.units || [],
        });
        if (client.industry && !INDUSTRIES.includes(client.industry)) {
          setShowCustomIndustry(true);
          setCustomIndustry(client.industry);
        }
      }
      setLoading(false);
    } else if (isEdit) {
      setLoading(false);
    }
  }, [isEdit, id, clients]);

  const set = (key: keyof CreateClientPayload, value: any) => {
    const updatedForm = { ...form, [key]: value };
    setForm(updatedForm);
    
    const validationErrors = validate(updatedForm);
    
    setErrors(prev => {
      const next = { ...prev };
      if (validationErrors[key as keyof FormErrors]) {
        next[key as keyof FormErrors] = validationErrors[key as keyof FormErrors];
      } else {
        delete next[key as keyof FormErrors];
      }
      return next;
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError('');
    if (!file) return;
    
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File size must be less than 10MB');
      return;
    }
    
    setAgreementFile(file);
    setShowPreview(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Trim values before validation
    const trimmedForm = { ...form };
    if (typeof trimmedForm.clientName === 'string') trimmedForm.clientName = trimmedForm.clientName.trim();
    if (typeof trimmedForm.clientCode === 'string') trimmedForm.clientCode = trimmedForm.clientCode.trim();
    if (typeof trimmedForm.contactPerson === 'string') trimmedForm.contactPerson = trimmedForm.contactPerson.trim();
    if (typeof trimmedForm.contactNumber === 'string') trimmedForm.contactNumber = trimmedForm.contactNumber.trim();
    if (typeof trimmedForm.email === 'string') trimmedForm.email = trimmedForm.email.trim();
    if (typeof trimmedForm.address === 'string') trimmedForm.address = trimmedForm.address.trim();

    const validationErrors = validate(trimmedForm);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      let finalForm = { ...trimmedForm };
      if (agreementFile) {
         const res = await clientService.uploadAgreement(agreementFile);
         finalForm.copyAgreement = res.filename;
      }
      
      if (isEdit) {
        await clientService.update(id!, finalForm as UpdateClientPayload);
      } else {
        await clientService.create(finalForm as CreateClientPayload);
      }
      navigate('/clients');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderField = (key: keyof CreateClientPayload) => {
    const config = FIELDS.find(f => f.key === key);
    if (!config) return null;
    
    return (
      <div className={config.span ? `md:col-span-${config.span}` : ''}>
        <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
          {config.label} {config.required && <span className="text-red-500">*</span>}
        </label>
        
        {config.options ? (
          <select
            value={(form[key] as string) || ''}
            onChange={(e) => set(key, e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-all appearance-none"
            style={{
              background: 'var(--bg-primary)',
              border: errors[key as keyof FormErrors] ? '1.5px solid #EF4444' : '1.5px solid var(--border-color)',
              color: form[key] ? 'var(--text-primary)' : 'var(--text-secondary)'
            }}
          >
            <option value="" disabled>{config.placeholder || 'Select option...'}</option>
            {config.options.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        ) : (
          <input
            type={config.type || 'text'}
            value={(form[key] as string) || ''}
            onChange={(e) => set(key, e.target.value)}
            placeholder={config.placeholder}
            className="w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-all"
            style={{
              background: 'var(--bg-primary)',
              border: errors[key as keyof FormErrors] ? '1.5px solid #EF4444' : '1.5px solid var(--border-color)',
              color: 'var(--text-primary)'
            }}
          />
        )}
        {errors[key as keyof FormErrors] && (
          <p className="text-xs text-red-500 mt-1">{errors[key as keyof FormErrors]}</p>
        )}
      </div>
    );
  };


  if (loading && !isSubmitting) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 size={28} className="animate-spin" style={{ color: '#4F46E5' }} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/clients">
          <button className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors hover:bg-black/10"
            style={{ color: 'var(--text-secondary)' }}>
            <ArrowLeft size={16} />
          </button>
        </Link>
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {isEdit ? 'Edit Client' : 'Add New Client'}
          </h1>
          <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <Link to="/clients" className="hover:text-indigo-500">Clients</Link>
            <ChevronRight size={11} />
            <span>{isEdit ? 'Edit' : 'New'}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 pb-20">

        {/* Client Information */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl p-6" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
          
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}>
              <Building2 size={15} style={{ color: '#4F46E5' }} />
            </div>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Client Information</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Organization Type <span className="text-red-500">*</span></label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm cursor-pointer text-blue-600 dark:text-blue-400 font-semibold">
                  <input type="radio" name="organizationType" value="EXTERNAL" checked={(form.organizationType || 'EXTERNAL') === 'EXTERNAL'} onChange={() => { setForm(prev => ({ ...prev, organizationType: 'EXTERNAL' })); }} className="accent-blue-600" />
                  External Client
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer text-emerald-600 dark:text-emerald-400 font-semibold">
                  <input type="radio" name="organizationType" value="INTERNAL" checked={form.organizationType === 'INTERNAL'} onChange={() => { setForm(prev => ({ ...prev, organizationType: 'INTERNAL', contractStartDate: '', contractEndDate: '' })); setErrors(prev => { const next = { ...prev }; delete next.contractStartDate; delete next.contractEndDate; return next; }); }} className="accent-emerald-600" />
                  Internal Company (Legpro)
                </label>
              </div>
            </div>
            {renderField('clientCode')}
            {renderField('clientName')}
            
            {/* Industry dropdown */}
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Industry <span className="text-red-500">*</span></label>
              <select value={showCustomIndustry ? 'Other' : (form.industry ?? '')} onChange={(e) => { const val = e.target.value; if (val === 'Other') { setShowCustomIndustry(true); setForm(prev => ({ ...prev, industry: customIndustry || 'Other' })); } else { setShowCustomIndustry(false); setForm(prev => ({ ...prev, industry: val })); } }} className="w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-all appearance-none" style={{ background: 'var(--bg-primary)', border: errors.industry ? '1.5px solid #EF4444' : '1.5px solid var(--border-color)', color: form.industry ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                <option value="">Select industry...</option>
                {INDUSTRIES.map((ind) => <option key={ind} value={ind}>{ind}</option>)}
              </select>
              {errors.industry && <p className="text-xs text-red-500 mt-1">{errors.industry}</p>}
            </div>
            
            {/* Custom Industry Input */}
            {showCustomIndustry && (
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Specify Industry <span className="text-red-500">*</span></label>
                <input type="text" value={customIndustry} onChange={(e) => { const val = e.target.value; setCustomIndustry(val); setForm(prev => ({ ...prev, industry: val || 'Other' })); if (errors.industry) setErrors((prev) => { const e = { ...prev }; delete e.industry; return e; }); }} placeholder="e.g. My Custom Industry" className="w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-all" style={{ background: 'var(--bg-primary)', border: errors.industry ? '1.5px solid #EF4444' : '1.5px solid var(--border-color)', color: 'var(--text-primary)' }} />
                {errors.industry && <p className="text-xs text-red-500 mt-1">{errors.industry}</p>}
              </div>
            )}
            
            {/* Status dropdown (only when editing) */}
            {isEdit && (
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Status</label>
                <select value={form.status ?? 'active'} onChange={(e) => set('status' as keyof CreateClientPayload, e.target.value)} className="w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-all appearance-none" style={{ background: 'var(--bg-primary)', border: '1.5px solid var(--border-color)', color: 'var(--text-primary)' }}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            )}
          </div>

          <div className="my-8 border-b" style={{ borderColor: 'var(--border-color)' }}></div>

          {/* Primary Contact */}
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}>
              <User size={15} style={{ color: '#4F46E5' }} />
            </div>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Primary Contact</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderField('contactPerson')}
            {renderField('contactNumber')}
            {renderField('email')}
          </div>

          <div className="my-8 border-b" style={{ borderColor: 'var(--border-color)' }}></div>

          {/* Registered Address */}
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}>
              <MapPin size={15} style={{ color: '#4F46E5' }} />
            </div>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Registered Address</h2>
          </div>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Office Address</label>
              <input type="text" value={(form.address as string) ?? ''} onChange={(e) => set('address', e.target.value)} placeholder="Plot No., Area, City, State - PIN" className="w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-all" style={{ background: 'var(--bg-primary)', border: errors.address ? '1.5px solid #EF4444' : '1.5px solid var(--border-color)', color: 'var(--text-primary)' }} />
              {errors.address && <p className="text-xs text-red-500 mt-1">{errors.address}</p>}
            </div>
          </div>

          <div className="my-8 border-b" style={{ borderColor: 'var(--border-color)' }}></div>

          {/* Legal Details */}
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}>
              <FileText size={15} style={{ color: '#4F46E5' }} />
            </div>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Legal Details</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderField('gstNumber')}
            {renderField('gstType')}
          </div>

          <div className="my-8 border-b" style={{ borderColor: 'var(--border-color)' }}></div>

          {/* Operational Details */}
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}>
              <Settings size={15} style={{ color: '#4F46E5' }} />
            </div>
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Operational Details</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderField('contractStartDate')}
            {renderField('contractEndDate')}
            {renderField('agreementType')}
            {renderField('attendanceCycle')}
            {renderField('maxSalary')}
            
            <div className="md:col-span-2 mt-2">
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Document Agreement</label>
              <div className="flex flex-col space-y-3">
                {(!agreementFile && !form.copyAgreement) ? (
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer hover:bg-black/5 transition-all" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)' }}>
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 mb-3 text-gray-400" />
                        <p className="mb-2 text-sm text-gray-500"><span className="font-semibold">Click to upload</span></p>
                        <p className="text-xs text-gray-500">PDF, DOC, DOCX, JPG, PNG (Max 10MB)</p>
                      </div>
                      <input id="dropzone-file" type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" onChange={handleFileChange} />
                    </label>
                  </div>
                ) : (
                  <div className="flex flex-col p-4 border rounded-xl" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-primary)' }}>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center space-x-3 overflow-hidden">
                        <FileText className="w-8 h-8 text-blue-500 flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                            {agreementFile ? agreementFile.name : (form.copyAgreement as string)?.split('-').pop() || 'Existing Agreement'}
                          </p>
                          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {agreementFile 
                              ? `${agreementFile.name.split('.').pop()?.toUpperCase()} • ${(agreementFile.size / (1024 * 1024)).toFixed(2)} MB` 
                              : 'Stored securely'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <button type="button" onClick={() => setShowPreview(!showPreview)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-500 bg-indigo-50/5 hover:bg-indigo-50/10 border border-indigo-500/20 rounded-lg transition-colors"><Eye className="w-3.5 h-3.5" /> {showPreview ? 'Hide' : 'View'}</button>
                        <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-500 bg-amber-50/5 hover:bg-amber-50/10 border border-amber-500/20 rounded-lg transition-colors cursor-pointer"><Upload className="w-3.5 h-3.5" /> Replace<input type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" onChange={handleFileChange} /></label>
                        <button type="button" onClick={() => { setAgreementFile(null); set('copyAgreement', ''); setShowPreview(false); }} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-500 bg-red-50/5 hover:bg-red-50/10 border border-red-500/20 rounded-lg transition-colors"><Trash2 className="w-3.5 h-3.5" /> Remove</button>
                      </div>
                    </div>
                    {showPreview && <DocumentPreview file={agreementFile} url={form.copyAgreement && !agreementFile ? `/api/clients/agreement/${form.copyAgreement}?token=${token}` : undefined} />}
                  </div>
                )}
              </div>
              {uploadError && <p className="text-xs text-red-500 mt-1">{uploadError}</p>}
            </div>
          </div>
        </motion.div>
        {/* Attendance Configuration */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl p-6 mt-5"
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
        >
          <div className="flex items-center gap-2 mb-5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}>
              <Building2 size={15} style={{ color: '#4F46E5' }} />
            </div>
            <div>
              <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Attendance Configuration</h2>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>Configure how attendance is tracked for this client's employees</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Attendance Source <span className="text-red-500">*</span>
              </label>
              <select
                value={form.attendanceSource || 'INTERNAL'}
                onChange={(e) => set('attendanceSource', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-all appearance-none"
                style={{
                  background: 'var(--bg-primary)',
                  border: '1.5px solid var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="INTERNAL">Internal Employees (HRMS Portal Check-in/Out)</option>
                <option value="CLIENT_UPLOAD">Client-Deployed Employees (Excel Upload Import)</option>
              </select>
            </div>

            {form.attendanceSource === 'CLIENT_UPLOAD' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="pt-4 border-t space-y-4"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">Excel Column Mapping Config</h3>
                <p className="text-sm font-medium text-slate-500">Map your client's Excel sheet column headers to the system attendance fields.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-slate-400">Employee Code Column</label>
                    <input type="text" value={(form.excelMapping as any)?.employeeCode || 'Emp ID'} onChange={(e) => set('excelMapping', { ...((form.excelMapping as any) || {}), employeeCode: e.target.value })} placeholder="e.g. Emp ID" className="w-full px-3 py-2.5 rounded-xl text-sm font-semibold bg-black/20 border border-slate-700/50 text-white placeholder-slate-500 outline-none focus:border-indigo-500/50" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-slate-400">Date Column</label>
                    <input type="text" value={(form.excelMapping as any)?.date || 'Date'} onChange={(e) => set('excelMapping', { ...((form.excelMapping as any) || {}), date: e.target.value })} placeholder="e.g. Date" className="w-full px-3 py-2.5 rounded-xl text-sm font-semibold bg-black/20 border border-slate-700/50 text-white placeholder-slate-500 outline-none focus:border-indigo-500/50" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-slate-400">Check-in Time Column</label>
                    <input type="text" value={(form.excelMapping as any)?.checkIn || 'In Time'} onChange={(e) => set('excelMapping', { ...((form.excelMapping as any) || {}), checkIn: e.target.value })} placeholder="e.g. In Time" className="w-full px-3 py-2.5 rounded-xl text-sm font-semibold bg-black/20 border border-slate-700/50 text-white placeholder-slate-500 outline-none focus:border-indigo-500/50" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-slate-400">Check-out Time Column</label>
                    <input type="text" value={(form.excelMapping as any)?.checkOut || 'Out Time'} onChange={(e) => set('excelMapping', { ...((form.excelMapping as any) || {}), checkOut: e.target.value })} placeholder="e.g. Out Time" className="w-full px-3 py-2.5 rounded-xl text-sm font-semibold bg-black/20 border border-slate-700/50 text-white placeholder-slate-500 outline-none focus:border-indigo-500/50" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-slate-400">Status Column (Present/Absent/Half-day)</label>
                    <input type="text" value={(form.excelMapping as any)?.status || 'Status'} onChange={(e) => set('excelMapping', { ...((form.excelMapping as any) || {}), status: e.target.value })} placeholder="e.g. Status" className="w-full px-3 py-2.5 rounded-xl text-sm font-semibold bg-black/20 border border-slate-700/50 text-white placeholder-slate-500 outline-none focus:border-indigo-500/50" />
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>

        {/* Units / Plants */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded-2xl p-6 mt-5"
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
        >
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}>
                <MapPin size={15} style={{ color: '#4F46E5' }} />
              </div>
              <div>
                <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Units / Plants (Optional)</h2>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>Add multiple locations for this client</p>
              </div>
            </div>
            <button type="button" onClick={() => set('units', [...(form.units || []), ''])} className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors flex items-center gap-1">
              + Add Unit
            </button>
          </div>

          {(!form.units || form.units.length === 0) ? (
            <div className="flex items-center justify-center py-6 border border-dashed rounded-xl" style={{ borderColor: 'var(--border-color)' }}>
              <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>No units added. You can add them later.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {form.units.map((unit, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => {
                      const newUnits = [...form.units!];
                      newUnits[idx] = e.target.value;
                      set('units', newUnits);
                    }}
                    placeholder={`Unit/Plant ${idx + 1} Name`}
                    className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none transition-all"
                    style={{ background: 'var(--bg-primary)', border: '1.5px solid var(--border-color)', color: 'var(--text-primary)' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const newUnits = form.units!.filter((_, i) => i !== idx);
                      set('units', newUnits);
                    }}
                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-red-50 text-red-500 hover:bg-red-100 transition-colors shrink-0 border border-red-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <Link to="/clients">
            <button
              type="button"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:bg-black/5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white transition-all shadow-sm shadow-indigo-600/20 disabled:opacity-70 disabled:cursor-not-allowed"
            style={{ background: 'linear-gradient(to right, #4F46E5, #4338CA)' }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>{isEdit ? 'Updating...' : 'Creating...'}</span>
              </>
            ) : (
              <>
                <Save size={16} />
                <span>{isEdit ? 'Update Client' : 'Save Client'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
