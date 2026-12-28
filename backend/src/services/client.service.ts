import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
// @ts-ignore
import AdmZip from 'adm-zip';

const prisma = new PrismaClient();

export class ClientService {

  async getWorkflows(organizationId: string, clientId: string) {
    // 1. Verify client exists and belongs to org
    const client = await prisma.client.findFirst({
      where: { id: clientId, organizationId }
    });
    
    if (!client) throw new Error('Client not found');

    // 2. Since there are no configurable workflows in DB, we return empty config.
    const configuredWorkflows: any[] = [];
    const workflowHistory: any[] = [];

    // 3. Find all pending workflow instances for this client's employees
    const employees = await prisma.employee.findMany({
      where: { clientId, organizationId },
      select: { id: true, firstName: true, lastName: true, employeeCode: true }
    });
    
    const employeeIds = employees.map(e => e.id);
    const pendingActions = [];

    if (employeeIds.length > 0) {
      // 3.a Profile Updates
      const profileUpdates = await prisma.profileUpdateRequest.findMany({
        where: { employeeId: { in: employeeIds }, status: 'PENDING', deletedAt: null }
      });
      for (const req of profileUpdates) {
        const emp = employees.find(e => e.id === req.employeeId);
        pendingActions.push({
          id: req.id,
          employeeName: `${emp?.firstName} ${emp?.lastName}`.trim(),
          employeeCode: emp?.employeeCode,
          workflowName: req.requestType === 'BANK_DETAILS' ? 'Bank Account Change' : 'Profile Update',
          currentStep: 'HR Review',
          pendingWith: 'HR Admin',
          submittedDate: req.createdAt,
          dueDate: new Date(req.createdAt.getTime() + 48 * 60 * 60 * 1000), // +48h
          status: 'Pending',
          actionUrl: `/profile-changes`
        });
      }

      // 3.b Leave Requests
      const leaveRequests = await prisma.leaveRequest.findMany({
        where: { employeeId: { in: employeeIds }, status: 'PENDING' }
      });
      for (const req of leaveRequests) {
        const emp = employees.find(e => e.id === req.employeeId);
        pendingActions.push({
          id: req.id,
          employeeName: `${emp?.firstName} ${emp?.lastName}`.trim(),
          employeeCode: emp?.employeeCode,
          workflowName: 'Leave Approval',
          currentStep: 'Manager Review',
          pendingWith: 'Supervisor',
          submittedDate: req.createdAt,
          dueDate: new Date(req.createdAt.getTime() + 24 * 60 * 60 * 1000),
          status: 'Pending',
          actionUrl: `/leave`
        });
      }
      
      // 3.c Attendance Corrections
      const attCorrections = await prisma.attendanceCorrection.findMany({
        where: { employeeId: { in: employeeIds }, status: 'PENDING' }
      });
      for (const req of attCorrections) {
        const emp = employees.find(e => e.id === req.employeeId);
        pendingActions.push({
          id: req.id,
          employeeName: `${emp?.firstName} ${emp?.lastName}`.trim(),
          employeeCode: emp?.employeeCode,
          workflowName: 'Attendance Regularization',
          currentStep: 'Manager Review',
          pendingWith: 'Supervisor',
          submittedDate: req.createdAt,
          dueDate: new Date(req.createdAt.getTime() + 24 * 60 * 60 * 1000),
          status: 'Pending',
          actionUrl: `/attendance`
        });
      }
    }

    pendingActions.sort((a, b) => b.submittedDate.getTime() - a.submittedDate.getTime());

    return {
      summary: {
        total: 0,
        active: 0,
        draft: 0,
        inactive: 0,
        pendingApprovals: pendingActions.length
      },
      configuredWorkflows,
      pendingActions,
      workflowHistory
    };
  }

