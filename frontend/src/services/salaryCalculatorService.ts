import { api } from './api';
import type {
  SalaryBasis,
  EmploymentScheme,
  DeductionType,
  SalaryBreakdown,
  SalaryCalculatorConfigData,
} from '../features/salary-calculator/types/salaryCalculator.types';

export const salaryCalculatorService = {
  // Config
  getConfig: async (): Promise<SalaryCalculatorConfigData> => {
    const res = await api.get('/salary-calculator/config');
    return res.data.data;
  },

  updateConfig: async (data: Partial<SalaryCalculatorConfigData>): Promise<SalaryCalculatorConfigData> => {
    const res = await api.put('/salary-calculator/config', data);
    return res.data.data;
  },

  // Calculate
  calculate: async (params: {
    salaryBasis: SalaryBasis;
    inputAmount: number;
    employmentScheme: EmploymentScheme;
    deductionType: DeductionType;
    tdsPercent?: number;
    overrides?: Partial<SalaryCalculatorConfigData>;
  }): Promise<SalaryBreakdown> => {
    const res = await api.post('/salary-calculator/calculate', params);
    return res.data.data;
  },

  // Drafts
  saveDraft: async (data: {
    name: string;
    salaryBasis: SalaryBasis;
    inputAmount: number;
    employmentScheme: EmploymentScheme;
    deductionType: DeductionType;
    tdsPercent?: number;
    structureJson: SalaryBreakdown;
  }) => {
    const res = await api.post('/salary-calculator/drafts', data);
    return res.data.data;
  },

  getDrafts: async () => {
    const res = await api.get('/salary-calculator/drafts');
    return res.data.data;
  },

  getDraft: async (id: string) => {
    const res = await api.get(`/salary-calculator/drafts/${id}`);
    return res.data.data;
  },
};
