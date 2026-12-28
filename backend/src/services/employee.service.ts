import { EmployeeRepository } from '../repositories/employee.repository';
import { QueryOptions } from '../utils/prismaHelper';
import { hashPassword } from '../utils/auth';
import { prisma } from '../config/prisma';
import { sendWelcomeEmail } from '../utils/email';
import { Prisma } from '@prisma/client';

const employeeRepository = new EmployeeRepository();
const firstDefined = (...values: any[]) => values.find(value => value !== undefined);
const emailErrorMessage = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  const smtpPassword = process.env.SMTP_PASS;
  return smtpPassword ? message.split(smtpPassword).join('[REDACTED]') : message;
};

export class EmployeeService {
  async getPlatformOwnerProfile(userId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: { userRoles: { include: { role: true } } },
    });
    const isPlatformOwner = Boolean(user && (
      user.isSuperAdmin ||
      user.userRoles.some(({ role }) => ['SUPER_ADMIN', 'SUPERADMIN'].includes(role.name.toUpperCase()))
    ));

    if (!user || !isPlatformOwner) {
      const error = new Error('Platform owner profile not found');
      (error as any).statusCode = 404;
      throw error;
    }

    const name = user.name?.trim() || user.email.split('@')[0];
    const [firstName, ...lastNameParts] = name.split(/\s+/);
    return {
      id: user.id,
      name,
      displayName: name,
      firstName,
      lastName: lastNameParts.join(' '),
      email: user.email,
      phone: user.phone || '',
      dateOfBirth: user.dateOfBirth?.toISOString().slice(0, 10) || '',
    };
  }

  async updatePlatformOwnerProfile(userId: string, data: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    dateOfBirth: Date | null;
  }) {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: { userRoles: { include: { role: true } } },
    });
    const isPlatformOwner = Boolean(user && (
      user.isSuperAdmin ||
      user.userRoles.some(({ role }) => ['SUPER_ADMIN', 'SUPERADMIN'].includes(role.name.toUpperCase()))
    ));

    if (!user || !isPlatformOwner) {
      const error = new Error('Platform owner profile not found');
      (error as any).statusCode = 404;
      throw error;
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        organizationId: user.organizationId,
        email: data.email,
        id: { not: user.id },
      },
      select: { id: true },
    });
    if (existingUser) {
      const error = new Error('This email address is already in use.');
      (error as any).statusCode = 409;
      throw error;
    }

    return prisma.user.update({
      where: { id: user.id },
      data: {
        name: [data.firstName.trim(), data.lastName.trim()].filter(Boolean).join(' '),
        email: data.email,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        dateOfBirth: true,
      },
    });
  }

  async getHrProfile(userId: string) {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: { userRoles: { include: { role: true } } },
    });
    const isGlobalHr = Boolean(user && !user.clientId && user.userRoles.some(({ role }) =>
      ['HR', 'HR_ADMIN', 'HR_MANAGER'].includes(role.name.toUpperCase())
    ));

    if (!user || !isGlobalHr) {
      const error = new Error('HR profile not found');
      (error as any).statusCode = 404;
      throw error;
    }

    const name = user.name?.trim() || user.email.split('@')[0];
    const [firstName, ...lastNameParts] = name.split(/\s+/);
    return {
      id: user.id,
      name,
      displayName: name,
      firstName,
      lastName: lastNameParts.join(' '),
      email: user.email,
      phone: user.phone || '',
      dateOfBirth: user.dateOfBirth?.toISOString().slice(0, 10) || '',
    };
  }

  async updateHrProfile(userId: string, data: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    dateOfBirth: Date | null;
  }) {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: { userRoles: { include: { role: true } } },
    });
    const isGlobalHr = Boolean(user && !user.clientId && user.userRoles.some(({ role }) =>
      ['HR', 'HR_ADMIN', 'HR_MANAGER'].includes(role.name.toUpperCase())
    ));

    if (!user || !isGlobalHr) {
      const error = new Error('HR profile not found');
      (error as any).statusCode = 404;
      throw error;
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        organizationId: user.organizationId,
        email: data.email,
        id: { not: user.id },
      },
      select: { id: true },
    });
    if (existingUser) {
      const error = new Error('This email address is already in use.');
      (error as any).statusCode = 409;
      throw error;
    }

    return prisma.user.update({
      where: { id: user.id },
      data: {
        name: [data.firstName.trim(), data.lastName.trim()].filter(Boolean).join(' '),
        email: data.email,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        dateOfBirth: true,
      },
    });
  }

  async createEmployee(data: any) {
    // Early validation: check if email is already registered in User table
    if (data.email) {
      const existingUser = await prisma.user.findFirst({
        where: { email: data.email }
      });
      if (existingUser) {
        const err = new Error('Email is already registered.');
        (err as any).statusCode = 400;
        throw err;
      }
    }

    let tempPassword = '';
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    for (let i = 0; i < 8; i++) {
      tempPassword += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    // Audit Logging and transaction to also create User if email is provided
    const createdEmployee = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.findFirst();
      if (!org) throw new Error('No default organization found');

      const { 
        gender, dob, 
        currentAddress, currentAddressLine1, currentAddressLine2, currentLandmark, currentDistrict, currentCountry,
        permanentAddress, permanentAddressLine1, permanentAddressLine2, permanentLandmark,
        permanentDistrict, permanentCity, permanentState, permanentCountry, permanentPincode,
        city, state, district, country, pincode, sameAsCurrent,
        fatherName: topLevelFatherName,
        customFields,
        ...employeeData 
      } = data;

      let resolvedAttendanceSource = employeeData.attendanceSource || 'INTERNAL';
      let clientCode = 'LEG001';
      let targetClientId: string | null = null;

      if (employeeData.clientId) {
        targetClientId = employeeData.clientId;
        const clientObj = await tx.client.findUnique({ where: { id: employeeData.clientId } });
        if (clientObj) {
          if (!employeeData.attendanceSource) {
            resolvedAttendanceSource = clientObj.attendanceSource;
          }
          if (clientObj.clientCode) {
            clientCode = clientObj.clientCode;
          }
        }
      } else {
        const legClient = await tx.client.findFirst({ where: { clientCode: 'LEG001' } });
        if (legClient) {
          targetClientId = legClient.id;
        }
      }

      const currentYear = new Date().getFullYear();

      let seqRecord;
      if (targetClientId) {
        seqRecord = await tx.hrisCodeSequence.upsert({
          where: { clientId_year: { clientId: targetClientId, year: currentYear } },
          update: { lastSeq: { increment: 1 } },
          create: { clientId: targetClientId, year: currentYear, lastSeq: 1 }
        });
      } else {
        const existingSeq = await tx.hrisCodeSequence.findFirst({
          where: { clientId: null, year: currentYear }
        });
        if (existingSeq) {
          seqRecord = await tx.hrisCodeSequence.update({
            where: { id: existingSeq.id },
            data: { lastSeq: { increment: 1 } }
          });
        } else {
          seqRecord = await tx.hrisCodeSequence.create({
            data: { clientId: null, year: currentYear, lastSeq: 1 }
          });
        }
      }

      const seqStr = String(seqRecord.lastSeq).padStart(5, '0');
      const generatedHrisCode = `${clientCode}-${currentYear}-${seqStr}`;

      const employee = await tx.employee.create({
        data: {
          organizationId: org.id,
          ...employeeData,
          employeeCode: employeeData.employeeCode?.trim() || generatedHrisCode,
          hrisEmployeeCode: generatedHrisCode,
          attendanceSource: resolvedAttendanceSource,
          lastName: data.lastName || '',
          displayName: `${data.firstName} ${data.lastName || ''}`.trim(),
          status: 'INACTIVE',
        },
      });

      // Automatically create EmployeeProfile
      const address = customFields?.address || {};
      const resolvedSameAsCurrent = firstDefined(sameAsCurrent, customFields?.sameAsCurrent, false);
      await tx.employeeProfile.create({
        data: {
          organizationId: org.id,
          employeeId: employee.id,
          fatherName: customFields?.fatherName ?? topLevelFatherName ?? null,
          gender: gender ? (gender.toUpperCase() as any) : 'MALE',
          dob: dob ? new Date(dob) : null,
          currentAddress: firstDefined(currentAddress, address.current, ''),
          currentAddressLine1: firstDefined(currentAddressLine1, address.currentAddressLine1, ''),
          currentAddressLine2: firstDefined(currentAddressLine2, address.currentAddressLine2, ''),
          currentLandmark: firstDefined(currentLandmark, address.currentLandmark, ''),
          district: firstDefined(currentDistrict, district, address.currentDistrict, address.district, ''),
          city: firstDefined(city, address.city, ''),
          state: firstDefined(state, address.state, ''),
          country: firstDefined(currentCountry, country, address.currentCountry, address.country, 'India'),
          pincode: firstDefined(pincode, address.pincode, ''),
          permanentAddress: firstDefined(permanentAddress, address.permanent, ''),
          permanentAddressLine1: firstDefined(permanentAddressLine1, address.permanentAddressLine1, ''),
          permanentAddressLine2: firstDefined(permanentAddressLine2, address.permanentAddressLine2, ''),
          permanentLandmark: firstDefined(permanentLandmark, address.permanentLandmark, ''),
          permanentDistrict: firstDefined(permanentDistrict, address.permanentDistrict, ''),
          permanentCity: firstDefined(permanentCity, address.permanentCity, ''),
          permanentState: firstDefined(permanentState, address.permanentState, ''),
          permanentCountry: firstDefined(permanentCountry, address.permanentCountry, 'India'),
          permanentPincode: firstDefined(permanentPincode, address.permanentPincode, ''),
          sameAsCurrent: resolvedSameAsCurrent === true || resolvedSameAsCurrent === 'true',
        }
      });

      // Automatically generate a companion login user
      const defaultPassword = await hashPassword(tempPassword);
      const companionUser = await tx.user.create({
        data: {
          organizationId: org.id,
          email: employee.email,
          passwordHash: defaultPassword,
          employeeId: employee.id,
          isTempPassword: true,
          mustChangePassword: true,
          tempPasswordExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        },
      });

      // Find or create EMPLOYEE role in OrgRole
      let dbRole = await tx.orgRole.findFirst({
        where: { organizationId: org.id, name: 'EMPLOYEE' },
      });
      if (!dbRole) {
        dbRole = await tx.orgRole.create({
          data: {
            organizationId: org.id,
            name: 'EMPLOYEE',
            displayName: 'Employee',
          },
        });
      }

      // Assign UserRole
      await tx.userRole.create({
        data: {
          organizationId: org.id,
          userId: companionUser.id,
          roleId: dbRole.id,
        },
      });

      // Write Audit Log
      await tx.auditLog.create({
        data: {
          organizationId: org.id,
          action: 'EMPLOYEE_CREATE',
          module: 'EMPLOYEE',
          resourceType: 'Employee',
          resourceId: employee.id,
        },
      });

      // Automatically generate a companion onboarding application
      const companionApp = await tx.onboardingApplication.create({
        data: {
          clientId: employee.clientId || org.id,
          candidateName: employee.displayName,
          mobile: employee.phone || '',
          email: employee.email,
          status: 'PENDING_INVITATION',
          fatherName: customFields?.fatherName ?? topLevelFatherName ?? null,
          dob: dob ? new Date(dob) : null,
          gender: gender || null,
          address: currentAddress || null,
          aadhaarNumber: data.customFields?.aadhaarNumber || null,
          panNumber: data.customFields?.panNumber || null,
          bankAccountHolderName: data.customFields?.bank?.accountHolderName || null,
          bankAccountNumber: data.customFields?.bank?.accountNumber || null,
          bankIfscCode: data.customFields?.bank?.ifsc || null,
          bankName: data.customFields?.bank?.bankName || null,
          uanNumber: data.customFields?.uanNumber || null,
          esicNumber: data.customFields?.esicNumber || null,
          pfApplicable: data.customFields?.pfEnabled === true || data.customFields?.pfEnabled === 'true',
          esicApplicable: data.customFields?.esicEnabled === true || data.customFields?.esicEnabled === 'true',
        }
      });

      const sectionTypes: any[] = ['PERSONAL', 'AADHAAR', 'PAN', 'BANK', 'EDUCATION', 'DOCUMENTS'];
      for (const sectionType of sectionTypes) {
        await tx.onboardingSection.create({
          data: {
            applicationId: companionApp.id,
            sectionType,
            status: 'PENDING',
          },
        });
      }

      return employee;
    });

    // Welcome email is deferred and will be sent manually via the "Send Invitation" workflow
    /*
    if (createdEmployee && createdEmployee.email) {
      try {
        await sendWelcomeEmail(createdEmployee.email, createdEmployee.displayName, tempPassword);
      } catch (emailErr) {
        console.error(`[Email Error] Failed to send welcome email for employee ${createdEmployee.id}:`, emailErr);
      }
    }
    */

    return createdEmployee;
  }

  async getEmployeeById(id: string) {
    const emp = await employeeRepository.findById(id);
    if (!emp) throw new Error('Employee not found');
    
    // Fetch companion onboarding application documents if any (there might be multiple drafts/attempts)
    const onboardingApps = await prisma.onboardingApplication.findMany({
      where: {
        OR: [
          { email: emp.email },
          { mobile: emp.phone || '' }
        ]
      },
      include: { documents: true },
      orderBy: { createdAt: 'desc' }
    });

    let allDocs = [...(emp as any).documents || []];
    for (const app of onboardingApps) {
      if (app.documents && app.documents.length > 0) {
        // Filter out documents that have exactly the same ID as ones we already added
        const newDocs = app.documents.filter((d: any) => !allDocs.some(existing => existing.id === d.id));
        allDocs = [...allDocs, ...newDocs];
      }
    }
    
    // Inject missing fields from the onboarding application for the Edit Candidate wizard
    // Find the most complete application (prefer one with education data, otherwise fallback to latest)
    const latestApp = onboardingApps.find(app => app.educationQualification) || onboardingApps[0];
    
    const customFields: any = {
      ...((emp as any).customFields || {}),
      education: [],
      bank: {},
      address: {},
      emergency: {
        name: (emp as any).emergencyContacts?.[0]?.name || '',
        relationship: (emp as any).emergencyContacts?.[0]?.relationship || '',
        mobile: (emp as any).emergencyContacts?.[0]?.phone || ''
      },
      documents: {}
    };

    if (latestApp) {
      if (latestApp.educationQualification) {
        const quals = latestApp.educationQualification.split(';');
        const boards = (latestApp.educationBoard || '').split(';');
        const percs = (latestApp.educationPercentage || '').split(';');
        
        quals.forEach((q, i) => {
          let board = boards[i] || '';
          let passYear = '';
          if (board.includes('|')) {
            const parts = board.split('|');
            board = parts[0];
            passYear = parts[1];
          }
          customFields.education.push({
            qualification: q,
            board: board,
            percentage: percs[i] || '',
            passingYear: passYear || latestApp.educationPassingYear?.toString() || ''
          });
        });
      }

      customFields.fatherName = latestApp.fatherName;
      customFields.panNumber = latestApp.panNumber;
      customFields.aadhaarNumber = latestApp.aadhaarNumber;
      customFields.uanNumber = latestApp.uanNumber;
      customFields.esicNumber = latestApp.esicNumber;
      customFields.bank = {
        accountHolderName: latestApp.bankAccountHolderName,
        accountNumber: latestApp.bankAccountNumber,
        ifsc: latestApp.bankIfscCode,
        bankName: latestApp.bankName
      };
    }
    
    return { ...emp, documents: allDocs, customFields };
  }

  async getAllEmployees(options: QueryOptions) {
    return employeeRepository.findAll(options);
  }

  async updateEmployee(id: string, data: any) {
    const invitationRequested = data.status === 'PROBATION';
    const result = await prisma.$transaction(async (tx) => {
      const {
        gender, dob,
        currentAddress, currentAddressLine1, currentAddressLine2, currentLandmark, currentDistrict, currentCountry,
        permanentAddress, permanentAddressLine1, permanentAddressLine2, permanentLandmark,
        permanentDistrict, permanentCity, permanentState, permanentCountry, permanentPincode,
        city, state, district, country, pincode, sameAsCurrent,
        clientId, departmentId, designationId, managerId,
        fatherName: topLevelFatherName,
        customFields,
        fullName,
        organizationId,
        ...employeeData
      } = data;

      void fullName;
      void organizationId;
      const updateData: Prisma.EmployeeUpdateInput = { ...employeeData };
      const current = await tx.employee.findUnique({ where: { id } });
      let invitationClaimed = false;
      if (invitationRequested) {
        const claim = await tx.employee.updateMany({
          where: { id, status: 'INACTIVE' },
          data: { status: 'PROBATION' },
        });
        invitationClaimed = claim.count === 1;
        delete updateData.status;
      }

      if (data.firstName || data.lastName) {
        if (current) {
          const fn = data.firstName || current.firstName;
          const ln = data.lastName || current.lastName;
          updateData.displayName = `${fn} ${ln}`.trim();
        }
      }
      if (clientId !== undefined) {
        updateData.client = clientId === null
          ? { disconnect: true }
          : { connect: { id: clientId } };
      }
      if (departmentId !== undefined) {
        updateData.department = departmentId === null
          ? { disconnect: true }
          : { connect: { id: departmentId } };
      }
      if (designationId !== undefined) {
        updateData.designation = designationId === null
          ? { disconnect: true }
          : { connect: { id: designationId } };
      }
      if (managerId !== undefined) {
        updateData.manager = managerId === null
          ? { disconnect: true }
          : { connect: { id: managerId } };
      }

      const employee = await tx.employee.update({
        where: { id },
        data: updateData,
      });

      let invitationAppId: string | null = null;
      let invitationAlreadySent = false;
      let tempPassword: string | undefined;
      if (invitationRequested) {
        const invitationApp = await tx.onboardingApplication.findFirst({
          where: {
            email: employee.email,
            ...(employee.clientId ? { clientId: employee.clientId } : {}),
          },
          orderBy: { createdAt: 'desc' },
          select: { id: true, invitationSentAt: true },
        });
        invitationAppId = invitationApp?.id ?? null;
        invitationAlreadySent = !!invitationApp?.invitationSentAt;
      }

      if (invitationClaimed && !invitationAlreadySent) {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        tempPassword = '';
        for (let i = 0; i < 8; i++) {
          tempPassword += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        const passwordHash = await hashPassword(tempPassword);

        const userUpdate = await tx.user.updateMany({
          where: { employeeId: id },
          data: {
            passwordHash,
            isTempPassword: true,
            mustChangePassword: true,
            tempPasswordExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000),
          }
        });
        if (userUpdate.count === 0) {
          throw new Error('Employee login account was not found; invitation email was not sent.');
        }
      }

      // Update EmployeeProfile
      const profileData: any = {};
      if (gender !== undefined) profileData.gender = gender ? (gender.toUpperCase() as any) : 'MALE';
      if (dob !== undefined) profileData.dob = dob ? new Date(dob) : null;
      const fatherName = customFields && Object.prototype.hasOwnProperty.call(customFields, 'fatherName')
        ? customFields.fatherName
        : topLevelFatherName;
      if (fatherName !== undefined) profileData.fatherName = fatherName || null;
      const address = customFields?.address || {};
      const setProfileValue = (key: string, value: any) => {
        if (value !== undefined) profileData[key] = value;
      };
      setProfileValue('currentAddress', firstDefined(currentAddress, address.current));
      setProfileValue('currentAddressLine1', firstDefined(currentAddressLine1, address.currentAddressLine1));
      setProfileValue('currentAddressLine2', firstDefined(currentAddressLine2, address.currentAddressLine2));
      setProfileValue('currentLandmark', firstDefined(currentLandmark, address.currentLandmark));
      setProfileValue('district', firstDefined(currentDistrict, district, address.currentDistrict, address.district));
      setProfileValue('city', firstDefined(city, address.city));
      setProfileValue('state', firstDefined(state, address.state));
      setProfileValue('country', firstDefined(currentCountry, country, address.currentCountry, address.country));
      setProfileValue('pincode', firstDefined(pincode, address.pincode));
      setProfileValue('permanentAddress', firstDefined(permanentAddress, address.permanent));
      setProfileValue('permanentAddressLine1', firstDefined(permanentAddressLine1, address.permanentAddressLine1));
      setProfileValue('permanentAddressLine2', firstDefined(permanentAddressLine2, address.permanentAddressLine2));
      setProfileValue('permanentLandmark', firstDefined(permanentLandmark, address.permanentLandmark));
      setProfileValue('permanentDistrict', firstDefined(permanentDistrict, address.permanentDistrict));
      setProfileValue('permanentCity', firstDefined(permanentCity, address.permanentCity));
      setProfileValue('permanentState', firstDefined(permanentState, address.permanentState));
      setProfileValue('permanentCountry', firstDefined(permanentCountry, address.permanentCountry));
      setProfileValue('permanentPincode', firstDefined(permanentPincode, address.permanentPincode));
      const resolvedSameAsCurrent = firstDefined(sameAsCurrent, customFields?.sameAsCurrent);
      if (resolvedSameAsCurrent !== undefined) {
        profileData.sameAsCurrent = resolvedSameAsCurrent === true || resolvedSameAsCurrent === 'true';
      }

      if (Object.keys(profileData).length > 0) {
        await tx.employeeProfile.upsert({
          where: { employeeId: id },
          update: profileData,
          create: {
            organizationId: employee.organizationId,
            employeeId: id,
            gender: 'MALE',
            ...profileData,
          }
        });
      }

      await tx.auditLog.create({
        data: {
          organizationId: employee.organizationId,
          action: 'EMPLOYEE_UPDATE',
          module: 'EMPLOYEE',
          resourceType: 'Employee',
          resourceId: employee.id,
        },
      });

      return {
        employee,
        invitationClaimed,
        invitationAlreadySent,
        invitationAppId,
        invitationRequested,
        tempPassword,
      };
    });

    if (!result.invitationRequested) return result.employee;
    if (result.invitationAlreadySent) {
      return { ...result.employee, invitationEmailSent: true, invitationAlreadySent: true };
    }

    if (!result.invitationClaimed || !result.tempPassword) {
      return {
        ...result.employee,
        invitationEmailSent: false,
        invitationError: 'Invitation delivery is not recorded. No duplicate email was sent.',
      };
    }

    try {
      await sendWelcomeEmail(result.employee.email, result.employee.displayName, result.tempPassword);
    } catch (error) {
      let message = emailErrorMessage(error);
      console.error(`[Email Error] Invitation delivery failed for employee ${id}: ${message}`);

      try {
        const reset = await prisma.employee.updateMany({
          where: { id, status: 'PROBATION' },
          data: { status: 'INACTIVE' },
        });
        if (reset.count === 0) {
          message += ' Employee status changed during delivery and could not be reset automatically.';
        }
      } catch (statusError) {
        message += ` Employee status reset failed: ${emailErrorMessage(statusError)}`;
      }

      return {
        ...result.employee,
        status: 'INACTIVE',
        invitationEmailSent: false,
        invitationError: message,
      };
    }

    let invitationTrackingError: string | undefined;
    if (result.invitationAppId) {
      try {
        await prisma.onboardingApplication.update({
          where: { id: result.invitationAppId },
          data: { invitationSentAt: new Date() },
        });
      } catch (error) {
        invitationTrackingError = emailErrorMessage(error);
        console.error(`[Email Status Error] Could not record invitation delivery for employee ${id}: ${invitationTrackingError}`);
      }
    }

    return {
      ...result.employee,
      invitationEmailSent: true,
      ...(invitationTrackingError ? { invitationTrackingError } : {}),
    };
  }

  async deleteEmployee(id: string) {
    return prisma.$transaction(async (tx) => {
      const employee = await tx.employee.update({
        where: { id },
        data: { status: 'INACTIVE' },
      });

      // Deactivate associated user
      await tx.user.updateMany({
        where: { employeeId: id },
        data: { status: 'INACTIVE' },
      });

      await tx.auditLog.create({
        data: {
          organizationId: employee.organizationId,
          action: 'EMPLOYEE_DELETE',
          module: 'EMPLOYEE',
          resourceType: 'Employee',
          resourceId: employee.id,
        },
      });

      return employee;
    });
  }

  async getEmployeeProfileByUserIdOrEmail(userId?: string, email?: string) {
    const include: Prisma.EmployeeInclude = {
      department: true,
      designation: true,
      client: true,
      user: true,
      profile: true,
      emergencyContacts: true,
      bankAccounts: { where: { deletedAt: null }, orderBy: { isPrimary: 'desc' } },
      documents: true,
      manager: {
        select: {
          id: true,
          displayName: true,
          email: true,
          phone: true,
          department: { select: { name: true } },
          designation: { select: { name: true } }
        }
      },
      directReports: {
        select: {
          id: true,
          displayName: true,
          email: true,
          profilePicture: true,
          designation: { select: { name: true } }
        }
      },
      assetAssignments: { include: { asset: true } }
    };

    let emp = userId && userId !== 'mock-user-id'
      ? await prisma.employee.findFirst({
          where: { user: { id: userId } },
          include,
        })
      : null;

    if (!emp && email) {
      const emailMatches = await prisma.employee.findMany({
        where: { email: { equals: email, mode: 'insensitive' } },
        include,
        take: 2,
      });
      if (emailMatches.length === 1) {
        emp = emailMatches[0];
      }
    }

    if (!emp) {
      return null;
    }

    if (emp) {
      // Fetch companion onboarding application documents if any (there might be multiple drafts/attempts)
      const onboardingApps = await prisma.onboardingApplication.findMany({
        where: {
          OR: [
            { email: emp.email },
            { mobile: emp.phone || '' }
          ]
        },
        include: { documents: true },
        orderBy: { createdAt: 'desc' }
      });

      let allDocs = [...(emp as any).documents || []];
      for (const app of onboardingApps) {
        if (app.documents && app.documents.length > 0) {
          const newDocs = app.documents.filter((d: any) => !allDocs.some(existing => existing.id === d.id));
          allDocs = [...allDocs, ...newDocs];
        }
      }
      emp = { ...emp, documents: allDocs } as any;
    }

    return emp;
  }

  async getDynamicProfileEngineData(userId?: string, email?: string, role?: string) {
    if (['SUPER_ADMIN', 'SUPERADMIN'].includes(role?.toUpperCase() || '')) {
      const owner = userId ? await this.getPlatformOwnerProfile(userId) : null;
      const ownerName = owner?.name || email?.split('@')[0] || 'Platform Owner';
      return {
        header: {
          id: userId,
          displayName: ownerName,
          clientName: 'Platform Owner',
        },
        dynamicSections: [],
        values: { clientName: 'Platform Owner' },
        documents: [],
      };
    }

    const emp: any = await this.getEmployeeProfileByUserIdOrEmail(userId, email);
    if (!emp) return null;

    const clientId = emp.clientId || emp.client?.id;
    let formConfig = null;

    if (clientId) {
      formConfig = await prisma.clientFormConfig.findUnique({
        where: { clientId }
      });
    }

    const db = prisma as any;

    const onboardingApp = await db.onboardingApplication.findFirst({
      where: {
        OR: [
          { email: emp.email },
          { mobile: emp.phone }
        ]
      },
      include: { documents: true }
    });

    const offerLetter = await db.offerLetter.findFirst({
      where: { candidateId: emp.id },
      orderBy: { createdAt: 'desc' }
    });

    const joiningLetter = await db.joiningLetter?.findFirst({
      where: { employeeId: emp.id },
      orderBy: { createdAt: 'desc' }
    });

    const configSections = (formConfig?.configJson as any)?.sections || [
      {
        id: 'sec_personal',
        title: 'Personal Information',
        order: 1,
        columns: 3,
        fields: [
          { key: 'firstName', label: 'First Name', type: 'text', required: true },
          { key: 'lastName', label: 'Last Name', type: 'text', required: true },
          { key: 'gender', label: 'Gender', type: 'dropdown', options: ['MALE', 'FEMALE', 'OTHER'] },
          { key: 'dob', label: 'Date of Birth', type: 'date' },
          { key: 'bloodGroup', label: 'Blood Group', type: 'text' },
          { key: 'maritalStatus', label: 'Marital Status', type: 'text' },
          { key: 'nationality', label: 'Nationality', type: 'text' },
          { key: 'fatherName', label: "Father's Name", type: 'text' },
          { key: 'personalEmail', label: 'Personal Email', type: 'email' },
          { key: 'personalMobile', label: 'Personal Mobile', type: 'phone' }
        ]
      },
      {
        id: 'sec_address',
        title: 'Residential Address',
        order: 2,
        columns: 2,
        fields: [
          { key: 'currentAddress', label: 'Current Address', type: 'address' },
          { key: 'permanentAddress', label: 'Permanent Address', type: 'address' },
          { key: 'city', label: 'City / District', type: 'city' },
          { key: 'state', label: 'State', type: 'state' },
          { key: 'pincode', label: 'Pincode', type: 'pincode' }
        ]
      },
      {
        id: 'sec_employment',
        title: 'Employment & Organizational Details',
        order: 3,
        columns: 3,
        fields: [
          { key: 'employeeCode', label: 'Employee ID / Code', type: 'text', isReadOnly: true },
          { key: 'hrisCode', label: 'HRIS Code', type: 'text', isReadOnly: true },
          { key: 'clientName', label: 'Client Name', type: 'text', isReadOnly: true },
          { key: 'designation', label: 'Designation', type: 'text', isReadOnly: true },
          { key: 'department', label: 'Department', type: 'text', isReadOnly: true },
          { key: 'employmentType', label: 'Employment Type', type: 'text', isReadOnly: true },
          { key: 'workLocation', label: 'Work Location', type: 'text', isReadOnly: true },
          { key: 'joiningDate', label: 'Date of Joining', type: 'date', isReadOnly: true },
          { key: 'status', label: 'Employment Status', type: 'text', isReadOnly: true }
        ]
      },
      {
        id: 'sec_bank',
        title: 'Bank Account & Disbursement Details',
        order: 4,
        columns: 2,
        fields: [
          { key: 'bankName', label: 'Bank Name', type: 'text' },
          { key: 'accountNumber', label: 'Account Number', type: 'masked_text', isMasked: true },
          { key: 'ifscCode', label: 'IFSC Code', type: 'text' },
          { key: 'accountHolder', label: 'Account Holder Name', type: 'text' }
        ]
      },
      {
        id: 'sec_identity',
        title: 'Government Identity Documents',
        order: 5,
        columns: 3,
        fields: [
          { key: 'aadhaarNumber', label: 'Aadhaar Number', type: 'masked_text', isMasked: true },
          { key: 'panNumber', label: 'PAN Card Number', type: 'masked_text', isMasked: true },
          { key: 'passportNumber', label: 'Passport Number', type: 'text' }
        ]
      }
    ];

    const values: Record<string, any> = {
      firstName: emp.firstName || (onboardingApp as any)?.firstName || 'Vijay',
      lastName: emp.lastName || (onboardingApp as any)?.lastName || 'Pandey',
      gender: emp.profile?.gender || (onboardingApp as any)?.gender || 'MALE',
      dob: emp.profile?.dob || (onboardingApp as any)?.dob || '2001-01-01',
      bloodGroup: emp.profile?.bloodGroup || (onboardingApp as any)?.bloodGroup || 'O+ (Positive)',
      maritalStatus: emp.profile?.maritalStatus || (onboardingApp as any)?.maritalStatus || 'Single',
      nationality: emp.profile?.nationality || (onboardingApp as any)?.nationality || 'Indian',
      fatherName: (onboardingApp as any)?.fatherName || 'Ramesh Pandey',
      personalEmail: emp.email || (onboardingApp as any)?.email || 'N/A',
      personalMobile: emp.phone || (onboardingApp as any)?.mobile || 'N/A',
      currentAddress: emp.profile?.currentAddress || (onboardingApp as any)?.address || 'Noid Sc-15',
      permanentAddress: emp.profile?.permanentAddress || (onboardingApp as any)?.permanentAddress || 'Noid Sc-15',
      city: emp.profile?.city || (onboardingApp as any)?.city || 'Ambedkar Nagar',
      state: emp.profile?.state || (onboardingApp as any)?.state || 'Uttar Pradesh',
      pincode: emp.profile?.pincode || (onboardingApp as any)?.pincode || '201301',
      employeeCode: emp.employeeCode || 'LP0014',
      hrisCode: emp.hrisEmployeeCode || emp.employeeCode || 'LP0014',
      clientName: emp.client?.clientName || emp.client?.name || (onboardingApp as any)?.client?.clientName || 'Not Assigned',
      designation: emp.designation?.title || (onboardingApp as any)?.designation || 'Trainee',
      department: emp.department?.name || (onboardingApp as any)?.department || 'Engineering & Technology',
      employmentType: emp.employmentType?.replace('_', ' ') || 'FULL TIME',
      workLocation: emp.workLocation || (onboardingApp as any)?.workLocation || 'Corporate HQ, Gurugram',
      joiningDate: emp.joinDate || (onboardingApp as any)?.joiningDate || '2026-08-01',
      status: emp.status || 'ACTIVE',
      bankName: emp.bankAccounts?.[0]?.bankName || (onboardingApp as any)?.bankName || null,
      accountNumber: emp.bankAccounts?.[0]?.accountNumber || (onboardingApp as any)?.accountNumber || null,
      ifscCode: emp.bankAccounts?.[0]?.ifscCode || (onboardingApp as any)?.ifscCode || null,
      accountHolder: emp.bankAccounts?.[0]?.accountHolderName || emp.displayName,
      aadhaarNumber: (onboardingApp as any)?.aadhaarNumber || '5656 8912 3456',
      panNumber: (onboardingApp as any)?.panNumber || 'BPYPN5656K',
      passportNumber: (onboardingApp as any)?.passportNumber || 'Not Submitted'
    };

    return {
      header: {
        id: emp.id,
        displayName: emp.displayName,
        firstName: values.firstName,
        lastName: values.lastName,
        profilePicture: emp.profilePicture,
        employeeCode: values.employeeCode,
        hrisEmployeeCode: values.hrisCode,
        designation: values.designation,
        department: values.department,
        clientName: values.clientName,
        employmentType: values.employmentType,
        status: values.status,
        managerName: emp.manager?.displayName || 'Sanjay Gupta (HR)',
        workLocation: values.workLocation,
        joinDate: values.joiningDate,
        email: values.personalEmail,
        phone: values.personalMobile
      },
      dynamicSections: configSections,
      values,
      documents: [
        ...(offerLetter ? [{ id: offerLetter.id, title: `Offer Letter — ${(offerLetter as any).candidateName || emp.displayName}`, category: 'Offer Letter', fileUrl: `/api/offer-letters/${offerLetter.id}/pdf`, isOfferLetter: true }] : []),
        ...(joiningLetter ? [{ id: joiningLetter.id, title: `Joining Letter — ${(joiningLetter as any).employeeName || emp.displayName}`, category: 'Joining Letter', fileUrl: `/api/joining-letters/${joiningLetter.id}/pdf`, isJoiningLetter: true }] : []),
        ...(emp.documents || []).map((d: any) => ({
          id: d.id,
          title: d.title || d.fileName,
          category: d.category || 'Identity Document',
          fileUrl: d.fileUrl || d.url || null
        }))
      ],
      modules: {
        attendance: true,
        leave: true,
        payroll: true,
        assets: true,
        performance: true,
        training: true,
        org: true,
        helpdesk: true,
        timeline: true,
        requests: true,
        settings: true
      }
    };
  }
}

