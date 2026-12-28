import { prisma } from '../config/prisma';
import { QueryOptions } from '../utils/prismaHelper';

const db = prisma as any;

export class OnboardingService {
  // Preboarding Candidates
  async createCandidate(data: any) {
    return db.preboardingCandidate.create({
      data: {
        ...data,
        offerDate: new Date(data.offerDate),
        joiningDate: new Date(data.joiningDate),
      },
    });
  }

  async getAllCandidates(options: QueryOptions) {
    const [candidates, total] = await Promise.all([
      db.preboardingCandidate.findMany(options),
      db.preboardingCandidate.count({ where: options.where }),
    ]);
    return { candidates, total };
  }

  async updateCandidate(id: string, data: any) {
    const updateData = { ...data };
    if (data.offerDate) updateData.offerDate = new Date(data.offerDate);
    if (data.joiningDate) updateData.joiningDate = new Date(data.joiningDate);
    return db.preboardingCandidate.update({
      where: { id },
      data: updateData,
    });
  }

  // Onboarding Checklists
  async createChecklistItem(data: any) {
    return db.onboardingChecklistItem.create({
      data: {
        ...data,
        dueDate: new Date(data.dueDate),
      },
    });
  }

  async getChecklistForEmployee(employeeId: string) {
    return db.onboardingChecklistItem.findMany({
      where: { employeeId },
      orderBy: { dueDate: 'asc' },
    });
  }

  async updateChecklistItem(id: string, completed: boolean) {
    return db.onboardingChecklistItem.update({
      where: { id },
      data: { completed },
    });
  }
}
