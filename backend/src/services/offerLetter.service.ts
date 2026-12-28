import { prisma } from '../config/prisma';
import { LetterStatus, LetterType } from '@prisma/client';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface OfferLetterPayload {
  candidateName: string;
  candidateEmail: string;
  candidateMobile?: string;
  gender?: string;
  dob?: string;
  address?: string;
  employeeCode?: string;
  designation: string;
  department?: string;
  clientName?: string;
  employmentType?: string;
  reportingManager?: string;
  workLocation?: string;
  joiningDate?: string;
  probationPeriod?: string;
  companyName?: string;
  companyAddress?: string;
  hrName?: string;
  refNumber?: string;
  annualCTC?: number;
  salaryJson?: any;
  generatedBy?: string;
  isBulk?: boolean;
  bulkBatchId?: string;
}

export interface OfferLetterStats {
  total: number;
  generated: number;
  sent: number;
  failed: number;
  draft: number;
  totalSent: number;
  accepted: number;
  rejected: number;
  thankYou: number;
  pending: number;
}

// ─── Service ─────────────────────────────────────────────────────────────────

export class OfferLetterService {

  // ── Get org helper ────────────────────────────────────────────────────────

  private async resolveOrgId(userId: string): Promise<string> {
    if (userId === 'mock-user-id') {
      const org = await prisma.organization.findFirst();
      if (!org) throw new Error('No organization found');
      return org.id;
    }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { organizationId: true },
    });
    if (!user) throw new Error('User not found');
    return user.organizationId;
  }

  // ── Create single offer letter record ─────────────────────────────────────

  async create(orgId: string, payload: OfferLetterPayload) {
    const record = await (prisma as any).offerLetterRecord.create({
      data: {
        organizationId: orgId,
        ...payload,
        annualCTC: payload.annualCTC ?? null,
        status: 'GENERATED' as LetterStatus,
        generatedAt: new Date(),
      },
    });

    // Audit log
    await this.addAuditLog(orgId, record.id, 'OFFER_LETTER', 'GENERATED', payload.generatedBy);

    return record;
  }

  // ── Create bulk offer letter records ──────────────────────────────────────

  async createBulk(orgId: string, rows: OfferLetterPayload[], batchId: string) {
    const results: { success: boolean; email: string; id?: string; error?: string }[] = [];

    for (const row of rows) {
      try {
        const record = await (prisma as any).offerLetterRecord.create({
          data: {
            organizationId: orgId,
            ...row,
            annualCTC: row.annualCTC ?? null,
            isBulk: true,
            bulkBatchId: batchId,
            status: 'GENERATED' as LetterStatus,
            generatedAt: new Date(),
          },
        });
        results.push({ success: true, email: row.candidateEmail, id: record.id });
      } catch (err: any) {
        results.push({ success: false, email: row.candidateEmail, error: err.message });
      }
    }

    return results;
  }

  // ── Get all offer letters for an org ──────────────────────────────────────

  async getAll(orgId: string, filters?: { status?: string; search?: string; supervisorClientName?: string }) {
    const where: any = { organizationId: orgId };

    if (filters?.supervisorClientName) {
      where.clientName = filters.supervisorClientName;
      where.status = 'ACCEPTED';
    } else {
      if (filters?.status && filters.status !== 'ALL') {
        where.status = filters.status as LetterStatus;
      }
    }

    if (filters?.search) {
      where.OR = [
        { candidateName: { contains: filters.search, mode: 'insensitive' } },
        { candidateEmail: { contains: filters.search, mode: 'insensitive' } },
        { designation: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const records = await (prisma as any).offerLetterRecord.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    const emails = records.map((r: any) => r.candidateEmail);
    const [employees, onboardingApps] = await Promise.all([
      prisma.employee.findMany({
        where: { email: { in: emails } }
      }),
      prisma.onboardingApplication.findMany({
        where: { email: { in: emails } }
      })
    ]);

    return records.map((record: any) => {
      let employeeStatus = 'Waiting for Supervisor';

      const empExists = employees.some((e: any) => e.email === record.candidateEmail);
      if (empExists) {
        employeeStatus = 'Employee Created';
        const app = onboardingApps.find((a: any) => a.email === record.candidateEmail);
        if (app) {
          if (app.status === 'APPROVED') {
            employeeStatus = 'Onboarding Completed';
          } else if (['SUBMITTED', 'UNDER_VERIFICATION', 'CHANGES_REQUESTED', 'RESUBMITTED'].includes(app.status)) {
            employeeStatus = 'Onboarding Started';
          }
        }
      }

      return {
        ...record,
        employeeStatus
      };
    });
  }

  // ── Get single record ─────────────────────────────────────────────────────

  async getById(id: string) {
    return (prisma as any).offerLetterRecord.findUnique({ where: { id } });
  }

  // ── Mark as sent ──────────────────────────────────────────────────────────

  async markSent(id: string, sentTo: string, performedBy?: string) {
    const record = await (prisma as any).offerLetterRecord.update({
      where: { id },
      data: { status: 'SENT' as LetterStatus, sentAt: new Date(), sentTo },
    });
    await this.addAuditLog(record.organizationId, id, 'OFFER_LETTER', 'SENT', performedBy);
    return record;
  }

  // ── Revoke ────────────────────────────────────────────────────────────────

  async revoke(id: string, performedBy?: string) {
    const record = await (prisma as any).offerLetterRecord.update({
      where: { id },
      data: { status: 'REVOKED' as LetterStatus },
    });
    await this.addAuditLog(record.organizationId, id, 'OFFER_LETTER', 'REVOKED', performedBy);
    return record;
  }

  async getStats(orgId: string, supervisorClientName?: string): Promise<any> {
    if (supervisorClientName) {
      const accepted = await (prisma as any).offerLetterRecord.count({
        where: { organizationId: orgId, clientName: supervisorClientName, status: 'ACCEPTED' }
      });
      return {
        total: accepted,
        generated: 0,
        sent: 0,
        viewed: 0,
        accepted,
        rejected: 0,
        thankYou: 0,
        expired: 0,
        failed: 0,
        draft: 0,
        pending: 0
      };
    }

    const [total, generated, sent, failed, draft, accepted, rejected, thankYou, viewed, expired] = await Promise.all([
      (prisma as any).offerLetterRecord.count({ where: { organizationId: orgId } }),
      (prisma as any).offerLetterRecord.count({ where: { organizationId: orgId, status: 'GENERATED' } }),
      (prisma as any).offerLetterRecord.count({ where: { organizationId: orgId, status: 'SENT' } }),
      (prisma as any).offerLetterRecord.count({ where: { organizationId: orgId, status: 'FAILED' } }),
      (prisma as any).offerLetterRecord.count({ where: { organizationId: orgId, status: 'DRAFT' } }),
      (prisma as any).offerLetterRecord.count({ where: { organizationId: orgId, status: 'ACCEPTED' } }),
      (prisma as any).offerLetterRecord.count({ where: { organizationId: orgId, status: 'REJECTED' } }),
      (prisma as any).offerLetterRecord.count({ where: { organizationId: orgId, status: 'THANK_YOU_RESPONSE' } }),
      (prisma as any).offerLetterRecord.count({ where: { organizationId: orgId, status: 'VIEWED' } }),
      (prisma as any).offerLetterRecord.count({ where: { organizationId: orgId, status: 'EXPIRED' } }),
    ]);
    return {
      total,
      generated,
      sent,
      viewed,
      accepted,
      rejected,
      thankYou,
      expired,
      failed,
      draft,
      pending: sent + viewed
    };
  }

  // ── Audit log helper ──────────────────────────────────────────────────────

  private async addAuditLog(orgId: string, letterId: string, letterType: string, action: string, performedBy?: string) {
    try {
      await (prisma as any).documentAuditLog.create({
        data: {
          organizationId: orgId,
          letterType: letterType as LetterType,
          letterId,
          action,
          performedBy: performedBy ?? 'system',
          performedAt: new Date(),
        },
      });
    } catch {
      // Audit log failures are non-critical
    }
  }
}
