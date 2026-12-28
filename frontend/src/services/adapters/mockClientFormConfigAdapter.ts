import { ClientFormConfig, FormFieldConfig, GeneratedForm } from '../../types/formConfig';
import { api } from '../api';

export class MockClientFormConfigAdapter {
  async getFormConfig(clientId: string): Promise<ClientFormConfig> {
    const res = await api.get(`/clients/${clientId}/form-config`);
    return res.data;
  }

  async updateFormConfig(clientId: string, fields: FormFieldConfig[], sections?: any[], version?: number, versions?: any[]): Promise<ClientFormConfig> {
    const res = await api.put(`/clients/${clientId}/form-config`, { fields, sections, version, versions });
    return res.data;
  }

  async getGeneratedForm(clientId: string): Promise<GeneratedForm> {
    const res = await api.get(`/clients/${clientId}/generated-form`);
    return res.data;
  }
}
