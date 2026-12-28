import { prisma } from '../config/prisma';
import { QueryOptions } from '../utils/prismaHelper';
import { ApprovalStatus } from '@prisma/client';

const db = prisma as any;

export class PerformanceService {
  // Goals
  async createGoal(data: any) {
    return db.performanceGoal.create({
      data: {
        ...data,
        targetDate: new Date(data.targetDate),
      },
    });
  }

  async getGoals(options: QueryOptions) {
    const [goals, total] = await Promise.all([
      db.performanceGoal.findMany({
        ...options,
        include: { employee: true },
      }),
      db.performanceGoal.count({ where: options.where }),
    ]);
    return { goals, total };
  }

  async updateGoal(id: string, data: any) {
    const updateData = { ...data };
    if (data.targetDate) updateData.targetDate = new Date(data.targetDate);
    return db.performanceGoal.update({
      where: { id },
      data: updateData,
    });
  }

  // Reviews
  async createReview(data: any) {
    const { ratings, ...reviewData } = data;
    return db.performanceReview.create({
      data: {
        ...reviewData,
        ratings: {
          create: ratings, // Array of category, rating, comments
        },
      },
      include: { ratings: true },
    });
  }

  async getReviews(options: QueryOptions) {
    const [reviews, total] = await Promise.all([
      db.performanceReview.findMany({
        ...options,
        include: { employee: true, reviewer: true, ratings: true },
      }),
      db.performanceReview.count({ where: options.where }),
    ]);
    return { reviews, total };
  }

  // Mobility - Jobs
  async createJob(data: any) {
    return prisma.internalJob.create({
      data: {
        ...data,
        closingDate: new Date(data.closingDate),
      },
    });
  }

  async getJobs(options: QueryOptions) {
    const [jobs, total] = await Promise.all([
      prisma.internalJob.findMany(options),
      prisma.internalJob.count({ where: options.where }),
    ]);
    return { jobs, total };
  }

  // Mobility - Promotions
  async createPromotion(data: any) {
    return prisma.promotion.create({
      data: {
        ...data,
        effectiveDate: new Date(data.effectiveDate),
      },
    });
  }

  async getPromotions(options: QueryOptions) {
    const [promotions, total] = await Promise.all([
      prisma.promotion.findMany({
        ...options,
        include: { employee: true },
      }),
      prisma.promotion.count({ where: options.where }),
    ]);
    return { promotions, total };
  }

  async updatePromotionStatus(id: string, status: ApprovalStatus, approvedBy: string) {
    return prisma.$transaction(async (tx) => {
      const promotion = await tx.promotion.update({
        where: { id },
        data: { status, approvedBy },
      });

      // If approved, update designation and salary on Employee profile
      if (status === ApprovalStatus.APPROVED) {
        if (promotion.newDesignationId) {
          await tx.employee.update({
            where: { id: promotion.employeeId },
            data: {
              designationId: promotion.newDesignationId,
              ...(promotion.newSalary ? { currentSalary: Number(promotion.newSalary) } : {})
            },
          });
        }
      }

      return promotion;
    });
  }

  // Mobility - Transfers
  async createTransfer(data: any) {
    return prisma.transfer.create({
      data: {
        ...data,
        effectiveDate: new Date(data.effectiveDate),
      },
    });
  }

  async getTransfers(options: QueryOptions) {
    const [transfers, total] = await Promise.all([
      prisma.transfer.findMany({
        ...options,
        include: { employee: true },
      }),
      prisma.transfer.count({ where: options.where }),
    ]);
    return { transfers, total };
  }

  async updateTransferStatus(id: string, status: ApprovalStatus, approvedBy: string) {
    return prisma.$transaction(async (tx) => {
      const transfer = await tx.transfer.update({
        where: { id },
        data: { status, approvedBy },
      });

      if (status === ApprovalStatus.APPROVED && transfer.toDepartmentId) {
        await tx.employee.update({
          where: { id: transfer.employeeId },
          data: { departmentId: transfer.toDepartmentId },
        });
      }

      return transfer;
    });
  }
}