  async listClients(params?: { status?: string; search?: string }) {
    const where: any = { deletedAt: null };
    if (params?.status) {
      where.status = params.status;
    }
    if (params?.search) {
      const q = params.search;
      where.OR = [
        { clientName: { contains: q, mode: 'insensitive' } },
        { clientCode: { contains: q, mode: 'insensitive' } },
        { industry: { contains: q, mode: 'insensitive' } },
      ];
    }
    const clients = await prisma.client.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const clientIds = clients.map(c => c.id);

    if (clientIds.length === 0) return clients;

    // Fetch aggregate employee counts grouped by clientId and status
    const employeeStats = await prisma.employee.groupBy({
      by: ['clientId', 'status'],
      _count: {
        id: true,
      },
      where: {
        deletedAt: null,
        clientId: { in: clientIds },
      },
    });

    // Map stats back to clients
    return clients.map(client => {
      const statsForClient = employeeStats.filter(stat => stat.clientId === client.id);
      
      let activeEmployees = 0;
      let pendingApprovals = 0;

      statsForClient.forEach(stat => {
        if (stat.status === 'ACTIVE') {
          activeEmployees += stat._count.id;
        } else {
          pendingApprovals += stat._count.id;
        }
      });

      return {
        ...client,
        totalEmployees: activeEmployees + pendingApprovals,
        activeEmployees,
        pendingApprovals,
      };
    });
  }

