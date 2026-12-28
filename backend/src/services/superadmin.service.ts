import { prisma } from '../config/prisma';
import { QueryOptions } from '../utils/prismaHelper';
import { EmployeeStatus, UserStatus, AttendanceStatus, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
// @ts-ignore
import AdmZip from 'adm-zip';

export class SuperAdminService {
  // ─── User & Credential Management ────────────────────────────────
  async listUsers(options: QueryOptions) {
    const { skip, take, orderBy, where } = options as any;
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take,
        orderBy,
        where,
        include: {
          employee: {
            include: {
              department: true,
              designation: true,
            },
          },
          userRoles: {
            include: {
              role: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);
    return { users, total };
  }

  async listRoles(organizationId: string) {
    const dbRoles = await prisma.orgRole.findMany({
      where: { organizationId },
      orderBy: { name: 'asc' }
    });

    if (dbRoles.length > 0) {
      return dbRoles;
    }

    const defaults = ['CEO', 'HR Manager', 'Payroll', 'Admin', 'Supervisor', 'Employee'];
    const seeded = [];
    for (const name of defaults) {
      const role = await prisma.orgRole.upsert({
        where: {
          organizationId_name: {
            organizationId,
            name
          }
        },
        update: {},
        create: {
          organizationId,
          name,
          displayName: name,
          description: `${name} System Role`,
          isSystem: true
        }
      });
      seeded.push(role);
    }
    return seeded;
  }

  async createUser(data: any, organizationId: string) {
    const {
      fullName,
      employeeCode,
      email,
      phone,
      departmentId,
      designationId,
      workLocation,
      employmentStatus,
      joinDate,
      username,
      password,
      roleIds,
    } = data;

    // Verify user doesn't exist
    const existingUser = await prisma.user.findFirst({
      where: { organizationId, email },
    });
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password || 'Temp@123', 10);
    const names = fullName.trim().split(/\s+/);
    const firstName = names[0];
    const lastName = names.slice(1).join(' ') || '-';

    return prisma.$transaction(async (tx) => {
      // 1. Create employee
      const employee = await tx.employee.create({
        data: {
          organizationId,
          employeeCode: employeeCode || `EMP-${Date.now()}`,
          firstName,
          lastName,
          displayName: fullName,
          email,
          phone,
          departmentId: departmentId || null,
          designationId: designationId || null,
          workLocation: workLocation || 'HQ',
          status: (employmentStatus as EmployeeStatus) || EmployeeStatus.ACTIVE,
          joinDate: new Date(joinDate || new Date()),
        },
      });

      // 2. Create companion user
      const user = await tx.user.create({
        data: {
          organizationId,
          email,
          passwordHash,
          status: UserStatus.ACTIVE,
          employeeId: employee.id,
          isTempPassword: true,
          mustChangePassword: true,
        },
      });

      // 3. Assign roles
      if (roleIds && roleIds.length > 0) {
        for (const roleId of roleIds) {
          await tx.userRole.create({
            data: {
              organizationId,
              userId: user.id,
              roleId,
            },
          });
        }
      }

      return { employee, user };
    });
  }

  async updateUserStatus(userId: string, status: UserStatus, locked: boolean) {
    const lockedUntil = locked ? new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000) : null; // lock for 100 years
    return prisma.user.update({
      where: { id: userId },
      data: {
        status: locked ? UserStatus.LOCKED : status,
        lockedUntil,
      },
    });
  }

  async resetUserPassword(userId: string, newPassword?: string) {
    const tempPassword = newPassword || Math.random().toString(36).slice(-8) + 'A1!';
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        isTempPassword: true,
        mustChangePassword: true,
      },
    });

    return tempPassword;
  }

  async forcePasswordChange(userId: string, mustChange: boolean) {
    return prisma.user.update({
      where: { id: userId },
      data: { mustChangePassword: mustChange },
    });
  }

  async assignRoles(userId: string, roleIds: string[], organizationId: string) {
    return prisma.$transaction(async (tx) => {
      // Clear current roles
      await tx.userRole.deleteMany({
        where: { userId },
      });

      // Add new roles
      for (const roleId of roleIds) {
        await tx.userRole.create({
          data: {
            organizationId,
            userId,
            roleId,
          },
        });
      }
    });
  }

  async deleteUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { employee: true }
    });
    if (!user) {
      throw new Error('User not found');
    }

    if (user.employeeId) {
      const employee = await prisma.employee.findUnique({
        where: { id: user.employeeId }
      });
      if (employee) {
        throw new Error('This user is linked to an active employee. Please delete or archive the employee first before deleting the user.');
      }
    }

    return prisma.$transaction(async (tx) => {
      await tx.userRole.deleteMany({
        where: { userId }
      });
      await tx.user.delete({
        where: { id: userId }
      });
      return { success: true };
    });
  }

  // ─── Employee Database & Data Lifecycle ─────────────────────────
  async listEmployees(options: QueryOptions) {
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
          user: true,
        },
      }),
      prisma.employee.count({ where }),
    ]);
    return { employees, total };
  }

  async archiveEmployee(employeeId: string) {
    return prisma.$transaction(async (tx) => {
      const employee = await tx.employee.update({
        where: { id: employeeId },
        data: {
          status: EmployeeStatus.ARCHIVED,
          deletedAt: new Date(),
        },
      });

      // Deactivate associated user
      await tx.user.updateMany({
        where: { employeeId },
        data: { status: UserStatus.INACTIVE, deletedAt: new Date() },
      });

      return employee;
    });
  }

  async getRetentionSettings(organizationId: string) {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { settings: true },
    });
    const settings = (org?.settings as any) || {};
    return {
      retentionPeriodYears: settings.retentionPeriodYears !== undefined ? Number(settings.retentionPeriodYears) : 7,
    };
  }

  async updateRetentionSettings(organizationId: string, years: number) {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { settings: true },
    });
    const settings = (org?.settings as any) || {};
    settings.retentionPeriodYears = years;

    await prisma.organization.update({
      where: { id: organizationId },
      data: { settings },
    });

    return { retentionPeriodYears: years };
  }

  async getRetentionEligibleEmployees(organizationId: string, retentionYears: number) {
    const cutoffDate = new Date();
    cutoffDate.setFullYear(cutoffDate.getFullYear() - retentionYears);

    return prisma.employee.findMany({
      where: {
        organizationId,
        status: { in: [EmployeeStatus.TERMINATED, EmployeeStatus.RESIGNED, EmployeeStatus.ARCHIVED] },
        OR: [
          { deletedAt: { lte: cutoffDate } },
          { updatedAt: { lte: cutoffDate } },
          { joinDate: { lte: cutoffDate } },
        ],
      },
      include: {
        department: true,
        designation: true,
      },
    });
  }

  async generateEmployeeBackup(employeeId: string) {
    const emp = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        user: {
          include: {
            userRoles: { include: { role: true } },
            auditLogs: true,
          },
        },
        profile: true,
        documents: true,
        emergencyContacts: true,
        bankAccounts: true,
        attendance: true,
        timesheets: true,
        leaveRequests: true,
        leaveBalances: true,
        goals: true,
        assetAssignments: {
          include: {
            asset: true,
          },
        },
      },
    });

    if (!emp) {
      throw new Error('Employee not found');
    }

    const zip = new AdmZip();

    // 1. Add DB Records JSON
    const dataStr = JSON.stringify(emp, null, 2);
    zip.addFile('employee_data.json', Buffer.from(dataStr, 'utf8'));

    // 2. Add Documents
    const uploadDir = path.join(process.cwd(), 'uploads');
    
    (emp as any).documents.forEach((doc: any) => {
      if (doc.fileUrl) {
        // Resolve filename from fileUrl
        const fileName = path.basename(doc.fileUrl);
        const filePath = path.join(uploadDir, fileName);
        
        if (fs.existsSync(filePath)) {
          const fileBuffer = fs.readFileSync(filePath);
          zip.addFile(`documents/${doc.documentType}_${fileName}`, fileBuffer);
        }
      }
    });

    return {
      buffer: zip.toBuffer(),
      fileName: `backup_employee_${emp.employeeCode || emp.id}_${Date.now()}.zip`,
    };
  }

  async permanentlyDeleteEmployee(
    employeeId: string,
    reason: string,
    deletedByEmail: string,
    retentionPolicyApplied: string,
    backupFileName: string,
    organizationId: string
  ) {
    const emp = await prisma.employee.findUnique({
      where: { id: employeeId },
    });
    if (!emp) {
      throw new Error('Employee not found');
    }

    return prisma.$transaction(async (tx) => {
      // 1. Create audit log entry (retains even after other data is gone)
      await tx.deletedEmployeeAuditLog.create({
        data: {
          organizationId,
          deletedEmployeeId: emp.id,
          employeeName: emp.displayName,
          deletedByEmail,
          backupReference: `REF-${emp.employeeCode || emp.id}`,
          backupFileName,
          reasonForDeletion: reason,
          retentionPolicyApplied,
        },
      });

      // 2. Clear all relations with Cascade constraints manually where SetNull/Restrict exists in schema
      // Remove dependent tables
      await tx.attendance.deleteMany({ where: { employeeId } });
      await tx.timesheet.deleteMany({ where: { employeeId } });
      await tx.leaveRequest.deleteMany({ where: { employeeId } });
      await tx.leaveBalance.deleteMany({ where: { employeeId } });
      await tx.bankAccount.deleteMany({ where: { employeeId } });
      await tx.emergencyContact.deleteMany({ where: { employeeId } });
      await tx.employeeDocument.deleteMany({ where: { employeeId } });
      await tx.employeeProfile.deleteMany({ where: { employeeId } });
      
      // Clear assets links
      await tx.assetAssignment.deleteMany({ where: { employeeId } });

      // Clear users companion and roles
      const companionUser = await tx.user.findFirst({ where: { employeeId } });
      if (companionUser) {
        await tx.userRole.deleteMany({ where: { userId: companionUser.id } });
        await tx.user.delete({ where: { id: companionUser.id } });
      }

      // Finally, delete employee record
      await tx.employee.delete({ where: { id: employeeId } });

      return { success: true };
    });
  }
}
