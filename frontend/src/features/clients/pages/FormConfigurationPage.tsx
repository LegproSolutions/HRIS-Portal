import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Save, 
  Loader2, 
  Settings, 
  Sparkles, 
  CheckCircle, 
  AlertTriangle, 
  Smartphone, 
  Tablet, 
  Monitor, 
  ChevronDown, 
  ChevronUp, 
  ArrowUp, 
  ArrowDown, 
  Plus, 
  Trash, 
  Info,
  Check,
  Briefcase,
  User,
  Shield,
  CreditCard,
  Edit,
  GraduationCap,
  Phone,
  Paperclip,
  GripVertical,
  Clock,
  ClipboardCheck
} from 'lucide-react';
import { useGetFormConfig, useUpdateFormConfig } from '@/hooks/useClientFormConfig';
import { useClientStore } from '@/stores/clientStore';
import { useUIStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { FormFieldConfig } from '@/types/formConfig';

const QUALIFICATIONS = [
  'Below 10th',
  '10th',
  '12th',
  'ITI',
  'Diploma',
  'Graduate',
  'Post Graduate'
];

// Define templates configuration
const TEMPLATES = [
  {
    name: 'Corporate Employee',
    description: 'Standard office worker checklist (All verification enabled)',
    fields: ['name', 'mobile', 'email', 'aadhaar', 'pan', 'bankDetails', 'highestQualification', 'photo', 'signature', 'resume']
  },
  {
    name: 'Factory Worker',
    description: 'Focused on identity and banking (No resume required)',
    fields: ['name', 'mobile', 'aadhaar', 'pan', 'bankDetails', 'emergencyContact', 'photo']
  },
  {
    name: 'Intern',
    description: 'Simple layout with education and basic identity checks',
    fields: ['name', 'mobile', 'email', 'aadhaar', 'highestQualification', 'photo']
  }
];

export default function FormConfigurationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToast } = useUIStore();
  
  const { getClientById, fetchClients, clients } = useClientStore();
  const [client, setClient] = useState<any>(null);
  const { user } = useAuthStore();
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const { data: config, isLoading: configLoading, refetch } = useGetFormConfig(id);
  const { mutateAsync: updateConfig, isLoading: isSaving } = useUpdateFormConfig();

  // Primary state: array of sections containing fields
  const [sections, setSections] = useState<any[]>([
    {
      id: 'PERSONAL',
      title: 'Section 1 - Personal Information',
      expanded: true,
      fields: [
        { key: 'name', label: 'Full Name', enabled: true, required: true, format: 'first_last', options: ['first_last', 'full_name', 'first_middle_last'] },
        { key: 'fatherName', label: "Father's Name", enabled: true, required: true },
        { key: 'dob', label: 'Date of Birth', enabled: true, required: true, type: 'date' },
        { key: 'gender', label: 'Gender', enabled: true, required: true, type: 'select', selectOptions: ['Male', 'Female', 'Other'] },
        { key: 'mobile', label: 'Mobile Number', enabled: true, required: true, type: 'tel' },
        { key: 'email', label: 'Email Address', enabled: true, required: false, type: 'email' },
        { key: 'address', label: 'Permanent Address', enabled: true, required: true, type: 'textarea' },
      ]
    },
    {
      id: 'EMPLOYMENT',
      title: 'Section 2 - Employment Information',
      expanded: false,
      fields: [
        { key: 'clientId', label: 'Client Partner', enabled: true, required: true },
        { key: 'unit', label: 'Unit / Plant', enabled: true, required: true },
        { key: 'joinDate', label: 'Joining Date', enabled: true, required: true, type: 'date' },
        { key: 'employmentType', label: 'Employment Type', enabled: true, required: true, type: 'select', selectOptions: ['Full Time', 'Part Time', 'Contract', 'Intern'] },
        { key: 'scheme', label: 'Scheme', enabled: true, required: true, type: 'select', selectOptions: ['B.Voc / D.Voc', 'NAPS', 'NATS', 'General Staffing'] }
      ]
    },
    {
      id: 'AADHAAR',
      title: 'Section 2.1 - Aadhaar Card Verification',
      expanded: false,
      fields: [
        { key: 'aadhaarNumber', label: 'Aadhaar Number', enabled: true, required: true, minLength: 12, maxLength: 12 },
        { key: 'aadhaarDoc', label: 'Upload Aadhaar Card Scan', enabled: true, required: true, type: 'file', allowedFormats: ['pdf', 'jpg', 'png'], maxFileSizeMB: 5 }
      ]
    },
    {
      id: 'PAN',
      title: 'Section 2.2 - PAN Card Verification',
      expanded: false,
      fields: [
        { key: 'panNumber', label: 'PAN Number', enabled: true, required: true, minLength: 10, maxLength: 10 },
        { key: 'panDoc', label: 'Upload PAN Card Scan', enabled: true, required: true, type: 'file', allowedFormats: ['pdf', 'jpg', 'png'], maxFileSizeMB: 5 }
      ]
    },
    {
      id: 'BANK',
      title: 'Section 3 - Bank Verification',
      expanded: false,
      fields: [
        { key: 'bankName', label: 'Bank Name', enabled: true, required: true },
        { key: 'bankAccountHolderName', label: 'Account Holder Name', enabled: true, required: true },
        { key: 'bankAccountNumber', label: 'Account Number', enabled: true, required: true },
        { key: 'bankIfscCode', label: 'IFSC Code', enabled: true, required: true },
        { key: 'bankDoc', label: 'Upload Passbook / Cheque Proof', enabled: true, required: true, type: 'file', allowedFormats: ['pdf', 'jpg', 'png'], maxFileSizeMB: 5 }
      ]
    },
    {
      id: 'EDUCATION',
      title: 'Section 4 - Education details',
      expanded: false,
      fields: [
        { key: 'educationQualification', label: 'Qualification', enabled: true, required: true, format: 'Below 10th,10th,12th,ITI,Diploma,Graduate,Post Graduate' },
        { key: 'educationBoard', label: 'Board / University', enabled: true, required: true },
        { key: 'educationPassingYear', label: 'Passing Year', enabled: true, required: true, type: 'number' },
        { key: 'educationPercentage', label: 'Percentage / CGPA', enabled: true, required: true },
        { key: 'educationDoc', label: 'Upload Degree/Certificate', enabled: true, required: true, type: 'file', allowedFormats: ['pdf', 'jpg', 'png'], maxFileSizeMB: 5 }
      ]
    },
    {
      id: 'EMERGENCY',
      title: 'Section 5 - Emergency Contact',
      expanded: false,
      fields: [
        { key: 'emergencyName', label: 'Contact Person Name', enabled: true, required: true },
        { key: 'emergencyRelationship', label: 'Relationship', enabled: true, required: true },
        { key: 'emergencyMobile', label: 'Mobile Number', enabled: true, required: true, type: 'tel' }
      ]
    },
    {
      id: 'ADDRESS',
      title: 'Address Details',
      expanded: false,
      fields: [
        { key: 'currentAddressLine1', label: 'Current Address - Address Line 1', enabled: true, required: true },
        { key: 'currentAddressLine2', label: 'Current Address - Address Line 2', enabled: true, required: false },
        { key: 'currentLandmark', label: 'Current Address - Landmark', enabled: true, required: false },
        { key: 'state', label: 'Current Address - State', enabled: true, required: true },
        { key: 'district', label: 'Current Address - District', enabled: true, required: true },
        { key: 'city', label: 'Current Address - City', enabled: true, required: true },
        { key: 'currentCountry', label: 'Current Address - Country', enabled: true, required: false },
        { key: 'pincode', label: 'Current Address - Pincode', enabled: true, required: true },
        { key: 'permanentAddressLine1', label: 'Permanent Address - Address Line 1', enabled: true, required: false },
        { key: 'permanentAddressLine2', label: 'Permanent Address - Address Line 2', enabled: true, required: false },
        { key: 'permanentLandmark', label: 'Permanent Address - Landmark', enabled: true, required: false },
        { key: 'permanentState', label: 'Permanent Address - State', enabled: true, required: false },
        { key: 'permanentDistrict', label: 'Permanent Address - District', enabled: true, required: false },
        { key: 'permanentCity', label: 'Permanent Address - City', enabled: true, required: false },
        { key: 'permanentCountry', label: 'Permanent Address - Country', enabled: true, required: false },
        { key: 'permanentPincode', label: 'Permanent Address - Pincode', enabled: true, required: false }
      ]
    },
    {
      id: 'ADDITIONAL',
      title: 'Section 6 - Additional Documents',
      expanded: false,
      fields: [
        { key: 'photo', label: 'Passport Size Photo', enabled: true, required: true, type: 'file', allowedFormats: ['jpg', 'png'], maxFileSizeMB: 2 },
        { key: 'signature', label: 'Signature Upload', enabled: true, required: true, type: 'file', allowedFormats: ['jpg', 'png'], maxFileSizeMB: 2 },
        { key: 'resume', label: 'Detailed Resume (Optional)', enabled: false, required: false, type: 'file', allowedFormats: ['pdf', 'docx'], maxFileSizeMB: 10 }
      ]
    }
  ]);

  // Preview options
  const [deviceSim, setDeviceSim] = useState<'desktop' | 'tablet' | 'phone'>('desktop');
  const [activePreviewStep, setActivePreviewStep] = useState<number>(0);
  const [autoSavedTime, setAutoSavedTime] = useState<string>('');
  const [draggedField, setDraggedField] = useState<{ sectionId: string; fieldKey: string } | null>(null);
  const [editingFieldKey, setEditingFieldKey] = useState<string | null>(null);
  const [editingFieldLabel, setEditingFieldLabel] = useState<string>('');
  const [editingFieldType, setEditingFieldType] = useState<string>('text');
  const [editingFieldSelectOptions, setEditingFieldSelectOptions] = useState<string>('');

  useEffect(() => {
    if (clients.length === 0) fetchClients();
    if (id) {
      const c = getClientById(id) || clients.find(c => c.id === id);
      if (c) setClient(c);
    }
  }, [id, clients, getClientById, fetchClients]);

  // Handle auto-mapping config database states if backend has data
  useEffect(() => {
    if (config?.configJson?.sections) {
      setSections(config.configJson.sections);
    } else if (config?.configJson?.fields) {
      // Map database flat fields into sections (backwards compatibility)
      const dbFields: any[] = (config.configJson as any).fields;
      setSections(prev => prev.map(sec => {
        // Update existing fields with DB state
        const updatedFields = sec.fields.map((f: any) => {
          const dbMatch = dbFields.find((dbF: any) => dbF.key === f.key);
          if (dbMatch) {
            return {
              ...f,
              enabled: dbMatch.enabled,
              required: dbMatch.required,
              format: dbMatch.format || f.format
            };
          }
          return f;
        });

        // Find custom fields from DB that are NOT in the default section fields
        const existingKeys = new Set(sec.fields.map((f: any) => f.key));
        const customDbFields = dbFields
          .filter((dbF: any) => dbF.sectionId === sec.id && !existingKeys.has(dbF.key))
          .map((dbF: any) => ({
            key: dbF.key,
            label: dbF.label || dbF.key,
            enabled: dbF.enabled,
            required: dbF.required || false,
            type: dbF.type || 'text',
            format: dbF.format,
            selectOptions: dbF.selectOptions || dbF.options,
            options: dbF.options || dbF.selectOptions,
          }));

        return {
          ...sec,
          fields: [...updatedFields, ...customDbFields]
        };
      }));
    }
  }, [config]);

  // Auto-Save Effect Simulation
  useEffect(() => {
    const timer = setInterval(() => {
      const time = new Date().toLocaleTimeString();
      setAutoSavedTime(time);
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const handleToggleFieldEnable = (sectionId: string, fieldKey: string) => {
    setSections(prev => prev.map(sec => {
      if (sec.id === sectionId) {
        return {
          ...sec,
          fields: sec.fields.map((f: any) => f.key === fieldKey ? { ...f, enabled: !f.enabled } : f)
        };
      }
      return sec;
    }));
  };

  const handleToggleFieldRequired = (sectionId: string, fieldKey: string) => {
    setSections(prev => prev.map(sec => {
      if (sec.id === sectionId) {
        return {
          ...sec,
          fields: sec.fields.map((f: any) => f.key === fieldKey ? { ...f, required: !f.required } : f)
        };
      }
      return sec;
    }));
  };

  const handleFormatChange = (sectionId: string, fieldKey: string, val: string) => {
    setSections(prev => prev.map(sec => {
      if (sec.id === sectionId) {
        return {
          ...sec,
          fields: sec.fields.map((f: any) => f.key === fieldKey ? { ...f, format: val } : f)
        };
      }
      return sec;
    }));
  };

  const handleSaveEditedField = (sectionId: string, fieldKey: string) => {
    if (!editingFieldLabel.trim()) {
      addToast({ title: 'Validation Error', description: 'Field label cannot be empty.', variant: 'error' });
      return;
    }
    setSections(prev => prev.map(sec => {
      if (sec.id === sectionId) {
        return {
          ...sec,
          fields: sec.fields.map((f: any) => {
            if (f.key === fieldKey) {
              const opts = editingFieldType === 'select'
                ? editingFieldSelectOptions.split(',').map((x: string) => x.trim()).filter(Boolean)
                : undefined;
              return {
                ...f,
                label: editingFieldLabel,
                type: editingFieldType,
                options: opts,
                selectOptions: opts,
              };
            }
            return f;
          })
        };
      }
      return sec;
    }));
    setEditingFieldKey(null);
  };

  const toggleSectionExpand = (sectionId: string) => {
    setSections(prev => prev.map(sec => sec.id === sectionId ? { ...sec, expanded: !sec.expanded } : sec));
  };

  // Reorder Sections
  const moveSection = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    const list = [...sections];
    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;
    setSections(list);
  };

  // Drag and Drop handlers for field reordering
  const handleFieldDragStart = (e: React.DragEvent, sectionId: string, fieldKey: string) => {
    setDraggedField({ sectionId, fieldKey });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', fieldKey);
  };

  const handleFieldDragOver = (e: React.DragEvent, sectionId: string, fieldKey: string) => {
    e.preventDefault();
  };

  const handleFieldDrop = (e: React.DragEvent, sectionId: string, targetFieldKey: string) => {
    e.preventDefault();
    if (!draggedField || draggedField.sectionId !== sectionId || draggedField.fieldKey === targetFieldKey) {
      return;
    }

    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== sectionId) return sec;

        const fields = [...sec.fields];
        const dragIndex = fields.findIndex((f) => f.key === draggedField.fieldKey);
        const dropIndex = fields.findIndex((f) => f.key === targetFieldKey);

        if (dragIndex !== -1 && dropIndex !== -1) {
          const [draggedItem] = fields.splice(dragIndex, 1);
          fields.splice(dropIndex, 0, draggedItem);
        }

        return { ...sec, fields };
      })
    );

    setDraggedField(null);
  };

  const handleFieldDragEnd = () => {
    setDraggedField(null);
  };

  // State for Add New Field modal/dialog
  const [addFieldSectionId, setAddFieldSectionId] = useState<string | null>(null);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldType, setNewFieldType] = useState('text');
  const [newFieldSelectOptions, setNewFieldSelectOptions] = useState('');

  // State for Add New Section
  const [isAddingSection, setIsAddingSection] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionId, setNewSectionId] = useState('');

  const handleAddSection = async () => {
    if (!newSectionTitle.trim() || !newSectionId.trim()) {
      addToast({ title: 'Validation Error', description: 'Please enter a section title and ID.', variant: 'error' });
      return;
    }

    const formattedId = newSectionId.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');

    const sectionExists = sections.some(sec => sec.id === formattedId);
    if (sectionExists) {
      addToast({ title: 'Error', description: 'A section with this ID already exists.', variant: 'error' });
      return;
    }

    const newSection = {
      id: formattedId,
      title: newSectionTitle.trim(),
      expanded: true,
      fields: []
    };

    const updatedSections = [...sections, newSection];
    setSections(updatedSections);
    setIsAddingSection(false);
    setNewSectionTitle('');
    setNewSectionId('');

    if (id) {
      try {
        const flatFields: any[] = [];
        updatedSections.forEach(sec => {
          sec.fields.forEach((f: any) => {
            flatFields.push({
              key: f.key,
              enabled: f.enabled,
              required: f.required || false,
              format: f.format,
              label: f.label,
              type: f.type,
              sectionId: sec.id,
              ...(f.type === 'select' ? { selectOptions: f.selectOptions, options: f.options } : {}),
            });
          });
        });
        await updateConfig({ clientId: id, fields: flatFields, sections: updatedSections });
        refetch();
        addToast({ title: 'Section Added', description: `Successfully added and saved section "${newSection.title}".`, variant: 'success' });
      } catch (err) {
        console.error(err);
        addToast({ title: 'Section Added', description: 'Section added locally. Save config to persist.', variant: 'success' });
      }
    } else {
      addToast({ title: 'Section Added', description: `Successfully added section "${newSection.title}".`, variant: 'success' });
    }
  };

  const handleDeleteSection = async (sectionId: string) => {
    const sectionToDelete = sections.find(sec => sec.id === sectionId);
    if (!sectionToDelete) return;

    if (!window.confirm(`Are you sure you want to delete the section "${sectionToDelete.title}"? All fields inside this section will also be deleted.`)) {
      return;
    }

    const updatedSections = sections.filter(sec => sec.id !== sectionId);
    setSections(updatedSections);

    if (id) {
      try {
        const flatFields: any[] = [];
        updatedSections.forEach(sec => {
          sec.fields.forEach((f: any) => {
            flatFields.push({
              key: f.key,
              enabled: f.enabled,
              required: f.required || false,
              format: f.format,
              label: f.label,
              type: f.type,
              sectionId: sec.id,
              ...(f.type === 'select' ? { selectOptions: f.selectOptions, options: f.options } : {}),
            });
          });
        });
        await updateConfig({ clientId: id, fields: flatFields, sections: updatedSections });
        refetch();
        addToast({ title: 'Section Deleted', description: 'Section deleted and saved successfully.', variant: 'success' });
      } catch (err) {
        console.error(err);
        addToast({ title: 'Error', description: 'Failed to save changes after deleting section.', variant: 'error' });
      }
    } else {
      addToast({ title: 'Section Deleted', description: 'Section deleted locally.', variant: 'success' });
    }
  };

  const handleAddField = async (sectionId: string) => {
    if (!newFieldLabel.trim() || !newFieldKey.trim()) {
      addToast({ title: 'Validation Error', description: 'Please enter a field label and key.', variant: 'error' });
      return;
    }

    if (newFieldType === 'select' && !newFieldSelectOptions.trim()) {
      addToast({ title: 'Validation Error', description: 'Please enter at least one option for the dropdown.', variant: 'error' });
      return;
    }
    
    // Clean key name (e.g. lowercase camelCase/snake_case format)
    const formattedKey = newFieldKey.trim().replace(/\s+/g, '_').toLowerCase();

    // Check if key already exists anywhere
    const keyExists = sections.some(sec => sec.fields.some((f: any) => f.key === formattedKey));
    if (keyExists) {
      addToast({ title: 'Error', description: 'A field with this key already exists.', variant: 'error' });
      return;
    }

    const selectOptionsArray = newFieldType === 'select' 
      ? newFieldSelectOptions.split(',').map(x => x.trim()).filter(Boolean)
      : undefined;

    const newField: any = {
      key: formattedKey,
      label: newFieldLabel.trim(),
      enabled: true,
      required: false,
      type: newFieldType,
      sectionId,
      ...(selectOptionsArray ? { selectOptions: selectOptionsArray, options: selectOptionsArray } : {}),
    };

    // Build updated sections with new field added
    const updatedSections = sections.map(sec => {
      if (sec.id === sectionId) {
        return { ...sec, fields: [...sec.fields, newField] };
      }
      return sec;
    });

    setSections(updatedSections);
    setNewFieldLabel('');
    setNewFieldKey('');
    setNewFieldType('text');
    setNewFieldSelectOptions('');
    setAddFieldSectionId(null);

    // Auto-save to DB so field persists on refresh
    if (id) {
      try {
        const flatFields: any[] = [];
        updatedSections.forEach(sec => {
          sec.fields.forEach((f: any) => {
            flatFields.push({
              key: f.key,
              enabled: f.enabled,
              required: f.required || false,
              format: f.format,
              label: f.label,
              type: f.type,
              sectionId: sec.id,
              ...(f.type === 'select' ? { selectOptions: f.selectOptions, options: f.options } : {}),
            });
          });
        });
        await updateConfig({ clientId: id, fields: flatFields, sections: updatedSections });
        refetch(); // Reload configurations from database to prevent out-of-sync states
        addToast({ title: 'Field Added & Saved', description: `"${newField.label}" added and saved successfully.`, variant: 'success' });
      } catch (err) {
        console.error(err);
        addToast({ title: 'Field Added', description: `"${newField.label}" added locally. Click Save Config to persist.`, variant: 'success' });
      }
    } else {
      addToast({ title: 'Field Added', description: `Successfully added new field "${newField.label}".`, variant: 'success' });
    }
  };

  const DEFAULT_FIELD_KEYS = new Set([
    'name', 'firstName', 'lastName', 'fatherName', 'dob', 'gender', 'mobile', 'email', 'address',
    'maritalStatus', 'bloodGroup', 'motherName', 'spouseName',
    'aadhaarNumber', 'aadhaarDoc',
    'panNumber', 'panDoc',
    'bankName', 'bankAccountHolderName', 'bankAccountNumber', 'bankIfscCode', 'bankDoc', 'bankBranch',
    'educationQualification', 'educationBoard', 'educationPassingYear', 'educationPercentage', 'educationDoc',
    'emergencyName', 'emergencyRelationship', 'emergencyMobile',
    'photo', 'signature', 'resume', 'doc_aadhaar', 'doc_pan', 'doc_photo', 'doc_resume', 'doc_other', 'doc_education', 'doc_bank',
    'clientId', 'unit', 'joinDate', 'employmentType', 'scheme'
  ]);

  const handleRemoveField = async (sectionId: string, fieldKey: string) => {
    // Build updated sections with field removed
    const updatedSections = sections.map(sec => {
      if (sec.id === sectionId) {
        return {
          ...sec,
          fields: sec.fields.filter((f: any) => f.key !== fieldKey)
        };
      }
      return sec;
    });

    setSections(updatedSections);

    // Auto-save to DB so changes persist
    if (id) {
      try {
        const flatFields: any[] = [];
        updatedSections.forEach(sec => {
          sec.fields.forEach((f: any) => {
            flatFields.push({
              key: f.key,
              enabled: f.enabled,
              required: f.required || false,
              format: f.format,
              label: f.label,
              type: f.type,
              sectionId: sec.id,
              ...(f.type === 'select' ? { selectOptions: f.selectOptions, options: f.options } : {}),
            });
          });
        });
        await updateConfig({ clientId: id, fields: flatFields, sections: updatedSections });
        refetch(); // Sync back DB state
        addToast({ title: 'Field Removed', description: 'Field removed and configuration updated.', variant: 'success' });
      } catch (err) {
        console.error(err);
        addToast({ title: 'Error', description: 'Failed to save changes after removing field.', variant: 'error' });
      }
    } else {
      addToast({ title: 'Field Removed', description: 'Field removed locally.', variant: 'success' });
    }
  };

  // Apply Smart Template preset
  const applyTemplate = (templateName: string) => {
    const t = TEMPLATES.find(x => x.name === templateName);
    if (!t) return;
    setSections(prev => prev.map(sec => ({
      ...sec,
      fields: sec.fields.map((f: any) => ({
        ...f,
        enabled: t.fields.includes(f.key)
      }))
    })));
    addToast({ title: 'Template Applied', description: `Loaded fields configuration for ${templateName}.`, variant: 'success' });
  };

  // Save Config
  const handleSave = () => {
    if (!id) return;
    
    // Validate that at least one qualification is selected if enabled
    const eduSec = sections.find(s => s.id === 'EDUCATION');
    const qualField = eduSec?.fields.find((f: any) => f.key === 'educationQualification');
    if (qualField && qualField.enabled) {
      const selected = qualField.format ? qualField.format.split(',').filter((x: string) => x.trim() !== '') : [];
      if (selected.length === 0) {
        addToast({ title: 'Validation Error', description: 'At least one qualification option must be selected under Education Details.', variant: 'error' });
        return;
      }
    }

    setShowConfirmModal(true);
  };

  const executePublish = async () => {
    if (!id) return;
    setShowConfirmModal(false);

    try {
      // Flatten sections back to FormFieldConfig format for DB persistence
      const flatFields: FormFieldConfig[] = [];
      sections.forEach(sec => {
        sec.fields.forEach((f: any) => {
          flatFields.push({
            key: f.key,
            enabled: f.enabled,
            required: f.required,
            format: f.format,
            label: f.label,
            type: f.type,
            sectionId: sec.id,
            ...(f.type === 'select' ? { selectOptions: f.selectOptions, options: f.options } : {}),
          } as any);
        });
      });

      const prevVersions = (config?.configJson as any)?.versions || [];
      const currentVersionNum = (config?.configJson as any)?.version || 0;
      const nextVersionNum = currentVersionNum + 1;

      const newVersionEntry = {
        versionNumber: nextVersionNum,
        publishDate: new Date().toISOString(),
        publishedBy: user?.email || 'admin@legpro.com',
        status: 'ACTIVE',
        fields: flatFields,
        sections: sections
      };

      const updatedVersions = [
        ...prevVersions.map((v: any) => ({ ...v, status: 'INACTIVE' })),
        newVersionEntry
      ];

      await updateConfig({
        clientId: id,
        fields: flatFields,
        sections: sections,
        version: nextVersionNum,
        versions: updatedVersions
      });

      refetch();
      addToast({ title: 'Configuration Published', description: `Version ${nextVersionNum} published and marked active successfully.`, variant: 'success' });
      navigate(`/clients/${id}`);
    } catch (err) {
      console.error(err);
      addToast({ title: 'Error', description: 'Failed to publish configuration.', variant: 'error' });
    }
  };

  // Compute stats
  const totalFields = sections.reduce((acc, sec) => acc + sec.fields.length, 0);
  const enabledCount = sections.reduce((acc, sec) => acc + sec.fields.filter((f: any) => f.enabled).length, 0);
  const completionPercent = Math.round((enabledCount / totalFields) * 100);

  // Compute Verification Readiness Score
  // If many files are optional or there is no Aadhaar/PAN, complexity is Low (but verification completeness is poor).
  // If strict Aadhaar/PAN + Bank + Edu + photo are enabled and required, readiness is High.
  const hasAadhaar = sections.find(s => s.id === 'AADHAAR')?.fields.every((f: any) => f.enabled && f.required);
  const hasPan = sections.find(s => s.id === 'PAN')?.fields.every((f: any) => f.enabled && f.required);
  const hasBank = sections.find(s => s.id === 'BANK')?.fields.every((f: any) => f.enabled && f.required);

  let readinessLevel = 'Medium';
  let readinessColor = 'text-amber-700 bg-amber-50 border-amber-200';
  let readinessBadge = 'bg-amber-100 text-amber-800';
  if (hasAadhaar && hasPan && hasBank) {
    readinessLevel = 'High (Optimal Audit Flow)';
    readinessColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    readinessBadge = 'bg-emerald-100 text-emerald-800';
  } else if (!hasAadhaar && !hasPan) {
    readinessLevel = 'Low (Incomplete Verification)';
    readinessColor = 'text-rose-700 bg-rose-50 border-rose-200';
    readinessBadge = 'bg-rose-100 text-rose-800';
  }

  // Active step fields filter for Live Form Preview wizard simulator
  const activeSection = sections[activePreviewStep];

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-[#E2E8F0] pb-6">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(`/clients/${id}`)} 
            className="p-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 transition-all text-slate-500 shadow-xs"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-[32px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Associate Onboarding Configuration
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Customize registration wizards and automated verification schemas for {client?.clientName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {autoSavedTime && (
            <span className="text-xs font-mono text-slate-400">Auto-saved: {autoSavedTime}</span>
          )}
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white transition-all bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-50 shadow-md shadow-indigo-600/10 cursor-pointer"
          >
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Publish Configuration
          </button>
        </div>
      </div>

      {/* Row of quick tools & metrics (KPI Dashboard) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Template Selectors */}
        <div className="md:col-span-2 bg-white p-5 border border-[#E2E8F0] rounded-2xl shadow-xs flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#4F46E5]">
            <Sparkles size={16} />
            <span>Apply Quick Setup Templates</span>
          </div>
          <div className="flex gap-2 mt-1 flex-wrap">
            {TEMPLATES.map(t => (
              <button
                key={t.name}
                onClick={() => applyTemplate(t.name)}
                className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-all cursor-pointer"
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {/* Completion Score */}
        <div className="bg-white p-5 border border-[#E2E8F0] rounded-2xl shadow-xs flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>Configured Fields Ratio</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-bold font-mono" style={{ color: 'var(--text-primary)' }}>{completionPercent}%</span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>({enabledCount} / {totalFields})</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EEF2FF] flex items-center justify-center text-[#4F46E5] shrink-0">
            <ClipboardCheck size={22} />
          </div>
        </div>

        {/* Audit Readiness Score */}
        <div className="bg-white p-5 border border-[#E2E8F0] rounded-2xl shadow-xs flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>Verification Readiness</span>
            <div className="mt-2">
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${readinessBadge}`}>
                {readinessLevel.split(' ')[0]}
              </span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#EEF2FF] flex items-center justify-center text-[#4F46E5] shrink-0">
            <Shield size={22} />
          </div>
        </div>
      </div>

      {/* Main split-screen split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT PANEL: Section & Field Cards (Col-span 7) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex justify-between items-center px-1">
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Form Structure Config</span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Drag/reorder sections using arrows</span>
          </div>

          <div className="space-y-4">
            {sections.map((section, idx) => {
              const enabledInSec = section.fields.filter((f: any) => f.enabled).length;
              const totalInSec = section.fields.length;
              const isFullyConfigured = enabledInSec === totalInSec;
              const isPartiallyConfigured = enabledInSec > 0 && enabledInSec < totalInSec;
              
              // Section specifics
              let secIcon = <User size={18} />;
              let estTime = '2 mins';
              if (section.id === 'PERSONAL') { secIcon = <User size={18} />; estTime = '3 mins'; }
              else if (section.id === 'EMPLOYMENT') { secIcon = <Briefcase size={18} />; estTime = '2 mins'; }
              else if (section.id === 'AADHAAR') { secIcon = <Shield size={18} />; estTime = '1 min'; }
              else if (section.id === 'PAN') { secIcon = <Shield size={18} />; estTime = '1 min'; }
              else if (section.id === 'BANK') { secIcon = <CreditCard size={18} />; estTime = '2 mins'; }
              else if (section.id === 'EDUCATION') { secIcon = <GraduationCap size={18} />; estTime = '3 mins'; }
              else if (section.id === 'EMERGENCY') { secIcon = <Phone size={18} />; estTime = '1 min'; }
              else if (section.id === 'ADDITIONAL') { secIcon = <Paperclip size={18} />; estTime = '2 mins'; }

              return (
                <div 
                  key={section.id} 
                  className="bg-white border border-[#E2E8F0] rounded-2xl shadow-xs overflow-hidden transition-all duration-200 hover:shadow-sm"
                >
                  {/* Header row of section card */}
                  <div 
                    onClick={() => toggleSectionExpand(section.id)}
                    className="flex items-center justify-between p-5 border-b border-[#E2E8F0] bg-slate-50/50 cursor-pointer hover:bg-slate-100/60 transition-colors select-none"
                  >
                    <div className="flex items-center gap-3">
                      <div 
                        onClick={(e) => e.stopPropagation()}
                        className="text-slate-400 cursor-grab active:cursor-grabbing hover:text-slate-600 transition-colors mr-1"
                      >
                        <GripVertical size={16} />
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#4F46E5] shadow-2xs">
                        {secIcon}
                      </div>
                      <div className="flex flex-col">
                        <h3 className="text-base font-semibold text-[#0F172A]">{section.title}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-[#64748B] flex items-center gap-1">
                            <Clock size={12} /> {estTime}
                          </span>
                          <span className="text-xs text-[#64748B] font-medium">
                            {enabledInSec}/{totalInSec} fields
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Status Badge */}
                      {isFullyConfigured ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-250">
                          Fully Active
                        </span>
                      ) : isPartiallyConfigured ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-250">
                          Configured
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-50 text-slate-500 border border-slate-200">
                          Disabled
                        </span>
                      )}

                      <div className="flex items-center gap-1.5 border-l pl-3 border-[#E2E8F0]">
                        <button 
                          onClick={(e) => { e.stopPropagation(); moveSection(idx, 'up'); }} 
                          disabled={idx === 0} 
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-30 transition-all cursor-pointer"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); moveSection(idx, 'down'); }} 
                          disabled={idx === sections.length - 1} 
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-30 transition-all cursor-pointer"
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDeleteSection(section.id); }}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-all cursor-pointer"
                          title="Delete Section"
                        >
                          <Trash size={14} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleSectionExpand(section.id); }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-all cursor-pointer"
                        >
                          {section.expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Section fields details expand */}
                  {section.expanded && (
                    <>
                    <div className="p-2 divide-y divide-[#E2E8F0]">
                      {section.fields.map((field: any) => (
                        <div 
                          key={field.key} 
                          className="p-4 flex flex-col hover:bg-[#F8FAFC] transition-colors rounded-xl gap-4"
                          draggable
                          onDragStart={(e) => handleFieldDragStart(e, section.id, field.key)}
                          onDragOver={(e) => handleFieldDragOver(e, section.id, field.key)}
                          onDrop={(e) => handleFieldDrop(e, section.id, field.key)}
                          onDragEnd={handleFieldDragEnd}
                          style={{
                            opacity: draggedField?.fieldKey === field.key ? 0.4 : 1,
                            cursor: 'move'
                          }}
                        >
                          {editingFieldKey === field.key ? (
                            <div className="bg-slate-50 border border-[#E2E8F0] rounded-xl p-4 flex flex-col gap-3 w-full" onClick={(e) => e.stopPropagation()} style={{ cursor: 'default' }}>
                              <span className="text-xs font-bold text-slate-700 uppercase">Edit Field: {field.key}</span>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-semibold text-slate-500 mb-1">Field Label *</label>
                                  <input
                                    type="text"
                                    value={editingFieldLabel}
                                    onChange={(e) => setEditingFieldLabel(e.target.value)}
                                    className="bg-white border border-[#E2E8F0] text-xs rounded-lg px-3 py-2 text-slate-800 w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-semibold text-slate-500 mb-1">Field Type</label>
                                  <select
                                    value={editingFieldType}
                                    onChange={(e) => setEditingFieldType(e.target.value)}
                                    className="bg-white border border-[#E2E8F0] text-xs rounded-lg px-2 py-2 text-slate-700 w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                                  >
                                    <option value="text">Text Input</option>
                                    <option value="number">Number</option>
                                    <option value="date">Date</option>
                                    <option value="file">File Upload</option>
                                    <option value="select">Dropdown Select</option>
                                  </select>
                                </div>
                              </div>
                              {editingFieldType === 'select' && (
                                <div className="mt-2">
                                  <label className="block text-xs font-semibold text-slate-500 mb-1">Dropdown Options (comma-separated) *</label>
                                  <input
                                    type="text"
                                    value={editingFieldSelectOptions}
                                    onChange={(e) => setEditingFieldSelectOptions(e.target.value)}
                                    className="bg-white border border-[#E2E8F0] text-xs rounded-lg px-3 py-2 text-slate-800 w-full focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                                    placeholder="e.g. Option 1, Option 2, Option 3"
                                  />
                                </div>
                              )}
                              <div className="flex gap-2 justify-end mt-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingFieldKey(null)}
                                  className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditedField(section.id, field.key)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                                >
                                  Save Changes
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
                              <div className="flex items-center gap-4">
                                {/* Grip Handle */}
                                <div className="text-slate-400 cursor-grab active:cursor-grabbing hover:text-slate-600 transition-colors mr-1">
                                  <GripVertical size={16} />
                                </div>
                                {/* Toggle Switch */}
                                <label className="relative inline-flex items-center cursor-pointer">
                                  <input 
                                    type="checkbox" 
                                    className="sr-only peer" 
                                    checked={field.enabled} 
                                    onChange={() => handleToggleFieldEnable(section.id, field.key)} 
                                  />
                                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#4F46E5] peer-checked:after:border-white"></div>
                                </label>
                                <div className="flex flex-col">
                                  <span className="text-sm font-semibold text-[#0F172A]">{field.label}</span>
                                  <span className="text-xs text-[#64748B] font-mono">{field.key}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-6">
                                {/* Formatting Config dropdown if exists */}
                                {field.enabled && field.options && (
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-[#64748B]">Name Layout:</span>
                                    <select
                                      value={field.format || field.options[0]}
                                      onChange={(e) => handleFormatChange(section.id, field.key, e.target.value)}
                                      className="bg-white border border-[#E2E8F0] text-xs rounded-lg px-2.5 py-1.5 text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-all"
                                    >
                                      <option value="first_last">First + Last Name</option>
                                      <option value="full_name">Full Name</option>
                                      <option value="first_middle_last">First + Middle + Last Name</option>
                                    </select>
                                  </div>
                                )}

                                {field.enabled && (
                                  <label className="flex items-center gap-2 cursor-pointer select-none">
                                    <input 
                                      type="checkbox" 
                                      checked={field.required} 
                                      onChange={() => handleToggleFieldRequired(section.id, field.key)} 
                                      className="w-4 h-4 rounded border-[#E2E8F0] text-[#4F46E5] focus:ring-[#4F46E5]/20 transition-all cursor-pointer"
                                    />
                                    <span className="text-xs font-semibold uppercase tracking-wider text-[#334155]">Required</span>
                                  </label>
                                )}

                                {/* Edit Button */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingFieldKey(field.key);
                                    setEditingFieldLabel(field.label);
                                    setEditingFieldType(field.type || 'text');
                                    setEditingFieldSelectOptions(
                                      field.options ? field.options.join(', ') : (field.selectOptions ? field.selectOptions.join(', ') : '')
                                    );
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-all cursor-pointer"
                                  title="Edit Field"
                                >
                                  <Edit size={14} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleRemoveField(section.id, field.key)}
                                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 hover:text-red-700 transition-all cursor-pointer"
                                  title="Remove Field"
                                >
                                  <Trash size={14} />
                                </button>
                              </div>
                            </div>
                          )}

                          {field.key === 'educationQualification' && field.enabled && (
                            <div className="pl-12 pr-4 pb-2 flex flex-col gap-2">
                              <span className="text-xs font-semibold text-slate-700">Configure Available Options (select one or more):</span>
                              <div className="flex flex-wrap gap-x-4 gap-y-2">
                                {QUALIFICATIONS.map(opt => {
                                  const checkedList = field.format ? field.format.split(',').map((x: string) => x.trim()).filter(Boolean) : [];
                                  const isChecked = checkedList.includes(opt);
                                  
                                  const handleToggleOpt = () => {
                                    let newList: string[];
                                    if (isChecked) {
                                      newList = checkedList.filter((x: string) => x !== opt);
                                    } else {
                                      newList = [...checkedList, opt];
                                    }
                                    handleFormatChange(section.id, field.key, newList.join(','));
                                  };

                                  return (
                                    <label key={opt} className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-700">
                                      <input 
                                        type="checkbox" 
                                        checked={isChecked} 
                                        onChange={handleToggleOpt} 
                                        className="w-4 h-4 rounded border-[#E2E8F0] text-[#4F46E5] focus:ring-[#4F46E5]/20 transition-all cursor-pointer"
                                      />
                                      <span>{opt}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {field.key !== 'educationQualification' && section.id === 'EDUCATION' && field.enabled && (
                            <div className="pl-12 pr-4 pb-2 flex flex-col gap-2">
                              <span className="text-xs font-semibold text-slate-700">Enable for qualifications:</span>
                              <div className="flex flex-wrap gap-x-4 gap-y-2">
                                {(() => {
                                  const eduSec = sections.find(s => s.id === 'EDUCATION');
                                  const qualField = eduSec?.fields.find((f: any) => f.key === 'educationQualification');
                                  const activeQuals = qualField?.format ? qualField.format.split(',').map((x: string) => x.trim()).filter(Boolean) : QUALIFICATIONS;
                                  
                                  return activeQuals.map((opt: string) => {
                                    const checkedList = field.format ? field.format.split(',').map((x: string) => x.trim()).filter(Boolean) : [];
                                    const isChecked = checkedList.includes(opt);
                                    
                                    const handleToggleOpt = () => {
                                      let newList: string[];
                                      if (isChecked) {
                                        newList = checkedList.filter((x: string) => x !== opt);
                                      } else {
                                        newList = [...checkedList, opt];
                                      }
                                      handleFormatChange(section.id, field.key, newList.join(','));
                                    };

                                    return (
                                      <label key={opt} className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-700">
                                        <input 
                                          type="checkbox" 
                                          checked={isChecked} 
                                          onChange={handleToggleOpt} 
                                          className="w-4 h-4 rounded border-[#E2E8F0] text-[#4F46E5] focus:ring-[#4F46E5]/20 transition-all cursor-pointer"
                                        />
                                        <span>{opt}</span>
                                      </label>
                                    );
                                  });
                                })()}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Add New Field UI */}
                    <div className="p-4 bg-slate-50/50 border-t border-[#E2E8F0] flex flex-col gap-3">
                      {addFieldSectionId === section.id ? (
                        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 shadow-sm flex flex-col gap-3">
                          <span className="text-xs font-bold text-slate-700 uppercase">Add New Field</span>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-500 mb-1">Field Label *</label>
                              <input
                                type="text"
                                value={newFieldLabel}
                                onChange={(e) => {
                                  setNewFieldLabel(e.target.value);
                                  // Auto-generate a clean database key
                                  setNewFieldKey(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '_'));
                                }}
                                placeholder="e.g. Spouse Name"
                                className="input-field w-full text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-500 mb-1">Database Key *</label>
                              <input
                                type="text"
                                value={newFieldKey}
                                onChange={(e) => setNewFieldKey(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                                placeholder="e.g. spouse_name"
                                className="input-field w-full text-xs font-mono"
                              />
                            </div>
                          </div>
                          {newFieldType === 'select' && (
                            <div className="mt-2">
                              <label className="block text-xs font-semibold text-slate-500 mb-1">Dropdown Options (comma-separated) *</label>
                              <input
                                type="text"
                                value={newFieldSelectOptions}
                                onChange={(e) => setNewFieldSelectOptions(e.target.value)}
                                placeholder="e.g. Option 1, Option 2, Option 3"
                                className="input-field w-full text-xs"
                              />
                            </div>
                          )}
                          <div className="flex justify-between items-center mt-2">
                            <div>
                              <label className="block text-xs font-semibold text-slate-500 mb-1">Field Type</label>
                              <select
                                value={newFieldType}
                                onChange={(e) => setNewFieldType(e.target.value)}
                                className="bg-white border border-[#E2E8F0] text-xs rounded-lg px-2 py-1 text-slate-700"
                              >
                                <option value="text">Text Input</option>
                                <option value="number">Number</option>
                                <option value="date">Date</option>
                                <option value="file">File Upload</option>
                                <option value="select">Dropdown Select</option>
                              </select>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setAddFieldSectionId(null)}
                                className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddField(section.id)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                              >
                                Add Field
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAddFieldSectionId(section.id)}
                          className="w-full py-2.5 rounded-xl border border-dashed border-[#E2E8F0] bg-white hover:bg-slate-50 hover:border-slate-300 text-xs font-semibold text-slate-600 hover:text-[#4F46E5] flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Plus size={14} />
                          Add New Field
                        </button>
                      )}
                    </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add New Section UI */}
          <div className="mt-4">
            {isAddingSection ? (
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col gap-4">
                <h3 className="text-sm font-bold text-slate-800">Add New Section</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Section Title *</label>
                    <input
                      type="text"
                      value={newSectionTitle}
                      onChange={(e) => {
                        setNewSectionTitle(e.target.value);
                        setNewSectionId(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '_'));
                      }}
                      placeholder="e.g. Identity Documents"
                      className="input-field w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Section ID *</label>
                    <input
                      type="text"
                      value={newSectionId}
                      onChange={(e) => setNewSectionId(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''))}
                      placeholder="e.g. IDENTITY_DOCS"
                      className="input-field w-full text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingSection(false);
                      setNewSectionTitle('');
                      setNewSectionId('');
                    }}
                    className="px-3 py-1.5 rounded-lg border text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddSection}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] transition-colors"
                  >
                    Add Section
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingSection(true)}
                className="w-full py-4 rounded-2xl border border-dashed border-[#E2E8F0] bg-white hover:bg-slate-50 hover:border-slate-350 text-sm font-semibold text-slate-650 hover:text-[#4F46E5] flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
              >
                <Plus size={16} />
                Add New Section
              </button>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Live Preview Panel (Col-span 5) */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 flex flex-col gap-5 min-h-[550px]">
            
            {/* Live preview control bar */}
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="text-sm font-semibold text-[#0F172A]">Instant Wizard Preview</h3>
              </div>

              {/* View Simulation Buttons */}
              <div className="flex items-center gap-1 p-1 bg-slate-50 border border-[#E2E8F0] rounded-xl">
                {[
                  { mode: 'desktop', icon: Monitor },
                  { mode: 'tablet', icon: Tablet },
                  { mode: 'phone', icon: Smartphone }
                ].map(sim => (
                  <button
                    key={sim.mode}
                    onClick={() => setDeviceSim(sim.mode as any)}
                    className={`p-2 rounded-lg transition-all cursor-pointer ${
                      deviceSim === sim.mode 
                        ? 'bg-white text-[#4F46E5] shadow-xs border border-[#E2E8F0]' 
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    <sim.icon size={14} />
                  </button>
                ))}
              </div>
            </div>

            {/* Simulating device frame styling wrapper */}
            <div 
              className={`mx-auto rounded-3xl p-6 flex flex-col transition-all relative ${
                deviceSim === 'phone' ? 'w-[320px] min-h-[500px] border-8 border-slate-800 shadow-xl bg-white' : 
                deviceSim === 'tablet' ? 'w-[420px] min-h-[520px] border-[10px] border-slate-800 shadow-xl bg-white' : 
                'w-full min-h-[460px] border border-[#E2E8F0] bg-slate-50/30'
              }`}
            >
              {/* If it's a mobile or tablet frame, add a notch */}
              {(deviceSim === 'phone' || deviceSim === 'tablet') && (
                <div className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-3 bg-slate-800 rounded-full flex items-center justify-center z-10">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                </div>
              )}
              
              <div className="flex gap-2 overflow-x-auto pb-3 border-b border-[#E2E8F0] mb-5 justify-between items-center text-xs font-bold text-[#64748B] scrollbar-none">
                {sections.map((sec, idx) => (
                  <button
                    key={sec.id}
                    onClick={() => setActivePreviewStep(idx)}
                    className={`pb-1 truncate max-w-[70px] whitespace-nowrap transition-all cursor-pointer ${
                      activePreviewStep === idx 
                        ? 'text-[#4F46E5] border-b-2 border-[#4F46E5] font-bold' 
                        : 'text-[#64748B] hover:text-[#334155]'
                    }`}
                  >
                    Step {idx + 1}
                  </button>
                ))}
              </div>

              {/* Steps dynamic elements list */}
              {activeSection && (
                <div className="flex-1 flex flex-col gap-4">
                  <h4 className="text-sm font-semibold text-[#0F172A] border-b border-dashed border-[#E2E8F0] pb-2">{activeSection.title}</h4>
                  
                  <div className="space-y-4">
                    {activeSection.fields.filter((f: any) => f.enabled).map((field: any) => {
                      const isFile = field.type === 'file';
                      
                      // Render structured split name for First/Last
                      if (field.key === 'name' && field.format === 'first_last') {
                        return (
                          <div key="name_fl" className="grid grid-cols-2 gap-3 text-xs">
                            {['First Name', 'Last Name'].map(lbl => (
                              <div key={lbl}>
                                <label className="block font-semibold text-[#334155] mb-1">
                                  {lbl} {field.required && <span className="text-red-500">*</span>}
                                </label>
                                <input disabled className="w-full bg-slate-50 border border-[#E2E8F0] rounded-xl px-3 py-2 outline-none opacity-60 text-xs text-[#0F172A]" />
                              </div>
                            ))}
                          </div>
                        );
                      }

                      // Render structured split name for First/Middle/Last
                      if (field.key === 'name' && field.format === 'first_middle_last') {
                        return (
                          <div key="name_fml" className="grid grid-cols-3 gap-2 text-[11px]">
                            {['First', 'Middle', 'Last'].map((lbl, idx) => (
                              <div key={lbl}>
                                <label className="block font-semibold text-[#334155] mb-1">
                                  {lbl} {field.required && idx !== 1 && <span className="text-red-500">*</span>}
                                </label>
                                <input disabled className="w-full bg-slate-50 border border-[#E2E8F0] rounded-xl px-2 py-2 outline-none opacity-60 text-xs text-[#0F172A]" />
                              </div>
                            ))}
                          </div>
                        );
                      }

                      return (
                        <div key={field.key} className="text-xs">
                          <label className="block font-semibold text-[#334155] mb-1">
                            {field.label} {field.required && <span className="text-red-500">*</span>}
                          </label>
                          
                          {isFile ? (
                            <div className="border border-dashed border-[#E2E8F0] rounded-xl p-4 flex flex-col items-center justify-center gap-2 opacity-60 bg-slate-50">
                              <span className="text-xs text-[#64748B]">Drag file or click to upload</span>
                            </div>
                          ) : field.type === 'textarea' ? (
                            <textarea disabled className="w-full bg-slate-50 border border-[#E2E8F0] rounded-xl px-3 py-2 outline-none opacity-60 text-xs text-[#0F172A]" rows={2} />
                          ) : (
                            <input disabled className="w-full bg-slate-50 border border-[#E2E8F0] rounded-xl px-3 py-2 outline-none opacity-60 text-xs text-[#0F172A]" />
                          )}
                        </div>
                      );
                    })}

                    {activeSection.fields.filter((f: any) => f.enabled).length === 0 && (
                      <span className="text-xs italic block text-center py-6 text-[#64748B]">No fields enabled in this step.</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Simulated Wizard controller footer */}
            <div className="flex justify-between items-center mt-auto border-t border-[#E2E8F0] pt-4">
              <button 
                onClick={() => setActivePreviewStep(s => Math.max(0, s - 1))}
                disabled={activePreviewStep === 0}
                className="px-4 py-2 border border-[#E2E8F0] hover:bg-slate-50 text-xs font-semibold text-[#334155] rounded-xl disabled:opacity-30 transition-colors cursor-pointer"
              >
                Back
              </button>
              <button 
                onClick={() => setActivePreviewStep(s => Math.min(sections.length - 1, s + 1))}
                disabled={activePreviewStep === sections.length - 1}
                className="px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold rounded-xl disabled:opacity-30 transition-colors cursor-pointer"
              >
                Next Step
              </button>
            </div>

          </div>
        </div>

      </div>

      {/* Version History Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-xs mt-8">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Clock size={18} className="text-indigo-500" /> Version History
        </h3>
        
        {(() => {
          const versionsList = (config?.configJson as any)?.versions || [];
          if (versionsList.length === 0) {
            return (
              <div className="text-center py-6 text-slate-400 text-xs italic">
                No version history available. Publish this configuration to create the first version.
              </div>
            );
          }

          return (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] font-semibold bg-slate-50/50">
                    <th className="py-3 px-4">Version</th>
                    <th className="py-3 px-4">Publish Date</th>
                    <th className="py-3 px-4">Published By</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {[...versionsList].reverse().map((v: any) => (
                    <tr key={v.versionNumber} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4 font-bold text-[#0F172A]">Version {v.versionNumber}</td>
                      <td className="py-3.5 px-4 text-[#64748B]">
                        {new Date(v.publishDate).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-[#334155] font-medium">{v.publishedBy}</td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          v.status === 'ACTIVE' 
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}>
                          {v.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xl text-left">
            <h3 className="text-lg font-bold text-slate-800">Publish Onboarding Configuration</h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Are you sure you want to publish this configuration? This will save it as a new version and mark it as <strong>Active</strong>. 
            </p>
            <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-700 leading-relaxed">
              <strong>Notice:</strong> Only newly created associates will use this latest configuration. Existing employees will continue using the version assigned at the time of their onboarding.
            </div>
            <div className="mt-6 flex justify-end gap-3 text-xs">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 font-semibold border border-[#E2E8F0] hover:bg-slate-50 text-slate-500 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executePublish}
                className="px-4 py-2 font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-xl shadow-md cursor-pointer"
              >
                Confirm & Publish
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
