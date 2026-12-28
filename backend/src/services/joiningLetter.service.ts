import { prisma } from '../config/prisma';
import { LetterType } from '@prisma/client';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface JoiningLetterPayload {
  employeeId?: string;
  employeeName: string;
  employeeEmail: string;
  employeeCode?: string;
  designation?: string;
  department?: string;
  clientName?: string;
  employmentType?: string;
  reportingManager?: string;
  workLocation?: string;
  joiningDate?: string;
  companyName?: string;
  annualCTC?: number;
  salaryJson?: any;
  onboardingId?: string;
  generatedBy?: string;
}

export interface JoiningLetterStats {
  total: number;
  generated: number;
  sent: number;
  pending: number;
}

// ─── Service ─────────────────────────────────────────────────────────────────

export class JoiningLetterService {

  // ── Auto-generate on onboarding approval ──────────────────────────────────

  async generateForEmployee(orgId: string, payload: JoiningLetterPayload) {
    const record = await (prisma as any).joiningLetterRecord.create({
      data: {
        organizationId: orgId,
        ...payload,
        annualCTC: payload.annualCTC ?? null,
        status: 'GENERATED',
        generatedAt: new Date(),
      },
    });

    await this.addAuditLog(orgId, record.id, 'GENERATED', payload.generatedBy ?? 'system');
    return record;
  }

  // ── List all joining letters (HR view) ────────────────────────────────────

  async getAll(orgId: string, filters?: { status?: string; search?: string }) {
    const where: any = { organizationId: orgId };

    if (filters?.status && filters.status !== 'ALL') {
      where.status = filters.status;
    }
    if (filters?.search) {
      where.OR = [
        { employeeName: { contains: filters.search, mode: 'insensitive' } },
        { employeeEmail: { contains: filters.search, mode: 'insensitive' } },
        { designation: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    return (prisma as any).joiningLetterRecord.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
  }

  // ── Get by employee (for employee portal) ─────────────────────────────────

  async getByEmployee(employeeId: string) {
    return (prisma as any).joiningLetterRecord.findMany({
      where: { employeeId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── Get by email (fallback lookup) ────────────────────────────────────────

  async getByEmail(email: string) {
    return (prisma as any).joiningLetterRecord.findMany({
      where: { employeeEmail: email },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── Get single ────────────────────────────────────────────────────────────

  async getById(id: string) {
    return (prisma as any).joiningLetterRecord.findUnique({ where: { id } });
  }

  // ── Mark as sent ──────────────────────────────────────────────────────────

  async markSent(id: string, performedBy?: string) {
    const record = await (prisma as any).joiningLetterRecord.update({
      where: { id },
      data: { status: 'SENT', sentAt: new Date() },
    });
    await this.addAuditLog(record.organizationId, id, 'SENT', performedBy);
    return record;
  }

  // ── Dashboard stats ───────────────────────────────────────────────────────

  async getStats(orgId: string): Promise<JoiningLetterStats> {
    const [total, generated, sent] = await Promise.all([
      (prisma as any).joiningLetterRecord.count({ where: { organizationId: orgId } }),
      (prisma as any).joiningLetterRecord.count({ where: { organizationId: orgId, status: 'GENERATED' } }),
      (prisma as any).joiningLetterRecord.count({ where: { organizationId: orgId, status: 'SENT' } }),
    ]);
    return { total, generated, sent, pending: generated };
  }

  // ── Audit log ─────────────────────────────────────────────────────────────

  private async addAuditLog(orgId: string, letterId: string, action: string, performedBy?: string) {
    try {
      await (prisma as any).documentAuditLog.create({
        data: {
          organizationId: orgId,
          letterType: 'JOINING_LETTER' as LetterType,
          letterId,
          action,
          performedBy: performedBy ?? 'system',
          performedAt: new Date(),
        },
      });
    } catch {
      // Non-critical
    }
  }
}
