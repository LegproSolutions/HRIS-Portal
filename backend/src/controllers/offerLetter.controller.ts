import { Request, Response, NextFunction } from 'express';
import { OfferLetterService } from '../services/offerLetter.service';
import { successResponse, errorResponse } from '../utils/response';
import { prisma } from '../config/prisma';
import { sendOfferLetterEmail } from '../utils/email';

const service = new OfferLetterService();

// ─── Helper: resolve orgId ────────────────────────────────────────────────────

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


// ─── Controller ──────────────────────────────────────────────────────────────

export class OfferLetterController {

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await getOrgId(req);
      const record = await service.create(orgId, {
        ...req.body,
        generatedBy: (req as any).user?.email ?? (req as any).user?.id,
      });
      return successResponse(res, record, 'Offer letter created successfully', 201);
    } catch (err) { next(err); }
  }

  async createBulk(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await getOrgId(req);
      const { rows, batchId } = req.body;
      if (!Array.isArray(rows) || rows.length === 0) {
        return errorResponse(res, 'rows array is required', 400);
      }
      const enriched = rows.map((r: any) => ({ ...r, generatedBy: (req as any).user?.email }));
      const results = await service.createBulk(orgId, enriched, batchId ?? `BATCH-${Date.now()}`);
      const succeeded = results.filter((r) => r.success).length;
      const failed = results.filter((r) => !r.success).length;
      return successResponse(res, { results, succeeded, failed, total: rows.length }, 'Bulk offer letters processed');
    } catch (err) { next(err); }
  }

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await getOrgId(req);
      const user = (req as any).user;
      let supervisorClientName: string | undefined;

      if (user) {
        const dbUser = await prisma.user.findFirst({
          where: {
            OR: [
              { id: user.id },
              { email: user.email }
            ]
          },
          include: {
            client: true
          }
        });
        if (dbUser?.client) {
          supervisorClientName = dbUser.client.clientName;
        }
      }

      const records = await service.getAll(orgId, {
        status: req.query.status as string,
        search: req.query.search as string,
        supervisorClientName,
      });
      return successResponse(res, records, 'Offer letters retrieved');
    } catch (err) { next(err); }
  }

  async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await service.getById(req.params.id);
      if (!record) return errorResponse(res, 'Offer letter not found', 404);
      return successResponse(res, record, 'Offer letter retrieved');
    } catch (err) { next(err); }
  }

  async stats(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = await getOrgId(req);
      const user = (req as any).user;
      let supervisorClientName: string | undefined;

      if (user) {
        const dbUser = await prisma.user.findFirst({
          where: {
            OR: [
              { id: user.id },
              { email: user.email }
            ]
          },
          include: {
            client: true
          }
        });
        if (dbUser?.client) {
          supervisorClientName = dbUser.client.clientName;
        }
      }

      const data = await service.getStats(orgId, supervisorClientName);
      return successResponse(res, data, 'Stats retrieved');
    } catch (err) { next(err); }
  }

  async send(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await service.markSent(req.params.id, req.body.email ?? '', (req as any).user?.email);
      
      // Send offer letter email to candidate
      await sendOfferLetterEmail(
        record.candidateEmail,
        record.candidateName,
        record.designation,
        record.companyName || 'LEGPRO Technologies Pvt. Ltd.',
        `http://localhost:5173/offer-letters/${record.id}/pdf`,
        record.id
      );

      return successResponse(res, record, 'Marked as sent');
    } catch (err) { next(err); }
  }

  async revoke(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await service.revoke(req.params.id, (req as any).user?.email);
      return successResponse(res, record, 'Offer letter revoked');
    } catch (err) { next(err); }
  }

  async downloadPdf(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await service.getById(req.params.id);
      if (!record) return errorResponse(res, 'Offer letter not found', 404);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="Offer_Letter_${record.candidateName.replace(/\s+/g, '_')}.pdf"`);

      const PDFDocument = require('pdfkit');
      const doc = new PDFDocument({ size: 'A4', margin: 50 });

      doc.pipe(res);

      // Header / Letterhead
      doc.fillColor('#4F46E5').fontSize(20).text('LEGPRO', 50, 50, { bold: true });
      doc.fillColor('#111827').fontSize(14).text(' Technologies Pvt. Ltd.', 130, 55);
      doc.fillColor('#4B5563').fontSize(9).text('123, Tech Park, Bangalore - 560001', 50, 75);
      doc.text('Date: ' + new Date(record.generatedAt || record.createdAt).toLocaleDateString('en-IN'), 400, 55, { align: 'right' });
      doc.text('Ref: OL-2025-' + record.id.slice(-3), 400, 70, { align: 'right' });

      doc.moveTo(50, 95).lineTo(545, 95).strokeColor('#E5E7EB').stroke();

      // Body
      doc.fillColor('#111827').fontSize(11).text('Dear ' + record.candidateName + ',', 50, 120);
      
      const bodyText = `We are delighted to extend an offer of employment to you for the position of ${record.designation} in the ${record.department || 'Engineering'} department at LEGPRO Technologies Pvt. Ltd.`;
      doc.text(bodyText, 50, 145, { lineGap: 4 });

      // Offer Details Table/Box
      doc.rect(50, 190, 495, 140).fillColor('#F9FAFB').fillAndStroke('#E5E7EB');
      
      doc.fillColor('#111827').fontSize(10);
      const startY = 205;
      const details = [
        { label: 'Position', value: record.designation },
        { label: 'Department', value: record.department || 'Engineering' },
        { label: 'Joining Date', value: record.joiningDate || '—' },
        { label: 'Annual CTC', value: record.annualCTC ? `Rs. ${Number(record.annualCTC).toLocaleString('en-IN')} per annum` : '—' },
        { label: 'Work Location', value: record.workLocation || 'Bangalore, Karnataka' },
        { label: 'Employment Type', value: record.employmentType || 'Full-time, Permanent' }
      ];

      details.forEach((item, index) => {
        const y = startY + index * 20;
        doc.fillColor('#4B5563').text(item.label, 70, y);
        doc.fillColor('#111827').text(item.value, 300, y, { bold: true });
      });

      // Next paragraph
      const noteText = `This offer is contingent upon successful completion of background verification and submission of required documents. Please sign and return a copy of this letter by ${record.joiningDate || 'the joining date'}.`;
      doc.fillColor('#111827').fontSize(11).text(noteText, 50, 360, { lineGap: 4 });
      
      doc.text('We look forward to welcoming you to the LEGPRO family!', 50, 410);

      // Signatures
      doc.moveTo(50, 470).lineTo(545, 470).strokeColor('#E5E7EB').stroke();
      
      doc.fontSize(10);
      doc.fillColor('#4B5563').text('Authorized Signatory', 50, 490);
      doc.fillColor('#111827').text('Priya Sharma', 50, 520, { bold: true });
      doc.fillColor('#4B5563').text('HR Manager, LEGPRO', 50, 535);

      doc.fillColor('#4B5563').text('Candidate Acceptance', 300, 490);
      doc.fillColor('#111827').text(record.candidateName, 300, 520, { bold: true });
      doc.fillColor('#4B5563').text('Date: ____________', 300, 535);

      doc.end();
    } catch (err) { next(err); }
  }

  async view(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const record = await (prisma as any).offerLetterRecord.findUnique({ where: { id } });
      if (!record) return errorResponse(res, 'Offer letter not found', 404);

      if (record.status === 'SENT' || record.status === 'GENERATED') {
        const updated = await (prisma as any).offerLetterRecord.update({
          where: { id },
          data: {
            status: 'VIEWED',
            viewedAt: new Date()
          }
        });

        // Audit log for Viewed
        try {
          await (prisma as any).documentAuditLog.create({
            data: {
              organizationId: record.organizationId,
              letterType: 'OFFER_LETTER',
              letterId: id,
              action: 'VIEWED',
              performedBy: record.candidateEmail,
              performedAt: new Date(),
            }
          });
        } catch {}

        return successResponse(res, updated, 'Offer letter marked as viewed');
      }

      return successResponse(res, record, 'Offer letter already viewed or processed');
    } catch (err) { next(err); }
  }

  async respond(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { response, remarks } = req.body;

      if (!response || !['ACCEPTED', 'REJECTED', 'THANK_YOU_RESPONSE'].includes(response)) {
        return errorResponse(res, 'Invalid response status', 400);
      }

      const record = await (prisma as any).offerLetterRecord.findUnique({
        where: { id }
      });

      if (!record) {
        return errorResponse(res, 'Offer letter not found', 404);
      }

      if (['ACCEPTED', 'REJECTED', 'THANK_YOU_RESPONSE'].includes(record.status)) {
        return errorResponse(res, 'Response already recorded', 400);
      }

      const updated = await (prisma as any).offerLetterRecord.update({
        where: { id },
        data: {
          status: response,
          responseDate: new Date(),
          remarks: remarks || null,
        }
      });

      try {
        await (prisma as any).documentAuditLog.create({
          data: {
            organizationId: record.organizationId,
            letterType: 'OFFER_LETTER',
            letterId: id,
            action: response,
            performedBy: record.candidateEmail,
            performedAt: new Date(),
            metadata: remarks ? { remarks } : undefined,
          }
        });
      } catch (e) {
        // Safe logging
      }

      return successResponse(res, updated, 'Response recorded successfully');
    } catch (err) { next(err); }
  }

  async addEmployee(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const record = await (prisma as any).offerLetterRecord.findUnique({
        where: { id }
      });

      if (!record) {
        return errorResponse(res, 'Offer letter not found', 404);
      }

      if (record.status !== 'ACCEPTED') {
        return errorResponse(res, 'Only candidates who have accepted the offer can be added as employee', 400);
      }

      // Clean up orphan User record if it has no employee linked
      const orphanUser = await prisma.user.findFirst({
        where: { email: record.candidateEmail, employeeId: null }
      });
      if (orphanUser) {
        await prisma.userRole.deleteMany({
          where: { userId: orphanUser.id }
        });
        await prisma.user.delete({
          where: { id: orphanUser.id }
        });
      }

      // Check if email already exists in User table
      const existingUser = await prisma.user.findFirst({
        where: { email: record.candidateEmail }
      });
      if (existingUser) {
        return errorResponse(res, 'Candidate has already been added as an employee', 400);
      }

      // Get Client Id
      let clientId: string | null = null;
      if (record.clientName) {
        const clientObj = await prisma.client.findFirst({
          where: { clientName: record.clientName }
        });
        if (clientObj) {
          clientId = clientObj.id;
        }
      }

      // Resolve designationId
      let designationId: string | null = null;
      const dbDesig = await prisma.designation.findFirst({
        where: { organizationId: record.organizationId, name: record.designation }
      });
      if (dbDesig) {
        designationId = dbDesig.id;
      } else {
        // Find or create a default department
        let dept = await prisma.department.findFirst({ where: { organizationId: record.organizationId } });
        if (!dept) {
          dept = await prisma.department.create({
            data: { organizationId: record.organizationId, name: record.department || 'Operations' }
          });
        }
        const newDesig = await prisma.designation.create({
          data: {
            organizationId: record.organizationId,
            departmentId: dept.id,
            name: record.designation
          }
        });
        designationId = newDesig.id;
      }

      // Split name safely
      const nameParts = record.candidateName.trim().split(/\s+/);
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ') || '';

      // Parse joiningDate (safely handling DD-MM-YYYY or standard formats)
      let joinDate = new Date();
      if (record.joiningDate) {
        const ddmmyyyyRegex = /^(\d{1,2})-(\d{1,2})-(\d{4})$/;
        const match = record.joiningDate.trim().match(ddmmyyyyRegex);
        if (match) {
          const day = parseInt(match[1], 10);
          const month = parseInt(match[2], 10) - 1; // 0-indexed
          const year = parseInt(match[3], 10);
          joinDate = new Date(Date.UTC(year, month, day, 12, 0, 0));
        } else {
          const parsed = Date.parse(record.joiningDate);
          if (!isNaN(parsed)) {
            const temp = new Date(parsed);
            joinDate = new Date(Date.UTC(temp.getFullYear(), temp.getMonth(), temp.getDate(), 12, 0, 0));
          }
        }
      }

      // Parse dob (safely handling DD-MM-YYYY or standard formats)
      let dob: Date | null = null;
      if (record.dob) {
        const ddmmyyyyRegex = /^(\d{1,2})-(\d{1,2})-(\d{4})$/;
        const match = record.dob.trim().match(ddmmyyyyRegex);
        if (match) {
          const day = parseInt(match[1], 10);
          const month = parseInt(match[2], 10) - 1; // 0-indexed
          const year = parseInt(match[3], 10);
          dob = new Date(Date.UTC(year, month, day, 12, 0, 0));
        } else {
          const parsed = Date.parse(record.dob);
          if (!isNaN(parsed)) {
            const temp = new Date(parsed);
            dob = new Date(Date.UTC(temp.getFullYear(), temp.getMonth(), temp.getDate(), 12, 0, 0));
          }
        }
      }

      const { EmployeeService } = require('../services/employee.service');
      const employeeService = new EmployeeService();

      const employeeData = {
        firstName,
        lastName,
        email: record.candidateEmail,
        phone: record.candidateMobile || '',
        designationId,
        clientId,
        joinDate,
        dob,
        employeeCode: record.employeeCode || '',
        gender: record.gender ? record.gender.toUpperCase() : 'MALE',
        currentAddress: record.address || '',
        permanentAddress: record.address || '',
        status: 'ACTIVE'
      };

      const employee = await employeeService.createEmployee(employeeData);

      // Mark the Offer Letter record as EMPLOYEE_CREATED
      const updated = await (prisma as any).offerLetterRecord.update({
        where: { id },
        data: {
          status: 'EMPLOYEE_CREATED',
          responseDate: new Date()
        }
      });

      // Write audit log for the status change
      try {
        await (prisma as any).documentAuditLog.create({
          data: {
            organizationId: record.organizationId,
            letterType: 'OFFER_LETTER',
            letterId: id,
            action: 'EMPLOYEE_CREATED',
            performedBy: (req as any).user?.email || 'System',
            performedAt: new Date(),
          }
        });
      } catch {}

      return successResponse(res, { employee, offerLetter: updated }, 'Employee created and mapped successfully');
    } catch (err) {
      next(err);
    }
  }
}
