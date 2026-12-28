import { prisma } from '../config/prisma';

// ─── Types ────────────────────────────────────────────────────────────────────

export type SalaryBasis = 'MONTHLY_GROSS' | 'MONTHLY_CTC' | 'ANNUAL_CTC';
export type EmploymentScheme = 'GENERAL' | 'NAPS' | 'NATS' | 'BVOC' | 'FLEXI';
export type DeductionType = 'PF_ESIC' | 'PF_ESIC_PT' | 'TDS';

export interface SalaryCalculatorConfigData {
  basicPct?: number;
  hraPct?: number;
  conveyancePct?: number;
  medicalPct?: number;
  otherAllowPct?: number;
  bonusPct?: number;
  employerPfPct?: number;
  employeePfPct?: number;
  pfWageCeiling?: number;
  pfCapped?: boolean;
  employerEsicPct?: number;
  employeeEsicPct?: number;
  esicGrossLimit?: number;
  gratuityPct?: number;
  professionalTax?: number;
  labourWelfareFund?: number;
}

export interface CalculateParams {
  salaryBasis: SalaryBasis;
  inputAmount: number;
  employmentScheme: EmploymentScheme;
  deductionType: DeductionType;
  tdsPercent?: number;
  overrides?: Partial<SalaryCalculatorConfigData>;
  organizationId?: string;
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

// ─── Default Config ────────────────────────────────────────────────────────────

const DEFAULT_CONFIG: Required<SalaryCalculatorConfigData> = {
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

// ─── Helpers ──────────────────────────────────────────────────────────────────

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function prismaDecimalToNum(val: any): number {
  if (val === null || val === undefined) return 0;
  return parseFloat(val.toString());
}

function configFromPrisma(row: any): Required<SalaryCalculatorConfigData> {
  return {
    basicPct:          prismaDecimalToNum(row.basicPct),
    hraPct:            prismaDecimalToNum(row.hraPct),
    conveyancePct:     prismaDecimalToNum(row.conveyancePct),
    medicalPct:        prismaDecimalToNum(row.medicalPct),
    otherAllowPct:     prismaDecimalToNum(row.otherAllowPct),
    bonusPct:          prismaDecimalToNum(row.bonusPct),
    employerPfPct:     prismaDecimalToNum(row.employerPfPct),
    employeePfPct:     prismaDecimalToNum(row.employeePfPct),
    pfWageCeiling:     prismaDecimalToNum(row.pfWageCeiling),
    pfCapped:          row.pfCapped,
    employerEsicPct:   prismaDecimalToNum(row.employerEsicPct),
    employeeEsicPct:   prismaDecimalToNum(row.employeeEsicPct),
    esicGrossLimit:    prismaDecimalToNum(row.esicGrossLimit),
    gratuityPct:       prismaDecimalToNum(row.gratuityPct),
    professionalTax:   prismaDecimalToNum(row.professionalTax),
    labourWelfareFund: prismaDecimalToNum(row.labourWelfareFund),
  };
}

// ─── Service ──────────────────────────────────────────────────────────────────

export class SalaryCalculatorService {
  // ── Config ──────────────────────────────────────────────────────────────────

  async getConfig(organizationId: string): Promise<Required<SalaryCalculatorConfigData>> {
    try {
      const row = await (prisma as any).salaryCalculatorConfig.findUnique({
        where: { organizationId },
      });
      if (!row) {
        // Auto-seed default for this org
        const created = await (prisma as any).salaryCalculatorConfig.create({
          data: {
            organizationId,
            ...DEFAULT_CONFIG,
          },
        });
        return configFromPrisma(created);
      }
      return configFromPrisma(row);
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  async updateConfig(organizationId: string, data: Partial<SalaryCalculatorConfigData>): Promise<Required<SalaryCalculatorConfigData>> {
    const row = await (prisma as any).salaryCalculatorConfig.upsert({
      where: { organizationId },
      update: data,
      create: { organizationId, ...DEFAULT_CONFIG, ...data },
    });
    return configFromPrisma(row);
  }

  // ── Calculation Engine ───────────────────────────────────────────────────────

  async calculate(params: CalculateParams): Promise<SalaryBreakdown> {
    const { salaryBasis, inputAmount, employmentScheme, deductionType, tdsPercent = 0, overrides = {} } = params;

    // Fetch config from DB if org provided, else use defaults
    let cfg: Required<SalaryCalculatorConfigData>;
    if (params.organizationId) {
      const dbCfg = await this.getConfig(params.organizationId);
      cfg = { ...dbCfg, ...overrides };
    } else {
      cfg = { ...DEFAULT_CONFIG, ...overrides };
    }

    // Determine monthly gross
    let monthlyGross = 0;
    if (salaryBasis === 'MONTHLY_GROSS') {
      monthlyGross = inputAmount;
    } else if (salaryBasis === 'MONTHLY_CTC') {
      // Monthly CTC = Gross + Employer PF + Employer ESIC + Gratuity
      // Solve iteratively
      monthlyGross = this.grossFromMonthlyCTC(inputAmount, cfg, employmentScheme);
    } else {
      // Annual CTC → monthly CTC → gross
      const monthlyCTC = inputAmount / 12;
      monthlyGross = this.grossFromMonthlyCTC(monthlyCTC, cfg, employmentScheme);
    }

    monthlyGross = round2(monthlyGross);
    return this.computeBreakdown(monthlyGross, cfg, employmentScheme, deductionType, tdsPercent);
  }

  private grossFromMonthlyCTC(
    monthlyCTC: number,
    cfg: Required<SalaryCalculatorConfigData>,
    scheme: EmploymentScheme,
  ): number {
    // Iterative solver: gross = monthly_ctc - employer_contributions(gross)
    let gross = monthlyCTC * 0.88; // initial estimate
    for (let i = 0; i < 50; i++) {
      const { employerPf, employerEsic, gratuity } = this.employerContributions(gross, cfg, scheme);
      const newGross = monthlyCTC - employerPf - employerEsic - gratuity;
      if (Math.abs(newGross - gross) < 0.01) {
        gross = newGross;
        break;
      }
      gross = newGross;
    }
    return Math.max(0, gross);
  }

  private employerContributions(
    gross: number,
    cfg: Required<SalaryCalculatorConfigData>,
    scheme: EmploymentScheme,
  ): { employerPf: number; employerEsic: number; gratuity: number } {
    if (scheme === 'NAPS' || scheme === 'NATS') {
      return { employerPf: 0, employerEsic: 0, gratuity: 0 };
    }
    const basic = round2(gross * (cfg.basicPct / 100));
    const pfBase = cfg.pfCapped ? Math.min(basic, cfg.pfWageCeiling) : basic;
    const employerPf = round2(pfBase * (cfg.employerPfPct / 100));
    const esicApplicable = gross <= cfg.esicGrossLimit;
    const employerEsic = esicApplicable ? round2(gross * (cfg.employerEsicPct / 100)) : 0;
    const gratuity = round2(basic * (cfg.gratuityPct / 100));
    return { employerPf, employerEsic, gratuity };
  }

  computeBreakdown(
    monthlyGross: number,
    cfg: Required<SalaryCalculatorConfigData>,
    scheme: EmploymentScheme,
    deductionType: DeductionType,
    tdsPercent: number,
  ): SalaryBreakdown {
    // ── Earnings ──
    const basic = round2(monthlyGross * (cfg.basicPct / 100));
    const hra = round2(basic * (cfg.hraPct / 100));
    const conveyance = round2(monthlyGross * (cfg.conveyancePct / 100));
    const medical = round2(monthlyGross * (cfg.medicalPct / 100));
    const otherAllow = round2(monthlyGross * (cfg.otherAllowPct / 100));
    const bonus = round2(monthlyGross * (cfg.bonusPct / 100));
    // Special allowance = remainder
    const allocatedEarnings = basic + hra + conveyance + medical + otherAllow + bonus;
    const specialAllowance = round2(Math.max(0, monthlyGross - allocatedEarnings));

    // ── PF/ESIC eligibility ──
    const pfApplicable = scheme !== 'NAPS' && scheme !== 'NATS';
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
    const { employerPf, employerEsic, gratuity } = this.employerContributions(monthlyGross, cfg, scheme);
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

  // ── Drafts ──────────────────────────────────────────────────────────────────

  async saveDraft(organizationId: string, data: {
    name: string;
    salaryBasis: SalaryBasis;
    inputAmount: number;
    employmentScheme: EmploymentScheme;
    deductionType: DeductionType;
    tdsPercent?: number;
    structureJson: SalaryBreakdown;
    createdBy?: string;
  }) {
    return (prisma as any).salaryCalculatorDraft.create({
      data: {
        organizationId,
        name: data.name,
        salaryBasis: data.salaryBasis,
        inputAmount: data.inputAmount,
        employmentScheme: data.employmentScheme,
        deductionType: data.deductionType,
        tdsPercent: data.tdsPercent ?? null,
        structureJson: data.structureJson as any,
        createdBy: data.createdBy ?? null,
      },
    });
  }

  async getDrafts(organizationId: string) {
    return (prisma as any).salaryCalculatorDraft.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getDraft(id: string) {
    return (prisma as any).salaryCalculatorDraft.findUnique({ where: { id } });
  }
}
