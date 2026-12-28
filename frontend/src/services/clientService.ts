// ============================================================
// LEGPRO HRIS — Client Service
// All components call this service. The adapter below can be
// swapped to AxiosClientAdapter when real backend is ready.
// ============================================================

import { MockClientAdapter } from './adapters/mockClientAdapter';
import type { CreateClientPayload, UpdateClientPayload } from '../types/client';

// 🔀 Change this import to AxiosClientAdapter to use real API
const adapter = new MockClientAdapter();

export const clientService = {
  list: (params?: { status?: string; search?: string }) => adapter.list(params),
  get: (id: string) => adapter.get(id),
  create: (payload: CreateClientPayload) => adapter.create(payload),
  update: (id: string, payload: UpdateClientPayload) => adapter.update(id, payload),
  uploadAgreement: (file: File) => adapter.uploadAgreement(file),
  delete: (id: string) => adapter.delete(id),
};
