import { MockClientFormConfigAdapter } from './adapters/mockClientFormConfigAdapter';
import { FormFieldConfig } from '../types/formConfig';

// 🔀 Replace with AxiosAdapter when backend is ready
const adapter = new MockClientFormConfigAdapter();

export const clientFormConfigService = {
  getFormConfig: (clientId: string) => adapter.getFormConfig(clientId),
  updateFormConfig: (clientId: string, fields: FormFieldConfig[], sections?: any[], version?: number, versions?: any[]) => adapter.updateFormConfig(clientId, fields, sections, version, versions),
  getGeneratedForm: (clientId: string) => adapter.getGeneratedForm(clientId),
};
