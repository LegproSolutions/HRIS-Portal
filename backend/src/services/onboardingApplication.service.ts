import { prisma } from '../config/prisma';
import { OnboardingSectionType, OnboardingSectionStatus, OnboardingStatus, OnboardingDocumentType } from '@prisma/client';

export class OnboardingApplicationService {
  async createApplication(data: { clientId: string; candidateName: string; mobile: string; email: string }) {
    return prisma.$transaction(async (tx) => {
      const app = await tx.onboardingApplication.create({
        data: {
          clientId: data.clientId,
          candidateName: data.candidateName,
          mobile: data.mobile,
          email: data.email,
          status: 'DRAFT',
        },
      });

      const sectionTypes: OnboardingSectionType[] = ['PERSONAL', 'AADHAAR', 'PAN', 'BANK', 'EDUCATION', 'DOCUMENTS'];
      for (const sectionType of sectionTypes) {
        await tx.onboardingSection.create({
          data: {
            applicationId: app.id,
            sectionType,
            status: 'PENDING',
          },
        });
      }

      await tx.onboardingAuditLog.create({
        data: {
          applicationId: app.id,
          action: 'APPLICATION_CREATE',
          remarks: 'Application draft created',
          performedBy: data.candidateName,
        },
      });

      return app;
    });
  }

  async getApplication(id: string) {
    const app = await prisma.onboardingApplication.findUnique({
      where: { id },
      include: {
        sections: true,
        documents: true,
        auditLogs: {
          orderBy: { performedAt: 'desc' },
        },
        client: true,
      },
    });
    return this.mergeEmployeeDetails(app);
  }

