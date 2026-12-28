import { prisma } from '../config/prisma';
import { QueryOptions } from '../utils/prismaHelper';

export class OrgService {
  // ─── Organizations ──────────────────────────────────────────────
  async createOrg(data: any) {
    return prisma.organization.create({ data });
  }

  async getOrgById(id: string) {
    return prisma.organization.findUnique({ where: { id } });
  }

  async getAllOrgs(options: QueryOptions) {
    const [organizations, total] = await Promise.all([
      prisma.organization.findMany(options),
      prisma.organization.count({ where: options.where }),
    ]);
    return { organizations, total };
  }

  async updateOrg(id: string, data: any) {
    return prisma.organization.update({ where: { id }, data });
  }

  // ─── Departments ────────────────────────────────────────────────
  async createDept(data: any) {
    return prisma.department.create({ data });
  }

  async getDeptById(id: string) {
    return prisma.department.findUnique({
      where: { id },
      include: { organization: true, manager: true, designations: true },
    });
  }

  async getAllDepts(options: QueryOptions) {
    const { skip, take, orderBy, where } = options as any;
    const [departments, total] = await Promise.all([
      prisma.department.findMany({
        skip,
        take,
        orderBy,
        where,
        include: { organization: true, manager: true },
      }),
      prisma.department.count({ where }),
    ]);
    return { departments, total };
  }

  async updateDept(id: string, data: any) {
    return prisma.department.update({ where: { id }, data });
  }

  // ─── Designations ───────────────────────────────────────────────
  async createDesignation(data: any) {
    return prisma.designation.create({ data });
  }

  async getDesignationById(id: string) {
    return prisma.designation.findUnique({
      where: { id },
      include: { department: true },
    });
  }

  async getAllDesignations(options: QueryOptions) {
    const { skip, take, orderBy, where } = options as any;
    const [designations, total] = await Promise.all([
      prisma.designation.findMany({
        skip,
        take,
        orderBy,
        where,
        include: { department: true },
      }),
      prisma.designation.count({ where }),
    ]);
    return { designations, total };
  }

  async updateDesignation(id: string, data: any) {
    return prisma.designation.update({ where: { id }, data });
  }
}
