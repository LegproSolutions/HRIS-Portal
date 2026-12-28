// ============================================================
// LEGPRO HRIS — Form Builder Service
// Exposes custom field schemas and document requirements configurations.
// ============================================================

import { MockFormBuilderAdapter } from './adapters/mockFormBuilderAdapter';
import type { FormField, DocumentRequirement } from '../types/common';

const adapter = new MockFormBuilderAdapter();

export const formBuilderService = {
  getSchema: (clientId: string) => adapter.getSchema(clientId),
  saveSchema: (clientId: string, fields: FormField[]) => adapter.saveSchema(clientId, fields),
  getDocumentConfig: (clientId: string) => adapter.getDocumentConfig(clientId),
  saveDocumentConfig: (clientId: string, requirements: DocumentRequirement[]) => adapter.saveDocumentConfig(clientId, requirements),
};