  async getClient(id: string) {
    const client = await prisma.client.findUnique({
      where: { id },
    });

    if (!client) return null;

    const employeeStats = await prisma.employee.groupBy({
      by: ['status'],
      _count: {
        id: true,
      },
      where: {
        deletedAt: null,
        clientId: id,
      },
    });

    let activeEmployees = 0;
    let pendingApprovals = 0;

    employeeStats.forEach(stat => {
      if (stat.status === 'ACTIVE') {
        activeEmployees += stat._count.id;
      } else {
        pendingApprovals += stat._count.id;
      }
    });

    return {
      ...client,
      totalEmployees: activeEmployees + pendingApprovals,
      activeEmployees,
      pendingApprovals,
    };
  }
  async createClient(data: any) {
    const org = await prisma.organization.findFirst();
    if (!org) throw new Error('No default organization found');

    const clientNameStr = (data.clientName || '').trim();
    if (!clientNameStr) throw new Error('Client Name is required.');
    if (clientNameStr.length < 2 || clientNameStr.length > 100 || !/^[A-Za-z\s\'-]+$/.test(clientNameStr) || /\s{2,}/.test(clientNameStr)) {
      throw new Error('Please enter a valid client name.');
    }
    data.clientName = clientNameStr;

    const clientCodeStr = (data.clientCode || '').trim();
    if (!clientCodeStr) throw new Error('Client code is required');
    if (!/^[A-Za-z0-9_-]{5,10}$/.test(clientCodeStr)) {
      throw new Error('Please enter a valid Client ID.');
    }
    data.clientCode = clientCodeStr;

    if (!data.contactPerson?.trim()) throw new Error('Contact person is required');

    const contactNumberStr = (data.contactNumber || '').trim();
    if (!contactNumberStr) throw new Error('Contact number is required');
    if (!/^[6-9]\d{9}$/.test(contactNumberStr)) {
      throw new Error('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
    }
    data.contactNumber = contactNumberStr;

    const emailStr = (data.email || '').trim();
    if (emailStr && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr)) {
      throw new Error('Please enter a valid email address.');
    }
    data.email = emailStr;

    if (data.gstNumber?.trim() && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(data.gstNumber)) {
      throw new Error('Please enter a valid 15-character GSTIN format (e.g. 27AABCC1234A1Z5)');
    }

    if (!data.industry || data.industry.trim() === '' || data.industry.trim() === 'Other') {
      throw new Error('Please select an industry.');
    }

    const addressStr = (data.address || '').trim();
    if (addressStr && (!/^[A-Za-z0-9\s,.\-/#]+$/.test(addressStr) || addressStr.length > 255)) {
      throw new Error('Please enter a valid address.');
    }
    data.address = addressStr;

    const existingCode = await prisma.client.findFirst({
      where: { clientCode: data.clientCode, organizationId: org.id }
    });
    if (existingCode) throw new Error('Client ID already exists.');

    const isInternalByName = data.clientName && data.clientName.toLowerCase().trim() === 'legpro';
    const orgType = data.organizationType || (isInternalByName ? 'INTERNAL' : 'EXTERNAL');

    if (orgType === 'EXTERNAL') {
      if (!data.contractStartDate || !data.contractEndDate) {
        throw new Error('Contract Start Date and Contract End Date are required for external clients.');
      }
    }

    const createdClient = await prisma.client.create({
      data: {
        organizationId: org.id,
        clientName: data.clientName,
        clientCode: data.clientCode,
        industry: data.industry,
        address: data.address,
        contactPerson: data.contactPerson,
        contactNumber: data.contactNumber,
        email: data.email,
        gstNumber: data.gstNumber,
        contractStartDate: data.contractStartDate ? new Date(data.contractStartDate) : null,
        contractEndDate: data.contractEndDate ? new Date(data.contractEndDate) : null,
        status: data.status || 'active',
        organizationType: orgType,
        units: data.units || [],
        attendanceSource: data.attendanceSource || 'CLIENT_UPLOAD',
        excelMapping: data.excelMapping || null,
        legalCompanyName: data.legalCompanyName,
        companyType: data.companyType,
        logo: data.logo,
        website: data.website,
        primaryContactDesignation: data.primaryContactDesignation,
        alternateMobile: data.alternateMobile,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
        country: data.country,
        state: data.state,
        city: data.city,
        pincode: data.pincode,
        pan: data.pan,
        tan: data.tan,
        cin: data.cin,
        services: data.services || [],
        clientStartDate: data.clientStartDate ? new Date(data.clientStartDate) : null,
        expectedEmployeeCount: data.expectedEmployeeCount ? parseInt(data.expectedEmployeeCount) : null,
        accountManagerId: data.accountManagerId,
      },
    });

    if (data.createAdminAccount && data.adminEmail) {
      let adminRole = await prisma.orgRole.findFirst({
        where: { organizationId: org.id, name: 'CLIENT_ADMIN' }
      });
      if (!adminRole) {
        adminRole = await prisma.orgRole.create({
          data: {
            organizationId: org.id,
            name: 'CLIENT_ADMIN',
            displayName: 'Client Admin',
            isSystem: true
          }
        });
      }
      const adminUser = await prisma.user.create({
        data: {
          organizationId: org.id,
          email: data.adminEmail,
          passwordHash: await bcrypt.hash(Math.random().toString(36).slice(-8), 10),
          status: 'PENDING_VERIFICATION',
          clientId: createdClient.id,
          emailVerifyToken: Math.random().toString(36).substring(2, 15)
        }
      });
      await prisma.userRole.create({
        data: {
          organizationId: org.id,
          userId: adminUser.id,
          roleId: adminRole.id
        }
      });
    }

    return createdClient;
  }

  async updateClient(id: string, data: any) {
    const currentClient = await prisma.client.findUnique({ where: { id } });
    if (!currentClient) throw new Error('Client not found');

    const isInternalByName = data.clientName && data.clientName.toLowerCase().trim() === 'legpro';
    const orgType = data.organizationType !== undefined 
      ? data.organizationType 
      : (data.clientName ? (isInternalByName ? 'INTERNAL' : 'EXTERNAL') : currentClient.organizationType);

    if (orgType === 'EXTERNAL') {
      const contractStartDate = data.contractStartDate !== undefined ? data.contractStartDate : currentClient.contractStartDate;
      const contractEndDate = data.contractEndDate !== undefined ? data.contractEndDate : currentClient.contractEndDate;
      if (!contractStartDate || !contractEndDate) {
        throw new Error('Contract Start Date and Contract End Date are required for external clients.');
      }
    }

    const updateData: any = { ...data };
    if (data.contractStartDate !== undefined) updateData.contractStartDate = data.contractStartDate ? new Date(data.contractStartDate) : null;
    if (data.contractEndDate !== undefined) updateData.contractEndDate = data.contractEndDate ? new Date(data.contractEndDate) : null;
    if (data.clientStartDate !== undefined) updateData.clientStartDate = data.clientStartDate ? new Date(data.clientStartDate) : null;
    if (data.expectedEmployeeCount !== undefined) updateData.expectedEmployeeCount = data.expectedEmployeeCount ? parseInt(data.expectedEmployeeCount) : null;
    
    // Convert array logic if needed but prisma handles it

    return prisma.client.update({
      where: { id },
      data: updateData,
    });
  }

  async backupClientData(id: string) {
    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        formConfigs: true,
        employees: {
          include: {
            user: {
              include: {
                userRoles: {
                  include: {
                    role: true
                  }
                }
              }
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
          }
        }
      }
    });

    if (!client) {
      throw new Error('Client not found');
    }

    const departments = await prisma.department.findMany({
      where: { organizationId: client.organizationId }
    });
    const designations = await prisma.designation.findMany({
      where: { organizationId: client.organizationId }
    });

    const zip = new AdmZip();

    const clientBackupData = {
      client: {
        id: client.id,
        clientName: client.clientName,
        clientCode: client.clientCode,
        industry: client.industry,
        address: client.address,
        contactPerson: client.contactPerson,
        contactNumber: client.contactNumber,
        email: client.email,
        gstNumber: client.gstNumber,
        contractStartDate: client.contractStartDate,
        contractEndDate: client.contractEndDate,
        status: client.status,
        units: client.units,
        attendanceSource: client.attendanceSource,
        excelMapping: client.excelMapping,
        createdAt: client.createdAt,
      },
      formConfigs: client.formConfigs,
      departments: departments.map(d => ({ id: d.id, name: d.name, code: d.code, costCenter: d.costCenter })),
      designations: designations.map(d => ({ id: d.id, name: d.name, level: d.level, departmentId: d.departmentId })),
    };

    zip.addFile('client_data.json', Buffer.from(JSON.stringify(clientBackupData, null, 2), 'utf8'));

    const employeesBackupData = client.employees.map(emp => ({
      id: emp.id,
      employeeCode: emp.employeeCode,
      firstName: emp.firstName,
      lastName: emp.lastName,
      displayName: emp.displayName,
      email: emp.email,
      phone: emp.phone,
      joinDate: emp.joinDate,
      status: emp.status,
      currentSalary: emp.currentSalary,
      ctc: emp.ctc,
      profile: emp.profile,
      emergencyContacts: emp.emergencyContacts,
      bankAccounts: emp.bankAccounts,
      attendance: emp.attendance,
      timesheets: emp.timesheets,
      leaveRequests: emp.leaveRequests,
      leaveBalances: emp.leaveBalances,
      goals: emp.goals,
      user: emp.user ? {
        id: emp.user.id,
        email: emp.user.email,
        status: emp.user.status,
        roles: emp.user.userRoles.map(ur => ur.role.name)
      } : null
    }));

    zip.addFile('employees_data.json', Buffer.from(JSON.stringify(employeesBackupData, null, 2), 'utf8'));

    const uploadDir = path.join(process.cwd(), 'uploads');
    client.employees.forEach(emp => {
      emp.documents.forEach((doc: any) => {
        if (doc.fileUrl) {
          const fileName = path.basename(doc.fileUrl);
          const filePath = path.join(uploadDir, fileName);
          if (fs.existsSync(filePath)) {
            const fileBuffer = fs.readFileSync(filePath);
            zip.addFile(`documents/${emp.employeeCode || emp.id}/${doc.documentType}_${fileName}`, fileBuffer);
          }
        }
      });
    });

    return {
      buffer: zip.toBuffer(),
      fileName: `backup_client_${client.clientCode || client.id}_${Date.now()}.zip`
    };
  }

  async deleteClientCascade(id: string, deletedByEmail: string) {
    const client = await prisma.client.findUnique({
      where: { id },
      include: {
        employees: true
      }
    });

    if (!client) {
      throw new Error('Client not found');
    }

    return prisma.$transaction(async (tx) => {
      const employeeIds = client.employees.map(e => e.id);

      // Create Audit Log
      await tx.auditLog.create({
        data: {
          organizationId: client.organizationId,
          action: 'CLIENT_PERMANENT_DELETE',
          module: 'CLIENT',
          resourceType: 'Client',
          resourceId: client.id,
          newValues: {
            clientName: client.clientName,
            clientId: client.id,
            deletedEmployeesCount: client.employees.length,
            deletedBy: deletedByEmail,
            time: new Date().toISOString(),
            backupReference: `REF-CLIENT-${client.clientCode || client.id}`
          }
        }
      });

      if (employeeIds.length > 0) {
        await tx.attendance.deleteMany({ where: { employeeId: { in: employeeIds } } });
        await tx.timesheet.deleteMany({ where: { employeeId: { in: employeeIds } } });
        await tx.leaveRequest.deleteMany({ where: { employeeId: { in: employeeIds } } });
        await tx.leaveBalance.deleteMany({ where: { employeeId: { in: employeeIds } } });
        await tx.bankAccount.deleteMany({ where: { employeeId: { in: employeeIds } } });
        await tx.emergencyContact.deleteMany({ where: { employeeId: { in: employeeIds } } });
        await tx.employeeDocument.deleteMany({ where: { employeeId: { in: employeeIds } } });
        await tx.employeeProfile.deleteMany({ where: { employeeId: { in: employeeIds } } });
        
        const txObj = tx as any;
        if (txObj.assetAssignment) {
          await txObj.assetAssignment.deleteMany({ where: { employeeId: { in: employeeIds } } });
        }
        
        const users = await tx.user.findMany({
          where: { employeeId: { in: employeeIds } }
        });
        const userIds = users.map(u => u.id);
        if (userIds.length > 0) {
          await tx.userRole.deleteMany({ where: { userId: { in: userIds } } });
          await tx.user.deleteMany({ where: { id: { in: userIds } } });
        }
        
        await tx.employee.deleteMany({ where: { id: { in: employeeIds } } });
      }

      await tx.onboardingApplication.deleteMany({ where: { clientId: client.id } });
      await tx.clientFormConfig.deleteMany({ where: { clientId: client.id } });
      await tx.attendanceUploadLog.deleteMany({ where: { clientId: client.id } });

      const portalUsers = await tx.user.findMany({ where: { clientId: client.id } });
      const portalUserIds = portalUsers.map(u => u.id);
      if (portalUserIds.length > 0) {
        await tx.userRole.deleteMany({ where: { userId: { in: portalUserIds } } });
        await tx.user.deleteMany({ where: { id: { in: portalUserIds } } });
      }

      await tx.client.delete({ where: { id: client.id } });

      return { success: true, deletedEmployeesCount: client.employees.length };
    });
  }

  async getFormConfig(clientId: string) {
    const config = await prisma.clientFormConfig.findUnique({
      where: { clientId },
    });
    
    // Default fallback if no config exists yet
    if (!config) {
      return {
        clientId,
        configJson: {
          fields: [
            { key: 'name', enabled: true, required: true, format: 'first_last' },
            { key: 'mobile', enabled: true, required: true },
            { key: 'email', enabled: true, required: true },
          ],
        },
      };
    }
    
    return config;
  }

  async upsertFormConfig(clientId: string, fields: any[], sections?: any[], version?: number, versions?: any[]) {
    const configJson = { fields, sections, version, versions };
    
    return prisma.clientFormConfig.upsert({
      where: { clientId },
      update: { configJson },
      create: {
        clientId,
        configJson,
      },
    });
  }

  async getGeneratedForm(clientId: string) {
    const config = await this.getFormConfig(clientId);
    const fields = (config.configJson as any).fields || [];
    
    // Process and filter the fields to only return enabled ones
    const generatedForm = fields
      .filter((f: any) => f.enabled)
      .map((f: any) => ({
        name: f.key,
        label: this.mapLabel(f.key),
        required: f.required || false,
        type: this.mapType(f.key),
        format: f.format,
      }));

    return {
      clientId,
      schema: generatedForm,
    };
  }

  private mapLabel(key: string): string {
    const labels: Record<string, string> = {
      name: 'Full Name',
      fullName: 'Full Name',
      firstName: 'First Name',
      middleName: 'Middle Name',
      lastName: 'Last Name',
      fatherName: "Father's Name",
      dob: 'Date of Birth',
      gender: 'Gender',
      mobile: 'Mobile Number',
      email: 'Email Address',
      address: 'Permanent Address',
      aadhaarNumber: 'Aadhaar Number',
      aadhaarDoc: 'Upload Aadhaar Card Scan',
      panNumber: 'PAN Number',
      panDoc: 'Upload PAN Card Scan',
      bankName: 'Bank Name',
      bankAccountHolderName: 'Account Holder Name',
      bankAccountNumber: 'Account Number',
      bankIfscCode: 'IFSC Code',
      bankDoc: 'Upload Passbook / Cheque Proof',
      educationQualification: 'Qualification',
      educationBoard: 'Board / University',
      educationPassingYear: 'Passing Year',
      educationPercentage: 'Percentage / CGPA',
      educationDoc: 'Upload Degree/Certificate',
      emergencyName: 'Contact Person Name',
      emergencyRelationship: 'Relationship',
      emergencyMobile: 'Emergency Mobile Number',
      photo: 'Passport Size Photo',
      signature: 'Signature Upload',
      resume: 'Detailed Resume (Optional)',
    };
    return labels[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
  }

  private mapType(key: string): string {
    const types: Record<string, string> = {
      mobile: 'tel',
      emergencyMobile: 'tel',
      email: 'email',
      dob: 'date',
      educationPassingYear: 'number',
      resume: 'file',
      photo: 'file',
      aadhaarDoc: 'file',
      panDoc: 'file',
      bankDoc: 'file',
      educationDoc: 'file',
      signature: 'file',
    };
    return types[key] || 'text';
  }

  async listPortalUsers(clientId: string) {
    const users = await prisma.user.findMany({
      where: { clientId, deletedAt: null },
      include: {
        employee: {
          include: {
            designation: true,
          },
        },
        client: true,
      },
    });

    return users.map((user) => ({
      id: user.id,
      clientId: user.clientId,
      clientName: user.client?.clientName || '',
      clientCode: user.client?.clientCode || '',
      name: user.employee ? `${user.employee.firstName} ${user.employee.lastName || ''}`.trim() : user.email.split('@')[0],
      email: user.email,
      role: user.employee?.designation?.name || 'Plant Manager',
      password: user.email.toLowerCase() === 'client@ludo.com' ? 'Client@123' : (user.employee?.alternatePhone || ''),
      createdAt: user.createdAt.toISOString(),
    }));
  }

  async createPortalUser(clientId: string, data: any) {
    const org = await prisma.organization.findFirst();
    if (!org) throw new Error('No default organization found');

    const hashedPassword = await bcrypt.hash(data.password, 10);

    return prisma.$transaction(async (tx) => {
      // Find or create designation record matching data.role
      let designationId: string | null = null;
      const dbDesig = await tx.designation.findFirst({
        where: { organizationId: org.id, name: data.role },
      });
      if (dbDesig) {
        designationId = dbDesig.id;
      } else {
        let dept = await tx.department.findFirst({
          where: { organizationId: org.id },
        });
        if (!dept) {
          dept = await tx.department.create({
            data: {
              organizationId: org.id,
              name: 'Operations',
            },
          });
        }
        const newDesig = await tx.designation.create({
          data: {
            organizationId: org.id,
            departmentId: dept.id,
            name: data.role,
          },
        });
        designationId = newDesig.id;
      }

      // 1. Create associated employee to store name/designation (role)
      const employee = await tx.employee.create({
        data: {
          organizationId: org.id,
          employeeCode: `PORTAL-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          firstName: data.name,
          lastName: '',
          displayName: data.name,
          email: data.email,
          joinDate: new Date(),
          status: 'ACTIVE',
          employmentType: 'FULL_TIME',
          designationId: designationId,
          alternatePhone: data.password, // Store plain text password
        },
      });

      // 2. Create User
      const user = await tx.user.create({
        data: {
          organizationId: org.id,
          email: data.email,
          passwordHash: hashedPassword,
          status: 'ACTIVE',
          clientId: clientId,
          employeeId: employee.id,
        },
      });

      // 3. Link role
      const dbRole = await tx.orgRole.findFirst({
        where: { organizationId: org.id, name: 'manager' },
      });
      if (dbRole) {
        await tx.userRole.create({
          data: {
            organizationId: org.id,
            userId: user.id,
            roleId: dbRole.id,
          },
        });
      }

      return {
        id: user.id,
        clientId,
        clientName: data.clientName || '',
        clientCode: data.clientCode || '',
        name: data.name,
        email: data.email,
        role: data.role,
        password: data.password,
        createdAt: user.createdAt.toISOString(),
      };
    });
  }

  async updatePortalUser(id: string, data: any) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id },
        include: { employee: true },
      });
      if (!user) throw new Error('Portal user not found');

      // Update User email & password
      await tx.user.update({
        where: { id },
        data: {
          email: data.email,
          ...(data.password ? { passwordHash: await bcrypt.hash(data.password, 10) } : {}),
        },
      });

      // Update associated Employee & Designation relation
      if (user.employeeId) {
        const org = await tx.organization.findFirst();
        if (!org) throw new Error('No default organization found');

        let designationId: string | null = null;
        const dbDesig = await tx.designation.findFirst({
          where: { organizationId: org.id, name: data.role },
        });
        if (dbDesig) {
          designationId = dbDesig.id;
        } else {
          let dept = await tx.department.findFirst({
            where: { organizationId: org.id },
          });
          if (!dept) {
            dept = await tx.department.create({
              data: {
                organizationId: org.id,
                name: 'Operations',
              },
            });
          }
          const newDesig = await tx.designation.create({
            data: {
              organizationId: org.id,
              departmentId: dept.id,
              name: data.role,
            },
          });
          designationId = newDesig.id;
        }

        await tx.employee.update({
          where: { id: user.employeeId },
          data: {
            firstName: data.name,
            email: data.email,
            designationId: designationId,
            ...(data.password ? { alternatePhone: data.password } : {}),
          },
        });
      }

      return {
        id: user.id,
        clientId: user.clientId,
        name: data.name,
        email: data.email,
        role: data.role,
        password: data.password,
      };
    });
  }

  async deletePortalUser(id: string) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id },
      });
      if (!user) throw new Error('Portal user not found');

      // Soft delete User
      await tx.user.update({
        where: { id },
        data: { deletedAt: new Date(), status: 'INACTIVE' },
      });

      // Soft delete Employee
      if (user.employeeId) {
        await tx.employee.update({
          where: { id: user.employeeId },
          data: { deletedAt: new Date(), status: 'INACTIVE' },
        });
      }

      return true;
    });
  }

  // Client Documents Methods
  async listDocuments(clientId: string) {
    return prisma.clientDocument.findMany({
      where: { clientId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        uploadedBy: { select: { id: true, email: true, employee: { select: { firstName: true, lastName: true } } } }
      }
    });
  }

  async createDocument(clientId: string, data: any) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) throw new Error('Client not found');

    // Convert string dates to Date objects if provided
    let docDate = data.documentDate ? new Date(data.documentDate) : null;
    let expDate = data.expiryDate ? new Date(data.expiryDate) : null;

    let status = data.status || 'Active';
    if (expDate && expDate < new Date()) {
      status = 'Expired';
    }

    return prisma.clientDocument.create({
      data: {
        organizationId: client.organizationId,
        clientId,
        name: data.name,
        category: data.category,
        description: data.description,
        fileUrl: data.fileUrl,
        fileSize: data.fileSize,
        mimeType: data.mimeType,
        documentDate: docDate,
        expiryDate: expDate,
        status,
        uploadedById: data.uploadedById
      },
      include: {
        uploadedBy: { select: { id: true, email: true, employee: { select: { firstName: true, lastName: true } } } }
      }
    });
  }

  async updateDocument(documentId: string, data: any) {
    let expDate = data.expiryDate ? new Date(data.expiryDate) : undefined;
    
    let status = data.status;
    if (expDate !== undefined) {
      if (expDate && expDate < new Date()) {
        status = 'Expired';
      } else if (!status || status === 'Expired') {
        status = 'Active';
      }
    }

    return prisma.clientDocument.update({
      where: { id: documentId },
      data: {
        name: data.name,
        category: data.category,
        description: data.description,
        documentDate: data.documentDate ? new Date(data.documentDate) : undefined,
        expiryDate: expDate,
        status
      }
    });
  }

  async deleteDocument(documentId: string) {
    return prisma.clientDocument.update({
      where: { id: documentId },
      data: { deletedAt: new Date() }
    });
  }

}
