import { prisma } from '../config/prisma';
import { Employee, Prisma } from '@prisma/client';
import { QueryOptions } from '../utils/prismaHelper';

export class EmployeeRepository {
  async create(data: Prisma.EmployeeUncheckedCreateInput): Promise<Employee> {
    return prisma.employee.create({ data });
  }

  async findById(id: string): Promise<Employee | null> {
    return prisma.employee.findUnique({
      where: { id },
      include: {
        department: true,
        designation: true,
        user: true,
        profile: true,
        client: true,
        bankAccounts: true,
        documents: true,
        emergencyContacts: true,
      },
    });
  }

  async findAll(options: QueryOptions) {
    const { skip, take, orderBy, where } = options as any;
    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        skip,
        take,
        orderBy,
        where,
        include: {
          department: true,
          designation: true,
          client: true,
        },
      }),
      prisma.employee.count({ where }),
    ]);
    return { employees, total };
  }

  async update(id: string, data: Prisma.EmployeeUpdateInput): Promise<Employee> {
    return prisma.employee.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<Employee> {
    // Soft delete can be simulated by updating status to INACTIVE
    return prisma.employee.update({
      where: { id },
      data: { status: 'INACTIVE' },
    });
  }
}
