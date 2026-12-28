import { prisma } from '../config/prisma';
import { QueryOptions } from '../utils/prismaHelper';
import { ExitStatus, PayrollStatus, Prisma } from '@prisma/client';

const db = prisma as any;

export class PayrollService {
  // Salary Components
  async createComponent(data: any) {
    return db.salaryComponent.create({ data });
  }

  async getComponents() {
    return db.salaryComponent.findMany();
  }

  async updateComponent(id: string, data: any) {
    return db.salaryComponent.update({ where: { id }, data });
  }

  // Payroll Processing
  async processPayroll(data: { organizationId: string; month: number; year: number; }) {
    const { organizationId, month, year } = data;
    
    // Fetch all active employees
    const employees = await prisma.employee.findMany({
      where: { organizationId, status: 'ACTIVE' },
    });

    const processedRecords = [];
    const payPeriodStart = new Date(year, month - 1, 1);
    const payPeriodEnd = new Date(year, month, 0, 23, 59, 59);

    for (const emp of employees) {
      // ── Fetch the active (primary, non-deleted) bank account for salary credit ──
      const activeBankAccount = await (prisma as any).bankAccount.findFirst({
        where: {
          employeeId: emp.id,
          isPrimary: true,
          deletedAt: null,
        },
        select: {
          id: true,
          bankName: true,
          accountNumber: true,
          ifscCode: true,
          accountHolderName: true,
          isVerified: true,
        },
      });

      // Calculate present days in month
      const presentCount = await prisma.attendance.count({
        where: {
          employeeId: emp.id,
          date: { gte: payPeriodStart, lte: payPeriodEnd },
          status: 'PRESENT'
        }
      });

      // Calculate leave days
      const leaveCount = await prisma.attendance.count({
        where: {
          employeeId: emp.id,
          date: { gte: payPeriodStart, lte: payPeriodEnd },
          status: 'ON_LEAVE'
        }
      });

      const workingDays = 26; // Standard payroll cycle working days
      const presentDays = presentCount;
      const lopDays = Math.max(0, workingDays - presentDays - leaveCount);

      const annualSalary = Number((emp as any).currentSalary || (emp as any).salary || 600000);
      const basic = annualSalary / 12;
      const allowances = basic * 0.4 + 12000; // standard allowances
      const pf = basic * 0.12;
      const tax = basic * 0.10;
      const deductions = pf + tax + 200;

      // Deduct for Loss of Pay days
      const lopDeduction = (basic / workingDays) * lopDays;
      const grossEarnings = basic + allowances;
      const totalDeductions = deductions + lopDeduction;
      const netSalary = Math.max(0, grossEarnings - totalDeductions);

      // Build salary credit bank info to store alongside payroll record
      const salaryCreditBank = activeBankAccount
        ? {
            bankAccountId: activeBankAccount.id,
            bankName: activeBankAccount.bankName,
            // Mask all but last 4 digits for audit storage
            maskedAccountNumber: activeBankAccount.accountNumber.replace(/.(?=.{4})/g, 'X'),
            ifscCode: activeBankAccount.ifscCode,
            accountHolderName: activeBankAccount.accountHolderName,
            isVerified: activeBankAccount.isVerified,
          }
        : null;

      const record = await prisma.payroll.upsert({
        where: {
          organizationId_employeeId_month_year: {
            organizationId,
            employeeId: emp.id,
            month,
            year,
          },
        },
        update: {
          payPeriodStart,
          payPeriodEnd,
          workingDays,
          presentDays: new Prisma.Decimal(presentDays),
          lopDays: new Prisma.Decimal(lopDays),
          basicSalary: new Prisma.Decimal(basic),
          grossEarnings: new Prisma.Decimal(grossEarnings),
          totalDeductions: new Prisma.Decimal(totalDeductions),
          netSalary: new Prisma.Decimal(netSalary),
          status: 'DRAFT',
          // Store active bank account snapshot at time of payroll processing
          earnings: { salaryCreditBank },
        },
        create: {
          organizationId,
          employeeId: emp.id,
          month,
          year,
          payPeriodStart,
          payPeriodEnd,
          workingDays,
          presentDays: new Prisma.Decimal(presentDays),
          lopDays: new Prisma.Decimal(lopDays),
          basicSalary: new Prisma.Decimal(basic),
          grossEarnings: new Prisma.Decimal(grossEarnings),
          totalDeductions: new Prisma.Decimal(totalDeductions),
          netSalary: new Prisma.Decimal(netSalary),
          status: 'DRAFT',
          // Store active bank account snapshot at time of payroll processing
          earnings: { salaryCreditBank },
        },
      });

      processedRecords.push({ ...record, salaryCreditBank });
    }

    return processedRecords;
  }

  async getPayrollRecords(options: QueryOptions) {
    const [records, total] = await Promise.all([
      prisma.payroll.findMany({
        ...options,
        include: { employee: true },
      }),
      prisma.payroll.count({ where: options.where }),
    ]);
    return { records, total };
  }

  async updatePayrollStatus(id: string, status: PayrollStatus) {
    return prisma.payroll.update({
      where: { id },
      data: { status },
    });
  }

  // ─── Exit Management ──────────────────────────────────────────────
  async initiateExit(data: any) {
    return prisma.$transaction(async (tx) => {
      const exit = await (tx as any).exitRecord.create({
        data: {
          ...data,
          lastWorkingDay: new Date(data.lastWorkingDay),
        },
      });

      const org = await tx.organization.findFirst();
      if (!org) throw new Error('No default organization found');
      // Write Audit Log
      await tx.auditLog.create({
        data: {
          organizationId: org.id,
          action: 'EXIT_INITIATE',
          module: 'PAYROLL',
          resourceType: 'ExitRecord',
          resourceId: exit.id,
        },
      });

      return exit;
    });
  }

  async getExits(options: QueryOptions) {
    const [exits, total] = await Promise.all([
      db.exitRecord.findMany({
        ...options,
        include: { employee: true },
      }),
      db.exitRecord.count({ where: options.where }),
    ]);
    return { exits, total };
  }

  async updateExitStatus(id: string, status: ExitStatus, clearanceProgress?: number) {
    return db.exitRecord.update({
      where: { id },
      data: {
        status,
        clearanceProgress: clearanceProgress !== undefined ? clearanceProgress : undefined,
      },
    });
  }
}
