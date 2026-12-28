import { Request, Response, NextFunction } from 'express';
import { JoiningLetterService } from '../services/joiningLetter.service';
import { successResponse, errorResponse } from '../utils/response';
import { prisma } from '../config/prisma';

const service = new JoiningLetterService();

async function getOrgId(req: Request): Promise<string> {
  const user = (req as any).user;
  if (!user) throw new Error('Unauthorized');
  if (user.id === 'mock-user-id') {
    const org = await prisma.organization.findFirst();
    if (!org) throw new Error('No organization found');
    return org.id;
  }
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { organizationId: true },
  });
  if (!dbUser) throw new Error('User not found');
  return dbUser.organizationId;
}


export class JoiningLetterController {

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await getOrgId(req);
      const records = await service.getAll(orgId, {
        status: req.query.status as string,
        search: req.query.search as string,
      });
      return successResponse(res, records, 'Joining letters retrieved');
    } catch (err) { next(err); }
  }

  async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await service.getById(req.params.id);
      if (!record) return errorResponse(res, 'Joining letter not found', 404);
      return successResponse(res, record, 'Joining letter retrieved');
    } catch (err) { next(err); }
  }

  // Employee's own joining letter
  async getMine(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) return errorResponse(res, 'Unauthorized', 401);

      let records: any[] = [];

      // Look up employee through User record
      const userRecord = await prisma.user.findUnique({
        where: { id: userId },
        select: { employeeId: true, email: true },
      });

      if (userRecord?.employeeId) {
        const emp = await prisma.employee.findUnique({
          where: { id: userRecord.employeeId },
          select: { id: true, email: true },
        });
        if (emp) {
          records = await service.getByEmployee(emp.id);
          if (records.length === 0) records = await service.getByEmail(emp.email);
        }
      } else if (userRecord?.email) {
        records = await service.getByEmail(userRecord.email);
      }

      return successResponse(res, records, 'Your joining letters retrieved');
    } catch (err) { next(err); }
  }


  async stats(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await getOrgId(req);
      const data = await service.getStats(orgId);
      return successResponse(res, data, 'Stats retrieved');
    } catch (err) { next(err); }
  }

  async send(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await service.markSent(req.params.id, (req as any).user?.email);
      return successResponse(res, record, 'Joining letter marked as sent');
    } catch (err) { next(err); }
  }
}
