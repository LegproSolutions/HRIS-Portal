import { useMemo } from 'react';
import type {
  SalaryBasis,
  EmploymentScheme,
  DeductionType,
  SalaryBreakdown,
  SalaryCalculatorConfigData,
} from '../types/salaryCalculator.types';

// ─── Default Configuration ────────────────────────────────────────────────────

export const DEFAULT_CONFIG: SalaryCalculatorConfigData = {
  basicPct: 40,
  hraPct: 50,           // % of basic
  conveyancePct: 0,
  medicalPct: 0,
  otherAllowPct: 0,
  bonusPct: 0,
  employerPfPct: 12,
  employeePfPct: 12,
  pfWageCeiling: 15000,
  pfCapped: true,
  employerEsicPct: 3.25,
  employeeEsicPct: 0.75,
  esicGrossLimit: 21000,
  gratuityPct: 4.81,
  professionalTax: 200,
  labourWelfareFund: 25,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ─── Reverse-solve Gross from Monthly CTC ────────────────────────────────────

function grossFromMonthlyCTC(
  monthlyCTC: number,
  cfg: SalaryCalculatorConfigData,
  scheme: EmploymentScheme,
): number {
  if (scheme === 'NAPS' || scheme === 'NATS') return monthlyCTC; // No employer contributions
  let gross = monthlyCTC * 0.88;
  for (let i = 0; i < 60; i++) {
    const basic = gross * (cfg.basicPct / 100);
    const pfBase = cfg.pfCapped ? Math.min(basic, cfg.pfWageCeiling) : basic;
    const employerPf = pfBase * (cfg.employerPfPct / 100);
    const esicApplicable = gross <= cfg.esicGrossLimit;
    const employerEsic = esicApplicable ? gross * (cfg.employerEsicPct / 100) : 0;
    const gratuity = basic * (cfg.gratuityPct / 100);
    const newGross = monthlyCTC - employerPf - employerEsic - gratuity;
    if (Math.abs(newGross - gross) < 0.01) { gross = newGross; break; }
    gross = newGross;
  }
  return Math.max(0, gross);
}

// ─── Core Calculation ─────────────────────────────────────────────────────────

export function computeSalaryBreakdown(
  salaryBasis: SalaryBasis,
  inputAmount: number,
  employmentScheme: EmploymentScheme,
  deductionType: DeductionType,
  tdsPercent: number,
  cfg: SalaryCalculatorConfigData,
): SalaryBreakdown {
  if (!inputAmount || inputAmount <= 0) {
    return emptyBreakdown();
  }

  // Resolve monthly gross
  let monthlyGross = 0;
  if (salaryBasis === 'MONTHLY_GROSS') {
    monthlyGross = inputAmount;
  } else if (salaryBasis === 'MONTHLY_CTC') {
    monthlyGross = grossFromMonthlyCTC(inputAmount, cfg, employmentScheme);
  } else {
    // ANNUAL_CTC
    const monthlyCTC = inputAmount / 12;
    monthlyGross = grossFromMonthlyCTC(monthlyCTC, cfg, employmentScheme);
  }
  monthlyGross = round2(monthlyGross);

  // ── Earnings ──
  const basic = round2(monthlyGross * (cfg.basicPct / 100));
  const hra = round2(basic * (cfg.hraPct / 100));
  const conveyance = round2(monthlyGross * (cfg.conveyancePct / 100));
  const medical = round2(monthlyGross * (cfg.medicalPct / 100));
  const otherAllow = round2(monthlyGross * (cfg.otherAllowPct / 100));
  const bonus = round2(monthlyGross * (cfg.bonusPct / 100));
  const allocatedEarnings = basic + hra + conveyance + medical + otherAllow + bonus;
  const specialAllowance = round2(Math.max(0, monthlyGross - allocatedEarnings));

  // ── PF/ESIC eligibility ──
  const pfApplicable = employmentScheme !== 'NAPS' && employmentScheme !== 'NATS';
  const esicApplicable = pfApplicable && monthlyGross <= cfg.esicGrossLimit;

  // ── Employee Deductions ──
  let employeePf = 0;
  let employeeEsic = 0;
  let pt = 0;
  let lwf = 0;
  let tds = 0;

  if (deductionType === 'PF_ESIC' || deductionType === 'PF_ESIC_PT') {
    if (pfApplicable) {
      const pfBase = cfg.pfCapped ? Math.min(basic, cfg.pfWageCeiling) : basic;
      employeePf = round2(pfBase * (cfg.employeePfPct / 100));
    }
    if (esicApplicable) {
      employeeEsic = round2(monthlyGross * (cfg.employeeEsicPct / 100));
    }
    if (deductionType === 'PF_ESIC_PT') {
      pt = cfg.professionalTax;
      lwf = cfg.labourWelfareFund;
    }
  } else if (deductionType === 'TDS') {
    tds = round2(monthlyGross * (tdsPercent / 100));
  }

  const totalDeductions = round2(employeePf + employeeEsic + pt + lwf + tds);

  // ── Employer Contributions ──
  let employerPf = 0;
  let employerEsic = 0;
  let gratuity = 0;

  if (pfApplicable) {
    const pfBase = cfg.pfCapped ? Math.min(basic, cfg.pfWageCeiling) : basic;
    employerPf = round2(pfBase * (cfg.employerPfPct / 100));
    if (esicApplicable) {
      employerEsic = round2(monthlyGross * (cfg.employerEsicPct / 100));
    }
    gratuity = round2(basic * (cfg.gratuityPct / 100));
  }

  const totalEmployerContribution = round2(employerPf + employerEsic + gratuity);

  // ── Summary ──
  const monthlyNetSalary = round2(monthlyGross - totalDeductions);
  const annualGross = round2(monthlyGross * 12);
  const annualCTC = round2((monthlyGross + totalEmployerContribution) * 12);

  return {
    basicSalary: basic,
    hra,
    specialAllowance,
    conveyanceAllowance: conveyance,
    medicalAllowance: medical,
    otherAllowance: otherAllow,
    bonus,
    monthlyGross,
    employeePf,
    employeeEsic,
    professionalTax: pt,
    labourWelfareFund: lwf,
    tds,
    totalDeductions,
    employerPf,
    employerEsic,
    gratuity,
    totalEmployerContribution,
    monthlyNetSalary,
    annualGross,
    annualCTC,
    pfApplicable,
    esicApplicable,
  };
}

function emptyBreakdown(): SalaryBreakdown {
  return {
    basicSalary: 0, hra: 0, specialAllowance: 0, conveyanceAllowance: 0,
    medicalAllowance: 0, otherAllowance: 0, bonus: 0, monthlyGross: 0,
    employeePf: 0, employeeEsic: 0, professionalTax: 0, labourWelfareFund: 0,
    tds: 0, totalDeductions: 0,
    employerPf: 0, employerEsic: 0, gratuity: 0, totalEmployerContribution: 0,
    monthlyNetSalary: 0, annualGross: 0, annualCTC: 0,
    pfApplicable: true, esicApplicable: false,
  };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

interface UseSalaryCalculatorProps {
  salaryBasis: SalaryBasis;
  inputAmount: number;
  employmentScheme: EmploymentScheme;
  deductionType: DeductionType;
  tdsPercent: number;
  config: SalaryCalculatorConfigData;
}

export function useSalaryCalculator({
  salaryBasis,
  inputAmount,
  employmentScheme,
  deductionType,
  tdsPercent,
  config,
}: UseSalaryCalculatorProps): SalaryBreakdown {
  return useMemo(
    () =>
      computeSalaryBreakdown(
        salaryBasis,
        inputAmount,
        employmentScheme,
        deductionType,
        tdsPercent,
        config,
      ),
    [salaryBasis, inputAmount, employmentScheme, deductionType, tdsPercent, config],
  );
}
