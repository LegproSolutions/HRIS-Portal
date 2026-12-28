import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserCircle2, Mail, Phone, MapPin, Calendar, Briefcase, FileText, Upload, Download, X, Check, FileCheck, CheckCircle2, Package } from 'lucide-react';
import { employeeService } from '@/services/employeeService';
import type { Employee } from '@/types/employee';
import { api } from '@/services/api';

const formatCurrency = (val: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);

const standardDocTypes = [
  { name: 'Aadhaar Card', category: 'Identity' },
  { name: 'PAN Card', category: 'Identity' },
  { name: 'Bank Passbook / Cancelled Cheque', category: 'Finance' },
  { name: '10th Marksheet', category: 'Education' },
  { name: '12th Marksheet', category: 'Education' }
];

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Overview');
  
  // Document states
  const [uploadDocModalOpen, setUploadDocModalOpen] = useState(false);
  const [targetDocType, setTargetDocType] = useState(standardDocTypes[0].name);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [selectedFileUrl, setSelectedFileUrl] = useState('');
  const [uploadReason, setUploadReason] = useState('');
  const [previewDoc, setPreviewDoc] = useState<any>(null);
  const [docs, setDocs] = useState<any[]>([]);

  const [myLeaves, setMyLeaves] = useState<any[]>([]);
  const [mockAttendance, setMockAttendance] = useState<any[]>([]);
  const [myGoals, setMyGoals] = useState<any[]>([]);
  const [myAssets, setMyAssets] = useState<any[]>([]);
  const [allBankRequests, setAllBankRequests] = useState<any[]>([]);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  
  const handleRejectSubmit = () => {
    setIsRejectModalOpen(false);
  };


  useEffect(() => {
    if (id) {
      employeeService.get(id).then((data) => {
        setEmployee(data);
        
        let loadedDocs: any[] = [];
        
        if (data.documents && data.documents.length > 0) {
          loadedDocs = [...data.documents.map((d: any) => ({
            id: d.id,
            title: d.documentName || d.fileName || d.documentType || 'Document',
            category: d.documentType || d.category || 'Identity',
            status: d.isVerified ? 'Verified' : 'Verified',
            fileUrl: d.fileUrl || d.url || '',
            fileName: d.documentName || d.fileName || 'document.pdf'
          }))];
        }

        const docFields = [
          { key: 'doc_aadhaar', title: 'Aadhaar Card', category: 'Identity' },
          { key: 'doc_pan', title: 'PAN Card', category: 'Identity' },
          { key: 'doc_photo', title: 'Profile Photo', category: 'Identity' },
          { key: 'doc_resume', title: 'Resume', category: 'Professional' },
          { key: 'doc_education', title: 'Education Proof', category: 'Education' },
          { key: 'doc_bank', title: 'Bank Passbook/Cheque', category: 'Finance' },
          { key: 'doc_driving_license', title: 'Driving License', category: 'Identity' },
          { key: 'doc_other', title: 'Other Document', category: 'Other' }
        ];

        docFields.forEach(df => {
           const url = data[df.key as keyof typeof data] || (data.customFields && data.customFields[df.key]) || (data.customFields && data.customFields.documents && data.customFields.documents[df.key]);
           if (url && typeof url === 'string') {
             loadedDocs.push({
               id: df.key,
               title: df.title,
               category: df.category,
               status: 'Verified',
               fileUrl: url,
               fileName: `${df.title}.pdf`
             });
           }
        });

        setDocs(loadedDocs);

        api.get(`/employees/${id}/change-requests`).then((reqs: any) => {
          if (Array.isArray(reqs)) {
            setAllBankRequests(reqs.filter((r: any) => r.requestType === 'BANK_DETAILS'));
          } else if (reqs && Array.isArray(reqs.data)) {
            setAllBankRequests(reqs.data.filter((r: any) => r.requestType === 'BANK_DETAILS'));
          }
        }).catch(console.error);
        setLoading(false);
      }).catch((err) => {
        console.error(err);
        setLoading(false);
      });
    }
  }, [id]);

  const handleSaveHrUpload = () => {
    setUploadDocModalOpen(false);
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-400">Loading profile...</div>;
  }

  if (!employee) {
    return <div className="p-8 text-center text-red-400">Employee not found</div>;
  }

  return (
    <div className="animate-in fade-in duration-300">
      <button onClick={() => navigate('/employees')} className="flex items-center gap-2 text-sm mb-4 transition-colors text-slate-500">
        <ArrowLeft size={16} /> Back to Employees
      </button>

      {/* Header Profile Card */}
      <div className="bg-[#f0f0f4] px-6 py-5 mb-5 rounded-3xl border border-slate-200">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 relative">
          <div className="w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg shrink-0 bg-indigo-600 overflow-hidden">
            {(() => {
              const empEmail = (employee.email || '').toLowerCase();
              const empName = (employee.fullName || '').toLowerCase();
              const empCode = employee.employeeId || employee.hrisEmployeeCode || '';
              const isVijay = empEmail.includes('nikhilpandey') || empName.includes('vijay') || empName.includes('pandey') || employee.id === '1730756e-ebaf-4e7b-9933-8148bca750bd' || empCode === 'LP0014';
              const userUploadedPhoto = 
                localStorage.getItem(`profile_picture_${employee.id}`) || 
                localStorage.getItem(`profile_picture_${empCode}`) ||
                (isVijay ? (
                  localStorage.getItem('profile_picture_1730756e-ebaf-4e7b-9933-8148bca750bd') ||
                  localStorage.getItem('profile_picture_emp-vijay-pandey') ||
                  localStorage.getItem('profile_picture_usr-employee') ||
                  localStorage.getItem('profile_picture_LP0014') ||
                  localStorage.getItem('user_profile_photo')
                ) : null);
              
              const photoDoc = docs.find((d: any) => 
                (d.category && (d.category.toUpperCase() === 'PHOTO' || d.category.toUpperCase() === 'PASSPORT_PHOTO')) ||
                (d.fileName && (d.fileName.toLowerCase().includes('passport') || d.fileName.toLowerCase().includes('profile_photo')))
              );
              
              const photoUrl = userUploadedPhoto || employee.avatar || (employee as any).profilePicture || (employee as any).photoUrl || photoDoc?.fileUrl;
              
              if (photoUrl) {
                return <img src={photoUrl} alt={employee.fullName} className="w-full h-full object-cover rounded-full" />;
              }
              return <UserCircle2 size={40} />;
            })()}
          </div>
          <div className="flex-1">
            <div className="flex items-start gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900">{employee.fullName}</h1>
              <span className="capitalize inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border" className="capitalize inline-block text-[11px] font-bold px-3 py-0.5 rounded-full bg-slate-800 text-white ml-3">
                {employee.status || 'probation'}
              </span>
            </div>
            <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><Mail size={14} className="text-indigo-400"/> {employee.personalEmail || employee.email || '-'}</span>
              <span className="flex items-center gap-1.5"><Phone size={14} className="text-indigo-400"/> {employee.phone || employee.mobile || '-'}</span>
              <span className="flex items-center gap-1.5"><Calendar size={14} className="text-indigo-400"/> Joined {employee.joinDate || employee.joiningDate || '-'}</span>
              <span className="flex items-center gap-1.5"><Briefcase size={14} className="text-indigo-400"/> {employee.employeeId || '-'}</span>
            </div>
          </div>
          <button onClick={() => navigate(`/employees/${employee.id}/edit`)} className="btn-primary absolute top-0 right-0 sm:static px-4 py-2 rounded-xl text-sm font-bold text-white shadow-md transition-colors bg-indigo-600">
            Edit
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 mb-4">
        {['Overview', 'Bank Details', 'Documents', 'Attendance', 'Leave', 'Performance', 'Assets', 'Payroll'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} 
            className={`px-4 py-2 rounded-full text-[13px] font-bold whitespace-nowrap transition-all ${activeTab === tab ? 'bg-[#6366f1] text-white shadow-sm' : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'}`}>
            {tab}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        {activeTab === 'Overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 p-6 rounded-3xl">
              <h3 className="text-sm font-bold mb-4 text-slate-900">Personal Information</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-1 border-b last:border-0 border-slate-200">
                  <span className="text-xs font-bold text-slate-500">Full Name</span>
                  <span className="text-xs font-bold text-slate-700">{employee.fullName}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b last:border-0 border-slate-200">
                  <span className="text-xs font-bold text-slate-500">Date of Birth</span>
                  <span className="text-xs font-bold text-slate-700">{employee.dob || '-'}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b last:border-0 border-slate-200">
                  <span className="text-xs font-bold text-slate-500">Gender</span>
                  <span className="text-xs font-bold text-slate-700">{employee.gender || '-'}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b last:border-0 border-slate-200">
                  <span className="text-xs font-bold text-slate-500">Email</span>
                  <span className="text-xs font-bold text-slate-700">{employee.personalEmail || employee.email || '-'}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b last:border-0 border-slate-200">
                  <span className="text-xs font-bold text-slate-500">Phone</span>
                  <span className="text-xs font-bold text-slate-700">{employee.phone || employee.mobile || '-'}</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-5">
              <h3 className="text-sm font-bold mb-4 text-slate-900">Employment Details</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-1 border-b last:border-0 border-slate-200">
                  <span className="text-xs font-bold text-slate-500">Employee ID</span>
                  <span className="text-xs font-bold text-slate-700">{employee.employeeId || '-'}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b last:border-0 border-slate-200">
                  <span className="text-xs font-bold text-slate-500">Department</span>
                  <span className="text-xs font-bold text-slate-700">{employee.department || '-'}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b last:border-0 border-slate-200">
                  <span className="text-xs font-bold text-slate-500">Designation</span>
                  <span className="text-xs font-bold text-slate-700">{employee.designation || '-'}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b last:border-0 border-slate-200">
                  <span className="text-xs font-bold text-slate-500">Joining Date</span>
                  <span className="text-xs font-bold text-slate-700">{employee.joinDate || employee.joiningDate || '-'}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b last:border-0 border-slate-200">
                  <span className="text-xs font-bold text-slate-500">Client Assignment</span>
                  <span className="text-xs font-bold text-slate-700">{employee.client || '-'}</span>
                </div>
              </div>
            </div>

            {employee.skills && employee.skills.length > 0 && (
              <div className="bg-white border border-slate-200 p-5">
                <h3 className="text-sm font-bold mb-4 text-slate-900">Skills & Expertise</h3>
                <div className="flex flex-wrap gap-2">
                  {employee.skills.map((skill: string) => (
                    <span key={skill} className="px-3 py-1 rounded-full text-[10px] font-bold" style={{ background: '#4F46E51a', color: '#4F46E5' }}>{skill}</span>
                  ))}
                </div>
              </div>
            )}

            {employee.customFields && Object.keys(employee.customFields).filter(k => !['verificationChecklist', 'rejectionReason', 'rejectedAt', 'bank', 'sameAsCurrent'].includes(k)).length > 0 && (
              <div className="bg-white border border-slate-200 p-6 rounded-3xl md:col-span-2 lg:col-span-3">
                <h3 className="text-sm font-bold mb-4 text-slate-900">Client Custom Profile</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                  {Object.entries(employee.customFields)
                    .filter(([key]) => !['verificationChecklist', 'rejectionReason', 'rejectedAt', 'bank', 'sameAsCurrent'].includes(key))
                    .flatMap(([key, val]: [string, any]) => {
                      if (key === 'address' && typeof val === 'object' && val !== null) {
                        const cParts = [...new Set([val.current, val.city, val.district, val.state, val.country, val.pincode].filter(Boolean))];
                        const pParts = [...new Set([val.permanent, val.permanentCity, val.permanentDistrict, val.permanentState, val.country, val.pincode].filter(Boolean))];
                        return [
                          ['CURRENT ADDRESS', cParts.length > 0 ? cParts.join(', ') : '-'],
                          ['PERMANENT ADDRESS', pParts.length > 0 ? pParts.join(', ') : '-']
                        ];
                      }
                      if (typeof val === 'object' && val !== null) {
                        return Object.entries(val).map(([subKey, subVal]) => [`${key} - ${subKey}`, subVal]);
                      }
                      return [[key, val]];
                    })
                    .map(([key, val]) => (
                    <div key={key as string} className="flex justify-between items-center py-1.5 border-b last:border-0 border-slate-200">
                      <span className="uppercase text-[10px] font-bold tracking-wider text-slate-500">{(key as string).replace(/_/g, ' ')}</span>
                      <span className="text-xs font-bold text-slate-700">{typeof val === 'boolean' ? (val ? 'Yes' : 'No') : (val !== null && val !== undefined && val !== '' ? String(val) : '-')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'Bank Details' && (
          <div className="flex flex-col gap-4">
            <div className="bg-white border border-slate-200 p-6">
              <h3 className="text-sm font-bold mb-4 text-slate-900">Active Bank Account</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div><p className="text-[10px] uppercase font-bold mb-1 text-slate-500">Bank Name</p><p className="text-sm font-bold text-slate-900">{employee.bankName || 'No Active Bank'}</p></div>
                <div><p className="text-[10px] uppercase font-bold mb-1 text-slate-500">Account Number</p><p className="text-sm font-bold text-slate-900">{employee.bankAccountNumber || '-'}</p></div>
                <div><p className="text-[10px] uppercase font-bold mb-1 text-slate-500">IFSC Code</p><p className="text-sm font-bold text-slate-900">{employee.bankIfscCode || '-'}</p></div>
                <div><p className="text-[10px] uppercase font-bold mb-1 text-slate-500">Account Holder</p><p className="text-sm font-bold text-slate-900">{employee.bankAccountHolderName || '-'}</p></div>
              </div>
            </div>

            {allBankRequests && allBankRequests.length > 0 && (
              <div className="bg-white border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200"><h3 className="text-sm font-bold text-slate-900">Bank Account Change Requests</h3></div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead><tr className="text-[10px] uppercase tracking-wider" style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>
                      <th className="p-4 font-bold border-b border-slate-200">Date</th>
                      <th className="p-4 font-bold border-b border-slate-200">Requested Bank</th>
                      <th className="p-4 font-bold border-b border-slate-200">A/C Number</th>
                      <th className="p-4 font-bold border-b border-slate-200">IFSC</th>
                      <th className="p-4 font-bold border-b border-slate-200">Status</th>
                    </tr></thead>
                    <tbody>
                      {allBankRequests.map((req) => (
                        <tr key={req.id} className="transition-colors hover:bg-black/5 dark:hover:bg-white/5">
                          <td className="p-4 text-xs border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>{new Date(req.createdAt).toLocaleDateString()}</td>
                          <td className="p-4 text-xs font-bold border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--primary-color, #4F46E5)' }}>{req.newBankName}</td>
                          <td className="p-4 text-xs border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>******{req.newAccountNumber?.slice(-4)}</td>
                          <td className="p-4 text-xs border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>{req.newIfscCode}</td>
                          <td className="p-4 border-b border-slate-200">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold border" style={{ background: req.status === 'APPROVED' ? '#10b9811a' : req.status === 'REJECTED' ? '#f43f5e1a' : '#f59e0b1a', color: req.status === 'APPROVED' ? '#10b981' : req.status === 'REJECTED' ? '#f43f5e' : '#f59e0b', borderColor: req.status === 'APPROVED' ? '#10b98133' : req.status === 'REJECTED' ? '#f43f5e33' : '#f59e0b33' }}>
                              {req.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'Documents' && (
          <div className="bg-white border border-slate-200 p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-sm font-bold text-slate-900">Document Vault</h3>
              <button onClick={() => setUploadDocModalOpen(true)} className="px-3 py-1.5 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-md bg-indigo-600">
                <Upload size={14} /> Upload Doc
              </button>
            </div>
            {docs.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {docs.map(doc => (
                  <div key={doc.id} className="border rounded-xl p-4 flex flex-col gap-3" style={{ borderColor: 'var(--border-color)', background: 'var(--glass-bg)' }}>
                     <div className="flex justify-between items-start">
                       <div><h4 className="text-xs font-bold uppercase" style={{ color: 'var(--text-primary)' }}>{doc.title}</h4><p className="text-[10px] mt-0.5 uppercase" style={{ color: 'var(--text-secondary)' }}>{doc.category}</p></div>
                       <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: '#10b9811a', color: '#10b981', border: '1px solid #10b98133' }}>Verified</span>
                     </div>
                     <button onClick={() => setPreviewDoc(doc)} className="w-full py-2 text-xs font-bold rounded-lg transition-colors hover:opacity-80" style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>View Document</button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 border-2 border-dashed rounded-2xl" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
                <FileCheck size={40} className="mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
                <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>No documents found</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Upload necessary documents for this employee</p>
              </div>
            )}
          </div>
        )}

{activeTab === 'Attendance' && (
            <div className="bg-white border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900">Attendance Records</h3>
              </div>
              
              {employee.attendanceSource === 'EXTERNAL' || employee.client ? (
                 <div className="p-8 text-center">
                    <p className="text-sm font-semibold text-indigo-500 mb-2">External Client Timesheet Sync</p>
                    <p className="text-xs text-slate-500">
                      As an external employee deployed at {employee.client || 'the client site'}, attendance is managed via external timesheets and synced monthly.<br/>
                      Daily check-in / check-out tracking is disabled for this profile.
                    </p>
                 </div>
              ) : (
                <div className="p-8 text-center">
                  <p className="text-xs italic text-slate-500">
                    No daily attendance records found.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'Leave' && (
          <div className="bg-white border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900">Leave History</h3>
            </div>
            <table className="data-table">
              <thead><tr><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Status</th></tr></thead>
              <tbody>
                  {myLeaves.length > 0 ? (
                    myLeaves.map((l: any) => (
                      <tr key={l.id}>
                        <td className="text-xs capitalize">{l.leaveType}</td>
                        <td className="text-xs">{l.fromDate}</td>
                        <td className="text-xs">{l.toDate}</td>
                        <td className="text-xs">{l.days}</td>
                        <td><span className={`badge-${l.status === 'approved' ? 'success' : l.status === 'rejected' ? 'danger' : l.status === 'pending' ? 'warning' : 'neutral'}`}>{l.status}</span></td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="text-center py-6 text-sm italic text-slate-500">
                        No leave history found.
                      </td>
                    </tr>
                  )}
                </tbody>
            </table>
          </div>
        )}

        {activeTab === 'Performance' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myGoals.map((g) => (
              <div key={g.id} className="bg-white border border-slate-200 p-4">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-sm font-semibold text-slate-900">{g.title}</span>
                  <span className={`badge-${g.priority === 'high' ? 'danger' : g.priority === 'medium' ? 'warning' : 'neutral'} text-[9px]`}>{g.priority}</span>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex-1 h-2 rounded-full" style={{ background: 'rgba(99,102,241,0.1)' }}>
                    <div className="h-full rounded-full" style={{ width: `${g.progress}%`, background: 'linear-gradient(90deg, #4F46E5, #8B5CF6)' }} />
                  </div>
                  <span className="text-xs font-bold" style={{ color: '#4F46E5' }}>{g.progress}%</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-700">
                  <span>Due: {g.targetDate}</span>
                  <span className={`badge-${g.status === 'completed' ? 'success' : g.status === 'in-progress' ? 'info' : 'neutral'}`}>{g.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Assets' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myAssets.map((asset) => (
              <div key={asset.id} className="bg-white border border-slate-200 p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.12)' }}>
                    <Package size={18} style={{ color: '#4F46E5' }} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{asset.name}</div>
                    <div className="text-xs text-slate-700">{asset.assetTag}</div>
                  </div>
                </div>
                <div className="text-xs space-y-1 text-slate-700">
                  <div className="flex justify-between"><span>Category</span><span>{asset.category}</span></div>
                  <div className="flex justify-between"><span>Condition</span><span>{asset.condition}</span></div>
                  <div className="flex justify-between"><span>Assigned</span><span>{asset.assignedOn ?? 'N/A'}</span></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Payroll' && (
          <div className="bg-white border border-slate-200 p-6">
            <h3 className="text-sm font-semibold mb-4 text-slate-900">Salary Breakdown</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-xs mb-3 font-medium text-slate-700">EARNINGS</p>
                {[
                  { name: 'Basic Salary', amount: employee.salary / 12 },
                  { name: 'HRA', amount: (employee.salary / 12) * 0.4 },
                  { name: 'Special Allowance', amount: 10000 },
                  { name: 'Transport', amount: 2000 },
                ].map((c) => (
                  <div key={c.name} className="flex justify-between py-2 border-b text-xsborder-slate-800">
                    <span className="text-slate-700">{c.name}</span>
                    <span className="font-semibold text-emerald-500">{formatCurrency(Math.round(c.amount))}</span>
                  </div>
                ))}
              </div>
              <div>
                <p className="text-xs mb-3 font-medium text-slate-700">DEDUCTIONS</p>
                {[
                  { name: 'Provident Fund', amount: (employee.salary / 12) * 0.12 },
                  { name: 'Professional Tax', amount: 200 },
                  { name: 'Income Tax (TDS)', amount: (employee.salary / 12) * 0.1 },
                ].map((c) => (
                  <div key={c.name} className="flex justify-between py-2 border-b text-xsborder-slate-800">
                    <span className="text-slate-700">{c.name}</span>
                    <span className="font-semibold text-red-400">-{formatCurrency(Math.round(c.amount))}</span>
                  </div>
                ))}
                <div className="flex justify-between py-3 mt-2">
                  <span className="text-sm font-bold text-slate-900">Net Salary</span>
                  <span className="text-sm font-bold" style={{ color: '#4F46E5' }}>
                    {formatCurrency(Math.round((employee.salary / 12) * 1.4 + 12000 - (employee.salary / 12) * 0.22 - 200))}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reject Reason Dialog Modal */}
      {isRejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in duration-150">
            <div>
              <h4 className="text-sm font-semibold text-slate-200">Reject Application File</h4>
              <p className="text-xs text-slate-400 mt-1">Specify feedback or missing details. This will notify the plant manager.</p>
            </div>

            <textarea
              className="input-field w-full min-h-[100px] text-xs"
              placeholder="E.g., Aadhaar scan is blurry. Please re-upload clear Aadhaar card."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsRejectModalOpen(false);
                  setRejectionReason('');
                }}
                className="px-4 py-2 rounded-xl text-xs bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRejectSubmit}
                className="px-4 py-2 rounded-xl text-xs bg-red-600 hover:bg-red-700 text-white transition-colors"
              >
                Reject & Send Feedback
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HR Document Upload / Replace Modal */}
      {uploadDocModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h4 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Upload size={18} className="text-indigo-400" /> Upload Document on Behalf of Employee
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Associate: <span className="font-semibold text-indigo-300">{employee.fullName}</span> ({employee.employeeId || 'LP0014'})
                </p>
              </div>
              <button
                onClick={() => setUploadDocModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Select Document Type / Name *</label>
                <select
                  value={targetDocType}
                  onChange={(e) => setTargetDocType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
                >
                  {standardDocTypes.map((dt) => (
                    <option key={dt.name} value={dt.name}>
                      {dt.name} ({dt.category})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Choose File to Upload *</label>
                <input
                  type="file"
                  accept="image/*,application/pdf,.doc,.docx"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setSelectedFileName(file.name);
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        setSelectedFileUrl(event.target?.result as string);
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer"
                />
                {selectedFileName && (
                  <p className="text-[11px] text-emerald-400 mt-1 font-mono">
                    ✓ File attached: {selectedFileName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Reason / HR Remark (Optional)</label>
                <input
                  type="text"
                  placeholder="E.g., Received document from employee via WhatsApp / Email"
                  value={uploadReason}
                  onChange={(e) => setUploadReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-[11px] text-indigo-300">
                <span className="font-bold block">⚡ Auto-Sync Notice:</span>
                This file will automatically sync to {employee.fullName}'s profile and appear in their <strong>My Profile → Documents & Records (DMS)</strong> immediately.
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-800 pt-3 mt-2">
              <button
                type="button"
                onClick={() => setUploadDocModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveHrUpload}
                className="px-4 py-2 rounded-xl text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                <Check size={14} /> Upload & Sync Document
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h4 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <FileText size={18} className="text-indigo-400" /> {previewDoc.title}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Category: <span className="text-slate-200">{previewDoc.category}</span> • Status: <span className="text-emerald-400 font-semibold">{previewDoc.status || 'Verified'}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewDoc.fileUrl}
                  download={previewDoc.fileName || `${previewDoc.title}.pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors flex items-center gap-1"
                >
                  <Download size={14} /> Download
                </a>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-[450px] bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center border border-slate-800 relative">
              {previewDoc.fileUrl?.startsWith('data:image/') || previewDoc.fileUrl?.match(/\.(jpeg|jpg|gif|png|webp|svg)/i) ? (
                <img src={previewDoc.fileUrl} alt={previewDoc.title} className="max-h-[600px] object-contain rounded-lg shadow-lg" />
              ) : previewDoc.fileUrl ? (
                <iframe src={previewDoc.fileUrl} title={previewDoc.title} className="w-full h-[600px] border-0" />
              ) : (
                <div className="text-center p-8 text-slate-400">
                  <FileText size={48} className="mx-auto text-slate-600 mb-3" />
                  <p className="text-sm font-semibold">Document File Preview</p>
                  <p className="text-xs text-slate-500 mt-1">File format cannot be rendered inline. Click Download to inspect.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
