import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit3, Save, Eye, Layers, Settings, FileText, ArrowUp, ArrowDown } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { formBuilderService } from '@/services/formBuilderService';
import type { FormField, DocumentRequirement, FieldType } from '../../types/common';
import DynamicForm from './DynamicForm';
import { useForm } from 'react-hook-form';

interface FormSchemaEditorProps {
  clientId: string;
  onSaveSuccess?: () => void;
}

const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: 'text', label: 'Text Input' },
  { value: 'number', label: 'Number Input' },
  { value: 'email', label: 'Email Input' },
  { value: 'phone', label: 'Phone Number' },
  { value: 'dropdown', label: 'Dropdown Select' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Single Checkbox' },
  { value: 'date', label: 'Date Picker' },
  { value: 'textarea', label: 'Text Area' },
];

const STANDARD_DOCS = ['aadhaar', 'pan', 'bank_passbook', 'photo', 'signature'];

export default function FormSchemaEditor({ clientId, onSaveSuccess }: FormSchemaEditorProps) {
  const { addToast } = useUIStore();
  const [fields, setFields] = useState<FormField[]>([]);
  const [docs, setDocs] = useState<DocumentRequirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'fields' | 'docs' | 'preview'>('fields');

  // Field Edit Form Modal State
  const [editingField, setEditingField] = useState<Partial<FormField> | null>(null);
  const [isFieldModalOpen, setIsFieldModalOpen] = useState(false);

  // New field placeholder option input
  const [newOptionLabel, setNewOptionLabel] = useState('');
  const [newOptionValue, setNewOptionValue] = useState('');

  // Fetch schema and document configuration
  useEffect(() => {
    async function loadConfig() {
      try {
        setLoading(true);
        const schema = await formBuilderService.getSchema(clientId);
        const docConfig = await formBuilderService.getDocumentConfig(clientId);
        setFields(schema.fields || []);
        setDocs(docConfig.requirements || []);
      } catch (err) {
        addToast({ title: 'Error loading configuration', description: 'Could not fetch client form settings.', variant: 'error' });
      } finally {
        setLoading(false);
      }
    }
    loadConfig();
  }, [clientId]);

  // Handle saving to mock DB
  const handleSaveAll = async () => {
    try {
      setSaving(true);
      await formBuilderService.saveSchema(clientId, fields);
      await formBuilderService.saveDocumentConfig(clientId, docs);
      addToast({ title: 'Configuration Saved!', description: 'Custom employee form and doc requirements updated.', variant: 'success' });
      if (onSaveSuccess) onSaveSuccess();
    } catch (err) {
      addToast({ title: 'Error saving config', description: 'An error occurred while saving the schema.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // Reordering helpers
  const moveField = (index: number, direction: 'up' | 'down') => {
    const newFields = [...fields];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= fields.length) return;

    // Swap fields
    const temp = newFields[index];
    newFields[index] = newFields[targetIndex];
    newFields[targetIndex] = temp;

    // Re-assign orders
    newFields.forEach((f, idx) => {
      f.order = idx + 1;
    });

    setFields(newFields);
  };

  // Open modal to add or edit a field
  const handleOpenFieldModal = (field?: FormField) => {
    if (field) {
      setEditingField({ ...field });
    } else {
      setEditingField({
        id: `field-${Math.random().toString(36).slice(2, 9)}`,
        name: '',
        label: '',
        type: 'text',
        required: false,
        placeholder: '',
        options: [],
        validationHint: '',
        order: fields.length + 1,
      });
    }
    setIsFieldModalOpen(true);
  };

  // Save changes to a single field inside our local state list
  const handleSaveFieldFromModal = () => {
    if (!editingField || !editingField.label || !editingField.name) {
      addToast({ title: 'Validation error', description: 'Label and Field Name are required.', variant: 'error' });
      return;
    }

    const fieldToSave = editingField as FormField;
    const exists = fields.some((f) => f.id === fieldToSave.id);

    if (exists) {
      setFields(fields.map((f) => (f.id === fieldToSave.id ? fieldToSave : f)));
    } else {
      setFields([...fields, fieldToSave]);
    }

    setIsFieldModalOpen(false);
    setEditingField(null);
  };

  const handleDeleteField = (id: string) => {
    const updated = fields.filter((f) => f.id !== id);
    updated.forEach((f, idx) => {
      f.order = idx + 1;
    });
    setFields(updated);
  };

  // Document requirement additions/removals
  const handleAddDocRequirement = () => {
    const newDoc: DocumentRequirement = {
      key: `custom_doc_${Math.random().toString(36).slice(2, 7)}`,
      label: 'New Document Requirement',
      required: true,
      allowedTypes: ['pdf', 'jpg', 'png'],
      maxSizeMb: 2,
    };
    setDocs([...docs, newDoc]);
  };

  const handleUpdateDocField = (key: string, value: Partial<DocumentRequirement>) => {
    setDocs(docs.map((d) => (d.key === key ? { ...d, ...value } : d)));
  };

  const handleDeleteDocRequirement = (key: string) => {
    setDocs(docs.filter((d) => d.key !== key));
  };

  // Preview form hook context
  const previewForm = useForm({
    defaultValues: {
      customFields: {},
    },
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mr-3" />
        Loading Configurator...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Configuration Header Panel */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl glass-card bg-slate-900/40">
        <div className="flex gap-2 p-1 rounded-xl bg-slate-950 w-fit">
          <button
            onClick={() => setActiveTab('fields')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'fields' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers size={13} /> Employee Fields ({fields.length})
          </button>
          <button
            onClick={() => setActiveTab('docs')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'docs' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText size={13} /> Required Documents ({docs.length})
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'preview' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye size={13} /> Live Preview Form
          </button>
        </div>

        <button
          onClick={handleSaveAll}
          disabled={saving}
          className="flex items-center gap-2 btn-primary px-4 py-2 text-xs"
        >
          <Save size={14} />
          {saving ? 'Saving...' : 'Save Configuration'}
        </button>
      </div>

      {/* Editor Content Area */}
      <div>
        {activeTab === 'fields' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-200">Custom Fields Palette</h3>
                <p className="text-xs text-slate-400">Add dynamic fields that will render on this client's employee form</p>
              </div>
              <button
                onClick={() => handleOpenFieldModal()}
                className="flex items-center gap-1.5 btn-primary text-xs px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
              >
                <Plus size={14} /> Add Form Field
              </button>
            </div>

            {fields.length === 0 ? (
              <div className="text-center py-12 rounded-2xl border-2 border-dashed border-slate-700 glass-card">
                <p className="text-sm text-slate-400">No custom fields configured for this client.</p>
                <p className="text-xs text-slate-500 mt-1">Standard employee details (Name, Contact, Department) are already collected.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {fields.map((field, idx) => (
                  <div
                    key={field.id}
                    className="flex items-center justify-between p-4 rounded-xl border border-slate-800 glass-card bg-slate-900/20 hover:border-slate-700 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col gap-0.5">
                        <button
                          disabled={idx === 0}
                          onClick={() => moveField(idx, 'up')}
                          className="p-0.5 rounded text-slate-500 hover:text-slate-300 disabled:opacity-30"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          disabled={idx === fields.length - 1}
                          onClick={() => moveField(idx, 'down')}
                          className="p-0.5 rounded text-slate-500 hover:text-slate-300 disabled:opacity-30"
                        >
                          <ArrowDown size={12} />
                        </button>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-200">{field.label}</span>
                          {field.required && (
                            <span className="text-[9px] font-semibold bg-red-950/60 text-red-400 px-1.5 py-0.5 rounded-full border border-red-900/30">
                              Required
                            </span>
                          )}
                          <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-1.5 py-0.5 rounded">
                            {field.type}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                          Key: {field.name} {field.placeholder ? `· Placeholder: "${field.placeholder}"` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleOpenFieldModal(field)}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                      >
                        <Edit3 size={12} />
                      </button>
                      <button
                        onClick={() => handleDeleteField(field.id)}
                        className="p-2 rounded-lg bg-red-950/40 hover:bg-red-900/40 text-red-400 transition-colors border border-red-900/30"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'docs' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-200">Onboarding Documents Configuration</h3>
                <p className="text-xs text-slate-400">Define the mandatory or optional documents that employees must upload.</p>
              </div>
              <button
                onClick={handleAddDocRequirement}
                className="flex items-center gap-1.5 btn-primary text-xs px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
              >
                <Plus size={14} /> Add Document
              </button>
            </div>

            {/* Standard Docs Notice */}
            <div className="p-4 rounded-xl border border-blue-900/30 bg-blue-950/20 text-xs text-blue-300 leading-relaxed">
              <strong>Note on Standard Documents:</strong> Aadhaar Card, PAN Card, Bank Passbook, Photo, and Signature are collected by default for all clients during Step 2 of the Employee Onboarding workflow. Define only client-specific files (e.g. EPF declarations, certifications, gate pass clearances) below.
            </div>

            {docs.length === 0 ? (
              <div className="text-center py-12 rounded-2xl border-2 border-dashed border-slate-700 glass-card">
                <p className="text-sm text-slate-400">No additional document requirements configured.</p>
                <p className="text-xs text-slate-500 mt-1">Only the 5 default regulatory documents will be requested.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {docs.map((doc) => (
                  <div
                    key={doc.key}
                    className="p-4 rounded-xl border border-slate-800 glass-card bg-slate-900/30 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1">
                        <input
                          type="text"
                          value={doc.label}
                          onChange={(e) => handleUpdateDocField(doc.key, { label: e.target.value })}
                          className="bg-transparent text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500 border-b border-dashed border-slate-700 w-full pb-0.5"
                          placeholder="Document Label (e.g. Police Verification Report)"
                        />
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={doc.required}
                            onChange={(e) => handleUpdateDocField(doc.key, { required: e.target.checked })}
                            className="accent-indigo-600 rounded"
                          />
                          Mandatory
                        </label>
                        <button
                          onClick={() => handleDeleteDocRequirement(doc.key)}
                          className="p-1.5 rounded bg-red-950/40 text-red-400 border border-red-900/30 hover:bg-red-900/40 transition-colors"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Allowed Formats</label>
                        <div className="flex gap-2">
                          {['pdf', 'jpg', 'png', 'docx'].map((fmt) => {
                            const isAllowed = doc.allowedTypes.includes(fmt);
                            return (
                              <button
                                key={fmt}
                                type="button"
                                onClick={() => {
                                  const updated = isAllowed
                                    ? doc.allowedTypes.filter((t) => t !== fmt)
                                    : [...doc.allowedTypes, fmt];
                                  handleUpdateDocField(doc.key, { allowedTypes: updated });
                                }}
                                className={`px-2 py-0.5 rounded text-[10px] uppercase font-semibold border transition-all ${
                                  isAllowed
                                    ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200'
                                    : 'bg-slate-900 border-slate-700 text-slate-500'
                                }`}
                              >
                                {fmt}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Max File Size (MB)</label>
                        <select
                          value={doc.maxSizeMb}
                          onChange={(e) => handleUpdateDocField(doc.key, { maxSizeMb: Number(e.target.value) })}
                          className="bg-slate-950 border border-slate-700 rounded text-xs px-2 py-1 text-slate-300"
                        >
                          <option value="1">1 MB</option>
                          <option value="2">2 MB</option>
                          <option value="5">5 MB</option>
                          <option value="10">10 MB</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'preview' && (
          <div className="glass-card p-6 rounded-2xl border border-slate-800 bg-slate-900/10">
            <div className="border-b border-slate-800 pb-3 mb-6">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Form Live Preview</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">This represents the client-specific section of the onboarding process.</p>
            </div>
            <DynamicForm
              fields={fields}
              register={previewForm.register}
              errors={previewForm.formState.errors}
            />
          </div>
        )}
      </div>

      {/* Field Editor Dialog Modal */}
      {isFieldModalOpen && editingField && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in duration-150">
            <div>
              <h4 className="text-sm font-semibold text-slate-200">
                {fields.some((f) => f.id === editingField.id) ? 'Edit Form Field' : 'Add Form Field'}
              </h4>
              <p className="text-xs text-slate-400">Configure parameters for the custom input control.</p>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Field Label *</label>
                <input
                  type="text"
                  value={editingField.label || ''}
                  onChange={(e) => {
                    const label = e.target.value;
                    const name = label.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 30);
                    setEditingField({ ...editingField, label, name });
                  }}
                  placeholder="E.g., ESIC IP Number"
                  className="input-field w-full text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Field Key (Computer Safe) *</label>
                <input
                  type="text"
                  value={editingField.name || ''}
                  onChange={(e) => setEditingField({ ...editingField, name: e.target.value })}
                  placeholder="E.g., esic_number"
                  className="input-field w-full text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Field Type *</label>
                  <select
                    value={editingField.type || 'text'}
                    onChange={(e) => setEditingField({ ...editingField, type: e.target.value as FieldType })}
                    className="input-field w-full text-xs"
                  >
                    {FIELD_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-3.5">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingField.required || false}
                      onChange={(e) => setEditingField({ ...editingField, required: e.target.checked })}
                      className="accent-indigo-600 rounded"
                    />
                    Required Field
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Placeholder Text</label>
                <input
                  type="text"
                  value={editingField.placeholder || ''}
                  onChange={(e) => setEditingField({ ...editingField, placeholder: e.target.value })}
                  placeholder="E.g., Enter ESIC Number"
                  className="input-field w-full text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Validation Hint / Subtext</label>
                <input
                  type="text"
                  value={editingField.validationHint || ''}
                  onChange={(e) => setEditingField({ ...editingField, validationHint: e.target.value })}
                  placeholder="E.g., 17-digit code printed on card"
                  className="input-field w-full text-xs"
                />
              </div>

              {/* Options Builder (Dropdown, Radio, Checkbox) */}
              {['dropdown', 'radio', 'checkbox'].includes(editingField.type || '') && (
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex flex-col gap-2">
                  <label className="block text-[10px] text-slate-400 uppercase font-semibold">Options List</label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {editingField.options?.map((opt) => (
                      <span
                        key={opt.value}
                        className="text-[10px] bg-slate-900 border border-slate-800 rounded px-2 py-0.5 flex items-center gap-1 text-slate-300"
                      >
                        {opt.label} ({opt.value})
                        <button
                          type="button"
                          onClick={() => {
                            const updated = editingField.options?.filter((o) => o.value !== opt.value) || [];
                            setEditingField({ ...editingField, options: updated });
                          }}
                          className="text-red-400 hover:text-red-300 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    {(!editingField.options || editingField.options.length === 0) && (
                      <span className="text-[10px] text-slate-500 italic">No custom options added yet.</span>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Label (e.g. Yes)"
                      value={newOptionLabel}
                      onChange={(e) => setNewOptionLabel(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded text-xs px-2 py-1 flex-1 text-slate-300"
                    />
                    <input
                      type="text"
                      placeholder="Value (e.g. yes)"
                      value={newOptionValue}
                      onChange={(e) => setNewOptionValue(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded text-xs px-2 py-1 flex-1 text-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newOptionLabel || !newOptionValue) return;
                        const updated = [...(editingField.options || []), { label: newOptionLabel, value: newOptionValue }];
                        setEditingField({ ...editingField, options: updated });
                        setNewOptionLabel('');
                        setNewOptionValue('');
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs px-2.5 py-1 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-2">
              <button
                type="button"
                onClick={() => {
                  setIsFieldModalOpen(false);
                  setEditingField(null);
                }}
                className="px-4 py-2 rounded-xl text-xs bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveFieldFromModal}
                className="px-4 py-2 rounded-xl text-xs bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
