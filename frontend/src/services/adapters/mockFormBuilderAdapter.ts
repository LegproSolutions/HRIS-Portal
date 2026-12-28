// ============================================================
// LEGPRO HRIS — Mock Form Builder Adapter
// Mock schema and document requirements configurator
// ============================================================

import type { IFormBuilderAdapter } from './types';
import type { ClientFormSchema, FormField, ClientDocumentConfig, DocumentRequirement } from '../../types/common';

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

// Pre-seeded schemas
const clientSchemas: Record<string, FormField[]> = {
  'client-cnh': [
    {
      id: 'cnh-esic',
      name: 'esic_number',
      label: 'ESIC IP Number',
      type: 'text',
      required: true,
      placeholder: 'Enter 17-digit ESIC IP number',
      validationHint: 'E.g., 31123456780010101',
      order: 1,
    },
    {
      id: 'cnh-pf-uan',
      name: 'pf_uan',
      label: 'Provident Fund UAN',
      type: 'text',
      required: true,
      placeholder: 'Enter 12-digit PF UAN',
      validationHint: 'E.g., 100987654321',
      order: 2,
    },
    {
      id: 'cnh-emergency-name',
      name: 'emergency_contact_name',
      label: 'Emergency Contact Name',
      type: 'text',
      required: true,
      placeholder: 'Full name of contact person',
      order: 3,
    },
    {
      id: 'cnh-emergency-rel',
      name: 'emergency_contact_relation',
      label: 'Emergency Contact Relation',
      type: 'dropdown',
      required: true,
      options: [
        { label: 'Father', value: 'Father' },
        { label: 'Mother', value: 'Mother' },
        { label: 'Spouse', value: 'Spouse' },
        { label: 'Sibling', value: 'Sibling' },
        { label: 'Other', value: 'Other' },
      ],
      order: 4,
    },
  ],
  'client-lava': [
    {
      id: 'lava-enrollment',
      name: 'enrollment_no',
      label: 'Onboarding Enrollment Number',
      type: 'text',
      required: true,
      placeholder: 'LAVA-EE-XXXX',
      order: 1,
    },
    {
      id: 'lava-batch',
      name: 'production_batch',
      label: 'Production Line / Batch',
      type: 'dropdown',
      required: true,
      options: [
        { label: 'Line A (SMT)', value: 'Line A' },
        { label: 'Line B (Assembly)', value: 'Line B' },
        { label: 'Line C (Testing)', value: 'Line C' },
        { label: 'Line D (Packaging)', value: 'Line D' },
      ],
      order: 2,
    },
    {
      id: 'lava-shift',
      name: 'shift_preference',
      label: 'Preferred Shift',
      type: 'radio',
      required: true,
      options: [
        { label: 'Shift A (06:00 AM - 02:00 PM)', value: 'Shift A' },
        { label: 'Shift B (02:00 PM - 10:00 PM)', value: 'Shift B' },
        { label: 'Shift C (10:00 PM - 06:00 AM)', value: 'Shift C' },
      ],
      order: 3,
    },
  ],
  'client-itc': [
    {
      id: 'itc-fitness',
      name: 'medical_fitness_certified',
      label: 'Medical Fitness Certified by Doctor',
      type: 'checkbox',
      required: true,
      order: 1,
    },
    {
      id: 'itc-training-date',
      name: 'safety_training_date',
      label: 'Safety Induction Training Date',
      type: 'date',
      required: true,
      order: 2,
    },
    {
      id: 'itc-uniform',
      name: 'uniform_size',
      label: 'Uniform Size',
      type: 'dropdown',
      required: true,
      options: [
        { label: 'Small (S)', value: 'S' },
        { label: 'Medium (M)', value: 'M' },
        { label: 'Large (L)', value: 'L' },
        { label: 'Extra Large (XL)', value: 'XL' },
        { label: 'Double Extra Large (XXL)', value: 'XXL' },
      ],
      order: 3,
    },
  ],
  'client-uel': [
    {
      id: 'uel-vendor',
      name: 'vendor_name',
      label: 'Sourcing Vendor / Contractor',
      type: 'text',
      required: true,
      placeholder: 'Enter vendor agency name',
      order: 1,
    },
    {
      id: 'uel-subcontractor',
      name: 'sub_contractor_id',
      label: 'Sub-Contractor ID (If applicable)',
      type: 'text',
      required: false,
      placeholder: 'E.g., SC-9921',
      order: 2,
    },
    {
      id: 'uel-gate-pass',
      name: 'gate_pass_number',
      label: 'Gate Pass / Badge ID',
      type: 'text',
      required: true,
      placeholder: 'Badge swipe number',
      order: 3,
    },
    {
      id: 'uel-gate-validity',
      name: 'gate_pass_validity',
      label: 'Gate Pass Validity End Date',
      type: 'date',
      required: true,
      order: 4,
    },
  ],
};

// Pre-seeded document requirements
const clientDocs: Record<string, DocumentRequirement[]> = {
  'client-cnh': [
    { key: 'form_11', label: 'EPF Form 11 Declaration', required: true, allowedTypes: ['pdf', 'jpg', 'png'], maxSizeMb: 2 },
    { key: 'esic_nomination', label: 'ESIC Nominee Form-1', required: true, allowedTypes: ['pdf', 'jpg', 'png'], maxSizeMb: 2 },
  ],
  'client-lava': [
    { key: 'matriculation_cert', label: '10th Class (Matriculation) Certificate', required: true, allowedTypes: ['pdf', 'jpg', 'png'], maxSizeMb: 3 },
  ],
  'client-itc': [
    { key: 'medical_fitness_report', label: 'Medical Fitness Certificate (Doctor signed)', required: true, allowedTypes: ['pdf', 'jpg', 'png'], maxSizeMb: 5 },
    { key: 'safety_induction_form', label: 'Safety Induction Undertaking', required: true, allowedTypes: ['pdf'], maxSizeMb: 2 },
  ],
  'client-uel': [
    { key: 'police_verification', label: 'Police Verification Report (Clearance)', required: true, allowedTypes: ['pdf', 'jpg', 'png'], maxSizeMb: 5 },
    { key: 'vendor_noc', label: 'Vendor Clearance / NOC', required: true, allowedTypes: ['pdf', 'jpg', 'png'], maxSizeMb: 2 },
  ],
};

export class MockFormBuilderAdapter implements IFormBuilderAdapter {
  async getSchema(clientId: string): Promise<ClientFormSchema> {
    await delay();
    return {
      clientId,
      fields: clientSchemas[clientId] || [],
      updatedAt: new Date().toISOString(),
    };
  }

  async saveSchema(clientId: string, fields: FormField[]): Promise<ClientFormSchema> {
    await delay();
    clientSchemas[clientId] = fields;
    return {
      clientId,
      fields,
      updatedAt: new Date().toISOString(),
    };
  }

  async getDocumentConfig(clientId: string): Promise<ClientDocumentConfig> {
    await delay();
    return {
      clientId,
      requirements: clientDocs[clientId] || [],
      updatedAt: new Date().toISOString(),
    };
  }

  async saveDocumentConfig(clientId: string, requirements: DocumentRequirement[]): Promise<ClientDocumentConfig> {
    await delay();
    clientDocs[clientId] = requirements;
    return {
      clientId,
      requirements,
      updatedAt: new Date().toISOString(),
    };
  }
}
