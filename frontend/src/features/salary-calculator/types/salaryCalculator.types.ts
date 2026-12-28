// ─── Shared Types for Salary Calculator ─────────────────────────────────────

export type SalaryBasis = 'MONTHLY_GROSS' | 'MONTHLY_CTC' | 'ANNUAL_CTC';
export type EmploymentScheme = 'GENERAL' | 'NAPS' | 'NATS' | 'BVOC' | 'FLEXI';
export type DeductionType = 'PF_ESIC' | 'PF_ESIC_PT' | 'TDS';

export interface SalaryCalculatorConfigData {
  basicPct: number;
  hraPct: number;        // % of basic
  conveyancePct: number;
  medicalPct: number;
  otherAllowPct: number;
  bonusPct: number;
  employerPfPct: number;
  employeePfPct: number;
  pfWageCeiling: number;
  pfCapped: boolean;
  employerEsicPct: number;
  employeeEsicPct: number;
  esicGrossLimit: number;
  gratuityPct: number;
  professionalTax: number;
  labourWelfareFund: number;
}

export interface SalaryBreakdown {
  // Earnings
  basicSalary: number;
  hra: number;
  specialAllowance: number;
  conveyanceAllowance: number;
  medicalAllowance: number;
  otherAllowance: number;
  bonus: number;
  monthlyGross: number;

  // Employee Deductions
  employeePf: number;
  employeeEsic: number;
  professionalTax: number;
  labourWelfareFund: number;
  tds: number;
  totalDeductions: number;

  // Employer Contributions
  employerPf: number;
  employerEsic: number;
  gratuity: number;
  totalEmployerContribution: number;

  // Summary
  monthlyNetSalary: number;
  annualGross: number;
  annualCTC: number;

  // Flags
  pfApplicable: boolean;
  esicApplicable: boolean;
}

export interface CalculatorState {
  salaryType: 'MONTHLY' | 'ANNUAL';
  salaryBasis: SalaryBasis;
  inputAmount: string;
  employmentScheme: EmploymentScheme;
  deductionType: DeductionType;
  tdsPercent: string;
  customTds: boolean;
}
