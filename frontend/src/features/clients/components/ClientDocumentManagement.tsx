import React, { useState, useEffect } from 'react';
import { 
  FileText, Search, Plus, Download, Trash2, Eye, EyeOff, File, FileCheck, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useClientDocumentStore, ClientDocument } from '@/stores/clientDocumentStore';
import { useAuthStore } from '@/stores/authStore';

export const ClientDocumentManagement = ({ clientId }: { clientId: string }) => {
  const { documents, loading, fetchDocuments, uploadDocument, deleteDocument, error } = useClientDocumentStore();
  const { token } = useAuthStore();

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [docName, setDocName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [docDate, setDocDate] = useState('');
  const [expDate, setExpDate] = useState('');
  const [uploading, setUploading] = useState(false);

  const categories = [
    'Agreement & Contract',
    'Compliance & Legal',
    'Commercial Documents',
    'Client Policies & Guidelines',
    'Client Onboarding Documents / Templates',
    'Other Documents'
  ];

  useEffect(() => {
    fetchDocuments(clientId);
  }, [clientId, fetchDocuments]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !docName || !category) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', docName);
    formData.append('category', category);
    formData.append('description', description);
    if (docDate) formData.append('documentDate', docDate);
    if (expDate) formData.append('expiryDate', expDate);

    try {
      await uploadDocument(clientId, formData);
      setShowUploadModal(false);
      setFile(null); setDocName(''); setCategory(''); setDescription(''); setDocDate(''); setExpDate('');
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId: string) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      await deleteDocument(clientId, docId);
    }
  };

  const filteredDocs = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase()) || doc.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory ? doc.category === selectedCategory : true;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="rounded-2xl p-6" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(79,70,229,0.1)' }}>
            <FileText size={15} style={{ color: '#4F46E5' }} />
          </div>
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Client Documents</h2>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search documents..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            />
          </div>
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded-xl text-sm border focus:outline-none"
            style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors hover:bg-indigo-600"
            style={{ background: '#4F46E5' }}
          >
            <Plus size={16} /> Upload Document
          </button>
        </div>
      </div>

      {loading && documents.length === 0 ? (
        <div className="py-10 text-center text-sm text-gray-500">Loading documents...</div>
      ) : documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed rounded-xl" style={{ borderColor: 'var(--border-color)' }}>
          <File size={48} style={{ color: 'var(--text-secondary)', opacity: 0.3 }} />
          <h3 className="mt-4 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>No Client Documents Found</h3>
          <p className="text-xs mt-1 max-w-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
            Keep all client-specific contracts, MSAs, and compliance files centralized here.
          </p>
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors"
          >
            <Plus size={14} /> Upload First Document
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b text-xs font-semibold uppercase tracking-wider" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                <th className="pb-3 px-4">Document Name</th>
                <th className="pb-3 px-4">Category</th>
                <th className="pb-3 px-4">Uploaded By</th>
                <th className="pb-3 px-4">Expiry Date</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {filteredDocs.map(doc => {
                const isExpired = doc.expiryDate && new Date(doc.expiryDate) < new Date();
                const statusColor = isExpired ? 'bg-red-50 text-red-600 border-red-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200';
                return (
                  <React.Fragment key={doc.id}>
                    <tr className="border-b last:border-0 hover:bg-black/5 transition-colors" style={{ borderColor: 'var(--border-color)' }}>
                      <td className="py-4 px-4 font-medium" style={{ color: 'var(--text-primary)' }}>
                        <div className="flex items-center gap-3">
                          <FileText size={16} className="text-indigo-500" />
                          <div>
                            <div>{doc.name}</div>
                            {doc.description && <div className="text-[10px] font-normal opacity-60 mt-0.5">{doc.description}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4" style={{ color: 'var(--text-secondary)' }}>
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-medium bg-gray-100 text-gray-700 border">
                          {doc.category}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {doc.uploadedBy ? (doc.uploadedBy.employee ? `${doc.uploadedBy.employee.firstName} ${doc.uploadedBy.employee.lastName}` : doc.uploadedBy.email) : 'System'}<br/>
                        <span className="opacity-60">{new Date(doc.createdAt).toLocaleDateString()}</span>
                      </td>
                      <td className="py-4 px-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {doc.expiryDate ? new Date(doc.expiryDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${statusColor}`}>
                          {isExpired ? 'Expired' : 'Active'}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => setPreviewDoc(previewDoc === doc.fileUrl ? null : doc.fileUrl)} className="p-1.5 hover:bg-black/5 rounded-lg text-indigo-500" title="Preview">
                            {previewDoc === doc.fileUrl ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                          <a href={`/api/clients/agreement/${doc.fileUrl}?token=${token}&download=true`} download className="p-1.5 hover:bg-black/5 rounded-lg text-emerald-500" title="Download">
                            <Download size={16} />
                          </a>
                          <button onClick={() => handleDelete(doc.id)} className="p-1.5 hover:bg-black/5 rounded-lg text-red-500" title="Delete">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {previewDoc === doc.fileUrl && (
                      <tr>
                        <td colSpan={6} className="p-4 bg-black/5">
                          <div className="w-full h-[500px] rounded-xl overflow-hidden border bg-white flex items-center justify-center">
                            {doc.fileUrl.match(/.(jpg|jpeg|png|gif)$/i) ? (
                              <img src={`/api/clients/agreement/${doc.fileUrl}?token=${token}`} className="max-w-full max-h-full object-contain" alt="Preview" />
                            ) : doc.fileUrl.match(/.pdf$/i) ? (
                              <iframe src={`/api/clients/agreement/${doc.fileUrl}?token=${token}#view=FitH`} className="w-full h-full border-0" />
                            ) : (
                              <div className="text-center text-gray-500">
                                <FileText className="w-12 h-12 mx-auto mb-2 opacity-30" />
                                <p className="text-sm">Preview not available for this file type.</p>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg rounded-2xl shadow-2xl flex flex-col bg-white overflow-hidden max-h-[90vh]"
              style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
            >
              <div className="flex justify-between items-center px-6 py-4 border-b shrink-0" style={{ borderColor: 'var(--border-color)' }}>
                <h3 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <FileCheck size={18} className="text-indigo-500" /> Upload Client Document
                </h3>
                <button onClick={() => setShowUploadModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
              </div>

              {error && (
                <div className="mx-6 mt-4 p-3 bg-red-50 text-red-600 border border-red-200 rounded-xl text-xs flex items-center gap-2 shrink-0">
                  <AlertCircle size={14} /> {error}
                </div>
              )}

              <form onSubmit={handleUpload} className="flex flex-col">
                <div className="space-y-4 px-6 py-4 overflow-y-auto max-h-[70vh]">
                  <div>
                    <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Document Name *</label>
                    <input type="text" required value={docName} onChange={e => setDocName(e.target.value)} className="w-full px-3 py-2 rounded-xl text-sm border focus:ring-2 focus:ring-indigo-500" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} placeholder="e.g. Master Service Agreement 2024" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Category *</label>
                    <select required value={category} onChange={e => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl text-sm border focus:ring-2 focus:ring-indigo-500" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                      <option value="">Select Category</option>
                      {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Description</label>
                    <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-xl text-sm border focus:ring-2 focus:ring-indigo-500" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} rows={2} placeholder="Optional notes..."></textarea>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Document Date</label>
                      <input type="date" value={docDate} onChange={e => setDocDate(e.target.value)} className="w-full px-3 py-2 rounded-xl text-sm border" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Expiry Date</label>
                      <input type="date" value={expDate} onChange={e => setExpDate(e.target.value)} className="w-full px-3 py-2 rounded-xl text-sm border" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>File Attachment *</label>
                    <input type="file" required onChange={e => setFile(e.target.files?.[0] || null)} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100" />
                  </div>
                </div>
                
                <div className="px-6 py-4 flex justify-end gap-3 border-t bg-white shrink-0" style={{ borderColor: 'var(--border-color)' }}>
                  <button type="button" onClick={() => setShowUploadModal(false)} className="px-4 py-2 rounded-xl text-sm font-semibold border" style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>Cancel</button>
                  <button type="submit" disabled={uploading} className="px-5 py-2 rounded-xl text-sm font-semibold text-white flex items-center gap-2" style={{ background: '#4F46E5', opacity: uploading ? 0.7 : 1 }}>
                    {uploading ? 'Uploading...' : 'Save Document'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