  async getApplicationStatus(id: string) {
    return prisma.onboardingApplication.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        submittedAt: true,
        updatedAt: true
      }
    });
  }

  async updateApplication(id: string, data: any) {
    const app = await prisma.onboardingApplication.findUnique({
      where: { id },
      include: { sections: true }
    });
    if (!app) throw new Error('Application not found');
    if (app.status === 'APPROVED' || app.status === 'REJECTED') {
      throw new Error('Application is locked and cannot be edited');
    }

    return prisma.$transaction(async (tx) => {
      // Build update fields dynamically to avoid overwriting approved sections
      const updateData: any = {};
      
      const personalApproved = app.sections.find(s => s.sectionType === 'PERSONAL')?.status === 'APPROVED';
      const aadhaarApproved = app.sections.find(s => s.sectionType === 'AADHAAR')?.status === 'APPROVED';
      const panApproved = app.sections.find(s => s.sectionType === 'PAN')?.status === 'APPROVED';
      const bankApproved = app.sections.find(s => s.sectionType === 'BANK')?.status === 'APPROVED';
      const educationApproved = app.sections.find(s => s.sectionType === 'EDUCATION')?.status === 'APPROVED';

      if (!personalApproved) {
        if (data.candidateName !== undefined) updateData.candidateName = data.candidateName;
        else if (data.name !== undefined) updateData.candidateName = data.name;
        else if (data.fullName !== undefined) updateData.candidateName = data.fullName;
        if (data.fatherName !== undefined) updateData.fatherName = data.fatherName;
        if (data.dob !== undefined) updateData.dob = data.dob ? new Date(data.dob) : null;
        if (data.gender !== undefined) updateData.gender = data.gender;
        if (data.address !== undefined) updateData.address = data.address;
        if (data.mobile !== undefined) updateData.mobile = data.mobile;
        if (data.email !== undefined) updateData.email = data.email;
      }

      if (data.unit !== undefined) updateData.unit = data.unit || null;
      if (data.joinDate !== undefined) updateData.joinDate = data.joinDate ? new Date(data.joinDate) : null;
      if (data.employmentType !== undefined) updateData.employmentType = data.employmentType || null;
      if (data.scheme !== undefined) updateData.scheme = data.scheme || null;
      
      if (!aadhaarApproved) {
        if (data.aadhaarNumber !== undefined) updateData.aadhaarNumber = data.aadhaarNumber;
      }

      if (!panApproved) {
        if (data.panNumber !== undefined) updateData.panNumber = data.panNumber;
      }

      if (!bankApproved) {
        if (data.bankAccountHolderName !== undefined) updateData.bankAccountHolderName = data.bankAccountHolderName;
        if (data.bankAccountNumber !== undefined) updateData.bankAccountNumber = data.bankAccountNumber;
        if (data.bankIfscCode !== undefined) updateData.bankIfscCode = data.bankIfscCode;
        if (data.bankName !== undefined) updateData.bankName = data.bankName;
      }

      if (!educationApproved) {
        if (data.educationQualification !== undefined) updateData.educationQualification = data.educationQualification;
        if (data.educationBoard !== undefined) updateData.educationBoard = data.educationBoard;
        if (data.educationPassingYear !== undefined) updateData.educationPassingYear = data.educationPassingYear ? parseInt(data.educationPassingYear) : null;
        if (data.educationPercentage !== undefined) updateData.educationPercentage = data.educationPercentage;
      }

      if (data.uanNumber !== undefined) updateData.uanNumber = data.uanNumber;
      if (data.esicNumber !== undefined) updateData.esicNumber = data.esicNumber;
      if (data.pfApplicable !== undefined) updateData.pfApplicable = data.pfApplicable;
      if (data.esicApplicable !== undefined) updateData.esicApplicable = data.esicApplicable;

      // Update linked Employee / EmployeeProfile with onboarding details
      const employee = await tx.employee.findFirst({
        where: { email: app.email }
      });

      if (employee) {
        const profileUpdate: any = {};
        
        if (data.gender !== undefined) profileUpdate.gender = data.gender.toUpperCase();
        if (data.dob !== undefined) profileUpdate.dob = data.dob ? new Date(data.dob) : null;
        if (data.panNumber !== undefined) profileUpdate.panNumber = data.panNumber;
        if (data.aadhaarNumber !== undefined) profileUpdate.aadharNumber = data.aadhaarNumber;
        
        // Address details mapping
        if (data.currentAddressLine1 !== undefined || data.currentAddressLine2 !== undefined || data.currentLandmark !== undefined) {
          const line1 = data.currentAddressLine1 || '';
          const line2 = data.currentAddressLine2 || '';
          const landmark = data.currentLandmark || '';
          profileUpdate.currentAddress = [line1, line2, landmark].filter(Boolean).join(', ');
        }
        if (data.permanentAddressLine1 !== undefined || data.permanentAddressLine2 !== undefined || data.permanentLandmark !== undefined) {
          const line1 = data.permanentAddressLine1 || '';
          const line2 = data.permanentAddressLine2 || '';
          const landmark = data.permanentLandmark || '';
          profileUpdate.permanentAddress = [line1, line2, landmark].filter(Boolean).join(', ');
        }
        
        if (data.city !== undefined) profileUpdate.city = data.city;
        if (data.state !== undefined) profileUpdate.state = data.state;
        if (data.district !== undefined) profileUpdate.district = data.district;
        if (data.currentCountry !== undefined) profileUpdate.country = data.currentCountry;
        if (data.pincode !== undefined) profileUpdate.pincode = data.pincode;
        
        if (data.sameAsCurrent !== undefined) {
          profileUpdate.sameAsCurrent = data.sameAsCurrent === 'true' || data.sameAsCurrent === true;
        }
        
        if (data.permanentCity !== undefined) profileUpdate.permanentCity = data.permanentCity;
        if (data.permanentState !== undefined) profileUpdate.permanentState = data.permanentState;
        if (data.permanentDistrict !== undefined) profileUpdate.permanentDistrict = data.permanentDistrict;

        // Emergency contact info
        if (data.emergencyName !== undefined || data.emergencyMobile !== undefined || data.emergencyRelationship !== undefined) {
          const contact = await tx.emergencyContact.findFirst({
            where: { employeeId: employee.id }
          });
          
          const nameVal = data.emergencyName !== undefined ? data.emergencyName : (contact?.name || '');
          const relVal = data.relationship !== undefined ? data.relationship : (data.emergencyRelationship !== undefined ? data.emergencyRelationship : (contact?.relationship || ''));
          const phoneVal = data.emergencyMobile !== undefined ? data.emergencyMobile : (contact?.phone || '');
          
          if (contact) {
            await tx.emergencyContact.update({
              where: { id: contact.id },
              data: {
                name: nameVal,
                relationship: relVal,
                phone: phoneVal
              }
            });
          } else {
            await tx.emergencyContact.create({
              data: {
                organizationId: employee.organizationId,
                employeeId: employee.id,
                name: nameVal,
                relationship: relVal,
                phone: phoneVal,
                isPrimary: true
              }
            });
          }
        }

        if (Object.keys(profileUpdate).length > 0) {
          await tx.employeeProfile.upsert({
            where: { employeeId: employee.id },
            update: profileUpdate,
            create: {
              organizationId: employee.organizationId,
              employeeId: employee.id,
              ...profileUpdate
            }
          });
        }
      }

      updateData.lastActivityAt = new Date();

      const updated = await tx.onboardingApplication.update({
        where: { id },
        data: updateData,
      });

      await tx.onboardingAuditLog.create({
        data: {
          applicationId: id,
          action: 'APPLICATION_UPDATE',
          remarks: 'Application draft updated by candidate',
          performedBy: app.candidateName,
        },
      });

      return this.mergeEmployeeDetails(updated);
    });
  };

  async submitApplication(id: string) {
    const app = await prisma.onboardingApplication.findUnique({
      where: { id },
      include: { sections: true }
    });
    if (!app) throw new Error('Application not found');
    
    const newStatus: OnboardingStatus = app.status === 'CHANGES_REQUESTED' ? 'RESUBMITTED' : 'SUBMITTED';

    return prisma.$transaction(async (tx) => {
      // Any non-approved sections are set back to PENDING when submitting/resubmitting
      await tx.onboardingSection.updateMany({
        where: {
          applicationId: id,
          status: { in: ['CHANGES_REQUESTED', 'REJECTED', 'PENDING'] }
        },
        data: {
          status: 'PENDING'
        }
      });

      const updated = await tx.onboardingApplication.update({
        where: { id },
        data: {
          status: newStatus,
          submittedAt: new Date(),
        },
      });

      await tx.onboardingAuditLog.create({
        data: {
          applicationId: id,
          action: 'APPLICATION_SUBMIT',
          remarks: `Application submitted for HR verification. Status: ${newStatus}`,
          performedBy: app.candidateName,
        },
      });

      return this.mergeEmployeeDetails(updated);
    });
  }

  // HR Verification Operations
  async getVerificationQueue(filters: { clientId?: string; status?: OnboardingStatus; candidateName?: string; mobile?: string; email?: string; employeeId?: string }) {
    const where: any = {};
    if (filters.clientId) where.clientId = filters.clientId;
    if (filters.status) where.status = filters.status;
    
    if (filters.candidateName && filters.candidateName.trim() !== '') {
      where.candidateName = { contains: filters.candidateName.trim(), mode: 'insensitive' };
    }
    
    if (filters.mobile && filters.mobile.trim() !== '') {
      where.mobile = { contains: filters.mobile.trim(), mode: 'insensitive' };
    }

    const emailConditions: any[] = [];
    if (filters.email && filters.email.trim() !== '') {
      emailConditions.push({ contains: filters.email.trim(), mode: 'insensitive' });
    }

    if (filters.employeeId && filters.employeeId.trim() !== '') {
      const matchingEmployees = await prisma.employee.findMany({
        where: {
          employeeCode: {
            contains: filters.employeeId.trim(),
            mode: 'insensitive',
          },
        },
        select: { email: true },
      });
      const emails = matchingEmployees.map((e) => e.email);
      emailConditions.push({ in: emails });
    }

    if (emailConditions.length > 0) {
      if (emailConditions.length === 1) {
        where.email = emailConditions[0];
      } else {
        where.AND = emailConditions.map(cond => ({ email: cond }));
      }
    }

    return prisma.onboardingApplication.findMany({
      where,
      include: {
        client: true,
        sections: true,
        documents: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async verifySection(applicationId: string, sectionType: OnboardingSectionType, status: OnboardingSectionStatus, remarks: string, verifiedBy: string) {
    return prisma.$transaction(async (tx) => {
      const section = await tx.onboardingSection.update({
        where: {
          applicationId_sectionType: {
            applicationId,
            sectionType,
          },
        },
        data: {
          status,
          remarks,
          verifiedBy,
          verifiedAt: new Date(),
        },
      });

      await tx.onboardingAuditLog.create({
        data: {
          applicationId,
          action: `SECTION_${status}`,
          remarks: `Section ${sectionType} marked as ${status}. Remarks: ${remarks || 'None'}`,
          performedBy: verifiedBy,
        },
      });

      // Automatically transition application status if needed
      const allSections = await tx.onboardingSection.findMany({
        where: { applicationId }
      });

      let autoStatus: OnboardingStatus | null = null;
      if (allSections.some(s => s.status === 'CHANGES_REQUESTED')) {
        autoStatus = 'CHANGES_REQUESTED';
      } else if (allSections.every(s => s.status === 'APPROVED')) {
        autoStatus = 'APPROVED';
      }

      if (autoStatus) {
        await tx.onboardingApplication.update({
          where: { id: applicationId },
          data: {
            status: autoStatus,
            ...(autoStatus === 'APPROVED' ? { approvedAt: new Date(), approvedBy: verifiedBy } : {})
          }
        });

        await tx.onboardingAuditLog.create({
          data: {
            applicationId,
            action: `APPLICATION_${autoStatus}`,
            remarks: `Application status transitioned to ${autoStatus} automatically by system based on section approvals`,
            performedBy: 'SYSTEM',
          }
        });
      }

      return section;
    });
  }

  async deleteSectionRemarks(applicationId: string, sectionType: OnboardingSectionType, verifiedBy: string) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.onboardingSection.findUnique({
        where: {
          applicationId_sectionType: {
            applicationId,
            sectionType,
          },
        },
      });

      const section = await tx.onboardingSection.update({
        where: {
          applicationId_sectionType: {
            applicationId,
            sectionType,
          },
        },
        data: {
          remarks: '',
          verifiedBy,
          verifiedAt: new Date(),
        },
      });

      await tx.onboardingAuditLog.create({
        data: {
          applicationId,
          action: `SECTION_REMARKS_DELETED`,
          remarks: `Section ${sectionType} changes info message was deleted. Previous message: "${existing?.remarks || ''}"`,
          performedBy: verifiedBy,
        },
      });

      return section;
    });
  }

  async approveApplication(id: string, approvedBy: string, statutoryDetails?: { uanNumber?: string; esicNumber?: string; pfApplicable?: boolean; esicApplicable?: boolean }) {
    if (statutoryDetails) {
      if (statutoryDetails.pfApplicable && !statutoryDetails.uanNumber) {
        throw new Error('UAN Number is required when PF is applicable');
      }
      if (statutoryDetails.esicApplicable && !statutoryDetails.esicNumber) {
        throw new Error('ESIC Number is required when ESIC is applicable');
      }
    }

    return prisma.$transaction(async (tx) => {
      const uan = statutoryDetails?.uanNumber || null;
      const esic = statutoryDetails?.esicNumber || null;
      const pfApp = statutoryDetails?.pfApplicable ?? false;
      const esicApp = statutoryDetails?.esicApplicable ?? false;

      const updated = await tx.onboardingApplication.update({
        where: { id },
        data: {
          status: 'APPROVED',
          approvedAt: new Date(),
          approvedBy,
          uanNumber: uan,
          esicNumber: esic,
          pfApplicable: pfApp,
          esicApplicable: esicApp,
        },
      });

      // Force approve all sections
      await tx.onboardingSection.updateMany({
        where: { applicationId: id },
        data: {
          status: 'APPROVED',
          verifiedBy: approvedBy,
          verifiedAt: new Date(),
        },
      });

      // Find and activate employee
      const employee = await tx.employee.findFirst({
        where: { email: updated.email }
      });

      if (employee) {
        await tx.employee.update({
          where: { id: employee.id },
          data: { status: 'ACTIVE' }
        });

        await tx.employeeProfile.upsert({
          where: { employeeId: employee.id },
          update: {
            uanNumber: uan,
            pfNumber: uan,
            esiNumber: esic,
            pfApplicable: pfApp,
            esicApplicable: esicApp,
          },
          create: {
            organizationId: employee.organizationId,
            employeeId: employee.id,
            uanNumber: uan,
            pfNumber: uan,
            esiNumber: esic,
            pfApplicable: pfApp,
            esicApplicable: esicApp,
          }
        });
      }

      await tx.onboardingAuditLog.create({
        data: {
          applicationId: id,
          action: 'APPLICATION_APPROVED',
          remarks: 'Application fully approved by HR. Statutory details configured.',
          performedBy: approvedBy,
        },
      });

      return updated;
    });
  }

  async rejectApplication(id: string, rejectedBy: string, rejectionReason: string) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.onboardingApplication.update({
        where: { id },
        data: {
          status: 'REJECTED',
          rejectedAt: new Date(),
          rejectedBy,
          rejectionReason,
        },
      });

      await tx.onboardingSection.updateMany({
        where: { applicationId: id },
        data: {
          status: 'REJECTED',
          remarks: rejectionReason,
          verifiedBy: rejectedBy,
          verifiedAt: new Date(),
        },
      });

      await tx.onboardingAuditLog.create({
        data: {
          applicationId: id,
          action: 'APPLICATION_REJECTED',
          remarks: `Application rejected by HR. Reason: ${rejectionReason}`,
          performedBy: rejectedBy,
        },
      });

      return updated;
    });
  }

  async uploadDocument(applicationId: string, documentType: OnboardingDocumentType, fileName: string, fileUrl: string, mimeType: string, performedBy: string = 'Candidate', performedByRole: string = 'CANDIDATE') {
    return prisma.$transaction(async (tx) => {
      let existing = null;
      if (documentType === 'EDUCATION_CERTIFICATE') {
        const prefix = fileName.split('_')[0] + '_';
        existing = await tx.onboardingDocument.findFirst({
          where: {
            applicationId,
            documentType,
            fileName: { startsWith: prefix }
          }
        });
      } else if (documentType === 'AADHAAR') {
        const prefix = fileName.toLowerCase().includes('front') ? 'Aadhaar_Front_' : 'Aadhaar_Back_';
        existing = await tx.onboardingDocument.findFirst({
          where: {
            applicationId,
            documentType,
            fileName: { startsWith: prefix }
          }
        });
      } else {
        existing = await tx.onboardingDocument.findFirst({
          where: { applicationId, documentType }
        });
      }

      if (existing) {
        await tx.onboardingDocument.delete({ where: { id: existing.id } });
      }

      const doc = await tx.onboardingDocument.create({
        data: {
          applicationId,
          documentType,
          fileName,
          fileUrl,
          mimeType,
        },
      });

      await tx.onboardingApplication.update({
        where: { id: applicationId },
        data: { lastActivityAt: new Date() }
      });

      await tx.onboardingAuditLog.create({
        data: {
          applicationId,
          action: existing ? 'DOCUMENT_REPLACE' : 'DOCUMENT_UPLOAD',
          remarks: `${existing ? 'Replaced' : 'Uploaded'} document: ${documentType} (${fileName})`,
          performedBy,
          metadata: { role: performedByRole }
        },
      });

      return doc;
    });
  }

  async deleteDocument(id: string) {
    const doc = await prisma.onboardingDocument.findUnique({ where: { id } });
    if (!doc) throw new Error('Document not found');

    return prisma.$transaction(async (tx) => {
      await tx.onboardingDocument.delete({ where: { id } });

      await tx.onboardingAuditLog.create({
        data: {
          applicationId: doc.applicationId,
          action: 'DOCUMENT_DELETE',
          remarks: `Deleted document of type ${doc.documentType}`,
          performedBy: 'Candidate',
        },
      });

      return doc;
    });
  }

  private async mergeEmployeeDetails(app: any) {
    if (!app) return app;
    const emp = await prisma.employee.findFirst({
      where: { email: app.email },
      include: {
        profile: true,
        client: true,
        department: true,
        designation: true,
        emergencyContacts: true,
      }
    });
    if (emp) {
      app.employeeCode = emp.employeeCode;
      app.employee_code = emp.employeeCode;
      app.candidateName = emp.displayName;
      app.mobile = emp.phone;
      app.email = emp.email;
      app.clientId = emp.clientId;
      app.joinDate = app.joinDate || emp.joinDate;
      app.employmentType = app.employmentType || (emp.employmentType === 'FULL_TIME' ? 'Full Time' : emp.employmentType);
      app.unit = app.unit || emp.workLocation || '';
      app.department = emp.department?.name;
      app.designation = emp.designation?.name;
      app.client = { clientName: emp.client?.clientName || '' };
      app.personal_email = emp.email;
      app.salary = emp.currentSalary ? String(emp.currentSalary) : '';

      if (emp.managerId) {
        const mgr = await prisma.employee.findUnique({
          where: { id: emp.managerId }
        });
        if (mgr) {
          app.reporting_supervisor = mgr.displayName;
        }
      }

      if (emp.profile) {
        if (!app.fatherName?.trim() && emp.profile.fatherName?.trim()) {
          app.fatherName = emp.profile.fatherName;
        }
        app.gender = emp.profile.gender ? (emp.profile.gender.charAt(0).toUpperCase() + emp.profile.gender.slice(1).toLowerCase()) : undefined;
        if (emp.profile.dob) {
          app.dob = emp.profile.dob;
        }
        app.panNumber = emp.profile.panNumber;
        app.aadhaarNumber = emp.profile.aadharNumber;
        app.uanNumber = emp.profile.uanNumber;
        app.esicNumber = emp.profile.esiNumber;
        app.pfApplicable = emp.profile.pfApplicable;
        app.esicApplicable = emp.profile.esicApplicable;
        
        // Map individual address fields back
        const currentAddr = emp.profile.currentAddress || '';
        const currentParts = currentAddr.split(',').map(s => s.trim());
        app.currentAddressLine1 = currentParts[0] || '';
        app.currentAddressLine2 = currentParts[1] || '';
        app.currentLandmark = currentParts[2] || '';
        
        const permAddr = emp.profile.permanentAddress || '';
        const permParts = permAddr.split(',').map(s => s.trim());
        app.permanentAddressLine1 = permParts[0] || '';
        app.permanentAddressLine2 = permParts[1] || '';
        app.permanentLandmark = permParts[2] || '';
        
        app.state = emp.profile.state || '';
        app.district = emp.profile.district || '';
        app.city = emp.profile.city || '';
        app.currentCountry = emp.profile.country || 'India';
        app.pincode = emp.profile.pincode || '';
        app.sameAsCurrent = emp.profile.sameAsCurrent ? 'true' : 'false';
        
        app.permanentState = emp.profile.permanentState || '';
        app.permanentDistrict = emp.profile.permanentDistrict || '';
        app.permanentCity = emp.profile.permanentCity || '';
        app.permanentCountry = emp.profile.country || 'India';
        app.permanentPincode = emp.profile.pincode || '';
        
        app.address = emp.profile.permanentAddress || emp.profile.currentAddress;
      }

      const primaryContact = (emp as any).emergencyContacts?.[0];
      app.emergencyName = primaryContact?.name || '';
      app.emergencyRelationship = primaryContact?.relationship || '';
      app.emergencyMobile = primaryContact?.phone || '';

      if (!app.scheme) {
        app.scheme = emp.scheme || '';
      }
    }
    return app;
  }

  // HR Assistance Workflow Methods
  async requestHRAssistance(id: string, reason: string, message?: string, requestedBy: string = 'Candidate') {
    const app = await prisma.onboardingApplication.findUnique({ where: { id } });
    if (!app) throw new Error('Application not found');
    if (app.status === 'HR_ASSISTANCE_REQUIRED') throw new Error('HR Assistance is already requested.');

    return prisma.$transaction(async (tx) => {
      const updated = await tx.onboardingApplication.update({
        where: { id },
        data: {
          status: 'HR_ASSISTANCE_REQUIRED',
          hrAssistanceRequestedAt: new Date(),
          hrAssistanceReason: reason,
          hrAssistanceMessage: message,
          lastActivityAt: new Date()
        }
      });

      await tx.onboardingAuditLog.create({
        data: {
          applicationId: id,
          action: 'HR_ASSISTANCE_REQUESTED',
          remarks: `Assistance requested. Reason: ${reason}. Message: ${message || 'None'}`,
          performedBy: requestedBy,
        }
      });
      return updated;
    });
  }

  async startHRCompletion(id: string, hrUserId: string, roleMode: string = 'HR') {
    const app = await prisma.onboardingApplication.findUnique({ where: { id } });
    if (!app) throw new Error('Application not found');

    return prisma.$transaction(async (tx) => {
      const updated = await tx.onboardingApplication.update({
        where: { id },
        data: {
          status: 'HR_COMPLETING',
          hrAssistanceResolvedAt: new Date(),
          hrAssistanceResolvedBy: hrUserId,
          lastActivityAt: new Date()
        }
      });

      await tx.onboardingAuditLog.create({
        data: {
          applicationId: id,
          action: roleMode === 'SUPERVISOR' ? 'SUPERVISOR_COMPLETION_STARTED' : 'HR_COMPLETION_STARTED',
          remarks: roleMode === 'SUPERVISOR' ? 'Supervisor started completing onboarding on behalf of candidate' : 'HR started completing onboarding on behalf of candidate',
          performedBy: hrUserId,
          metadata: { role: roleMode }
        }
      });
      return updated;
    });
  }

  async hrSubmitOnBehalf(id: string, hrUserId: string, roleMode: string = 'HR') {
    const app = await prisma.onboardingApplication.findUnique({ where: { id } });
    if (!app) throw new Error('Application not found');

    const newStatus: OnboardingStatus = 'SUBMITTED';

    return prisma.$transaction(async (tx) => {
      await tx.onboardingSection.updateMany({
        where: {
          applicationId: id,
          status: { in: ['CHANGES_REQUESTED', 'REJECTED', 'PENDING'] }
        },
        data: { status: 'PENDING' }
      });

      const updated = await tx.onboardingApplication.update({
        where: { id },
        data: {
          status: newStatus,
          submittedAt: new Date(),
          completedBy: hrUserId,
          completionMode: roleMode,
          lastActivityAt: new Date()
        }
      });

      await tx.onboardingAuditLog.create({
        data: {
          applicationId: id,
          action: 'APPLICATION_SUBMIT',
          remarks: `Application submitted on behalf of candidate by HR. Status: ${newStatus}`,
          performedBy: hrUserId,
          metadata: { role: 'HR' }
        }
      });

      return this.mergeEmployeeDetails(updated);
    });
  }

  async getAssistanceStats(clientId?: string) {
    const stalledDate = new Date();
    stalledDate.setDate(stalledDate.getDate() - 3); // configurable threshold, e.g., 3 days

    const whereClient = clientId ? { clientId } : {};

    const hrAssistanceCount = await prisma.onboardingApplication.count({
      where: { ...whereClient, status: 'HR_ASSISTANCE_REQUIRED' }
    });

    const stalledCount = await prisma.onboardingApplication.count({
      where: {
        ...whereClient,
        status: { in: ['DRAFT', 'INVITATION_ACCEPTED', 'CHANGES_REQUESTED'] },
        lastActivityAt: { lt: stalledDate }
      }
    });

    return { hrAssistanceCount, stalledCount };
  }

  async getStalledCandidates(clientId?: string, daysThreshold: number = 3) {
    const stalledDate = new Date();
    stalledDate.setDate(stalledDate.getDate() - daysThreshold);
    
    const whereClient = clientId ? { clientId } : {};

    return prisma.onboardingApplication.findMany({
      where: {
        ...whereClient,
        status: { in: ['DRAFT', 'INVITATION_ACCEPTED', 'CHANGES_REQUESTED'] },
        lastActivityAt: { lt: stalledDate }
      },
      include: {
        client: true,
      },
      orderBy: { lastActivityAt: 'asc' }
    });
  }
}
