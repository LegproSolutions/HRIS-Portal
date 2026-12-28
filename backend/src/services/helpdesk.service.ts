// ============================================================
// HELPDESK SERVICE — Enterprise HRMS Ticket Management
// ============================================================

import { prisma } from '../config/prisma';
import { QueryOptions } from '../utils/prismaHelper';
import { AssetStatus, Priority, TicketStatus } from '@prisma/client';

const HR_ROLES = ['SUPER_ADMIN', 'HR_ADMIN', 'PAYROLL_ADMIN', 'MANAGER', 'PLANT_MANAGER', 'SUPERVISOR', 'CLIENT_ADMIN'];
const EMPLOYEE_ROLE = 'EMPLOYEE';

const DEFAULT_SLA: Record<string, { responseHours: number; resolutionHours: number }> = {
  LOW:      { responseHours: 24, resolutionHours: 72 },
  MEDIUM:   { responseHours: 8,  resolutionHours: 48 },
  HIGH:     { responseHours: 4,  resolutionHours: 24 },
  CRITICAL: { responseHours: 1,  resolutionHours: 4  },
};

export const TICKET_CATEGORIES: Record<string, { label: string; subcategories: string[] }> = {
  PAYROLL:           { label: 'Payroll',              subcategories: ['Salary not received','Salary discrepancy','Deduction issue','Payslip issue','Bank payment issue','Other'] },
  LEAVE:             { label: 'Leave',                subcategories: ['Leave balance incorrect','Leave not approved','Leave cancellation','Leave policy query','Other'] },
  GENERAL:           { label: 'Attendance',           subcategories: ['Incorrect attendance marked','Late marking issue','Leave not updated in attendance','Shift schedule issue','Other'] },
  HR_QUERY:          { label: 'HR Policy',            subcategories: ['Policy clarification','Salary revision','Promotion query','Transfer request','Bank account update','Offer letter','Joining letter','Onboarding issue','Other'] },
  PROFILE_CORRECTION:{ label: 'Profile / Documents',  subcategories: ['Name correction','Date of birth correction','Address update','Document upload','Profile photo','Other'] },
  IT_SUPPORT:        { label: 'IT Support',           subcategories: ['System access issue','Password reset','Software installation','Hardware issue','Email issue','VPN access','Other'] },
  COMPLIANCE:        { label: 'Compliance / Legal',   subcategories: ['PF issue','ESIC issue','TDS query','Labour law query','Other'] },
  FACILITY:          { label: 'Facility / Admin',     subcategories: ['Stationery request','Canteen issue','Transport issue','Maintenance request','Other'] },
  ASSET:             { label: 'Asset / Equipment',    subcategories: ['Laptop issue','Mobile device','Monitor','Keyboard / Mouse','Accessories','Other'] },
};

async function getOrgForUser(userId: string): Promise<string> {
  if (userId === 'mock-user-id') {
    const org = await prisma.organization.findFirst({ orderBy: { createdAt: 'asc' } });
    return org?.id || '';
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  return user?.organizationId || '';
}

async function getEmployeeForUser(userId: string) {
  if (userId === 'mock-user-id') {
    return prisma.employee.findFirst({
      include: {
        department: { select: { name: true } },
        designation: { select: { name: true } },
        client: { select: { clientName: true, clientCode: true } },
        manager: { select: { displayName: true } },
      },
    });
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      employee: {
        include: {
          department: { select: { name: true } },
          designation: { select: { name: true } },
          client: { select: { clientName: true, clientCode: true } },
          manager: { select: { displayName: true } },
        },
      },
    },
  });
  return user?.employee || null;
}

async function getUserDisplayName(userId: string): Promise<string> {
  if (userId === 'mock-user-id') return 'System User';
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { employee: { select: { displayName: true } } },
  });
  return user?.employee?.displayName || user?.email?.split('@')[0] || 'Unknown User';
}

async function getSLAConfig(organizationId: string, priority: string) {
  try {
    const db = prisma as any;
    const config = await db.ticketSLAConfig.findUnique({
      where: { organizationId_priority: { organizationId, priority } },
    });
    if (config) return config;
  } catch {}
  return DEFAULT_SLA[priority] || DEFAULT_SLA.MEDIUM;
}

async function addAuditLog(ticketId: string, userId: string | undefined, userName: string, action: string, oldValue?: string, newValue?: string, note?: string) {
  try {
    const db = prisma as any;
    await db.ticketAuditLog.create({
      data: { ticketId, userId: userId || null, userName, action, oldValue: oldValue || null, newValue: newValue || null, note: note || null },
    });
  } catch (e) { console.error('Audit log error:', e); }
}

async function generateTicketNumber(organizationId: string): Promise<{ ticketNumber: string; ticketNumberYear: number }> {
  const year = new Date().getFullYear();
  const count = await prisma.ticket.count({ where: { organizationId, ticketNumberYear: year } });
  const seq = String(count + 1).padStart(6, '0');
  return { ticketNumber: `HRMS-${year}-${seq}`, ticketNumberYear: year };
}

const TICKET_INCLUDE = {
  employee: {
    select: {
      id: true, displayName: true, employeeCode: true, hrisEmployeeCode: true,
      email: true, phone: true, profilePicture: true,
      department: { select: { name: true } },
      designation: { select: { name: true } },
      client: { select: { clientName: true, clientCode: true } },
      manager: { select: { displayName: true } },
    },
  },
  assignedTo: {
    select: { id: true, email: true, employee: { select: { displayName: true } } },
  },
};

const COMMENT_INCLUDE = {
  author: {
    select: { id: true, email: true, employee: { select: { displayName: true, profilePicture: true } } },
  },
};

export class HelpdeskService {

  async createTicket(data: any, userId: string) {
    const organizationId = await getOrgForUser(userId);
    if (!organizationId) throw new Error('Organization not found');
    const employee = await getEmployeeForUser(userId);
    if (!employee) throw new Error('Employee record not found. Only employees can create tickets.');
    const { ticketNumber, ticketNumberYear } = await generateTicketNumber(organizationId);
    const sla = await getSLAConfig(organizationId, data.priority || 'MEDIUM');
    const now = new Date();
    const slaResponseAt = new Date(now.getTime() + (sla.responseHours || 8) * 3_600_000);
    const slaResolutionAt = new Date(now.getTime() + (sla.resolutionHours || 48) * 3_600_000);
    const ticket = await prisma.ticket.create({
      data: {
        organizationId, ticketNumber, ticketNumberYear,
        employeeId: employee.id,
        createdById: userId !== 'mock-user-id' ? userId : undefined,
        category: data.category || 'GENERAL',
        subCategory: data.subCategory || null,
        subject: data.subject,
        description: data.description,
        priority: data.priority || 'MEDIUM',
        status: TicketStatus.NEW,
        slaResponseAt, slaResolutionAt,
        tags: data.tags || [],
      },
      include: TICKET_INCLUDE,
    });
    await addAuditLog(ticket.id, userId, employee.displayName, 'TICKET_CREATED', undefined, undefined, `Ticket ${ticketNumber} created`);
    return ticket;
  }

  async getTickets(options: QueryOptions, userId: string, userRole: string, assignedClientIds?: string[]) {
    const organizationId = await getOrgForUser(userId);
    let additionalWhere: any = { organizationId, deletedAt: null };
    if (userRole === EMPLOYEE_ROLE) {
      const employee = await getEmployeeForUser(userId);
      if (!employee) return { tickets: [], total: 0 };
      additionalWhere.employeeId = employee.id;
    } else if (['SUPERVISOR', 'PLANT_MANAGER', 'CLIENT_ADMIN'].includes(userRole)) {
      if (assignedClientIds && assignedClientIds.length > 0) {
        additionalWhere.employee = { clientId: { in: assignedClientIds } };
      }
    }
    const mergedWhere = { ...options.where, ...additionalWhere };
    if (mergedWhere.status === 'OPEN_TICKETS') {
      mergedWhere.status = { notIn: ['CLOSED', 'RESOLVED', 'CANCELLED'] };
    }
    const [tickets, total] = await Promise.all([
      prisma.ticket.findMany({ where: mergedWhere, include: TICKET_INCLUDE, orderBy: options.orderBy || { createdAt: 'desc' }, skip: options.skip, take: options.take }),
      prisma.ticket.count({ where: mergedWhere }),
    ]);
    return { tickets, total };
  }

  async getStats(userId: string, userRole: string, assignedClientIds?: string[]) {
    const organizationId = await getOrgForUser(userId);
    let baseWhere: any = { organizationId, deletedAt: null };
    if (userRole === EMPLOYEE_ROLE) {
      const employee = await getEmployeeForUser(userId);
      if (!employee) return this._emptyStats();
      baseWhere.employeeId = employee.id;
    } else if (['SUPERVISOR', 'PLANT_MANAGER', 'CLIENT_ADMIN'].includes(userRole)) {
      if (assignedClientIds && assignedClientIds.length > 0) {
        baseWhere.employee = { clientId: { in: assignedClientIds } };
      }
    }
    const [total, byStatus, urgent, slaBreached] = await Promise.all([
      prisma.ticket.count({ where: baseWhere }),
      prisma.ticket.groupBy({ by: ['status'], where: baseWhere, _count: true }),
      prisma.ticket.count({ where: { ...baseWhere, priority: 'CRITICAL', status: { notIn: ['CLOSED','CANCELLED','RESOLVED'] } } }),
      prisma.ticket.count({ where: { ...baseWhere, slaBreached: true, status: { notIn: ['CLOSED','CANCELLED'] } } }),
    ]);
    const m: Record<string, number> = {};
    byStatus.forEach((s) => { m[s.status] = s._count; });
    return { total, new: m.NEW||0, open: m.OPEN||0, assigned: m.ASSIGNED||0, inProgress: m.IN_PROGRESS||0, waitingForEmployee: m.WAITING_FOR_EMPLOYEE||0, resolved: m.RESOLVED||0, closed: m.CLOSED||0, reopened: m.REOPENED||0, escalated: m.ESCALATED||0, cancelled: m.CANCELLED||0, urgent, slaBreached };
  }

  private _emptyStats() {
    return { total:0, new:0, open:0, assigned:0, inProgress:0, waitingForEmployee:0, resolved:0, closed:0, reopened:0, escalated:0, cancelled:0, urgent:0, slaBreached:0 };
  }

  async getTicketById(id: string, userId: string, userRole: string) {
    const isHR = HR_ROLES.includes(userRole);
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        ...TICKET_INCLUDE,
        comments: {
          where: isHR ? { deletedAt: null } : { isInternal: false, deletedAt: null },
          include: COMMENT_INCLUDE,
          orderBy: { createdAt: 'asc' },
        },
        attachments: { where: { deletedAt: null }, orderBy: { createdAt: 'asc' } },
      },
    });
    if (!ticket) return null;
    if (userRole === EMPLOYEE_ROLE) {
      const employee = await getEmployeeForUser(userId);
      if (!employee || ticket.employeeId !== employee.id) throw new Error('Access denied');
    }
    return ticket;
  }

  async addComment(ticketId: string, commentData: any, userId: string, userRole: string) {
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    if (userRole === EMPLOYEE_ROLE && commentData.isInternal) throw new Error('Employees cannot post internal notes');
    if (userRole === EMPLOYEE_ROLE) {
      const employee = await getEmployeeForUser(userId);
      if (!employee || ticket.employeeId !== employee.id) throw new Error('Access denied');
    }
    const db = prisma as any;
    const comment = await db.ticketComment.create({
      data: {
        ticketId, organizationId: ticket.organizationId,
        authorId: userId !== 'mock-user-id' ? userId : undefined,
        content: commentData.content,
        isInternal: commentData.isInternal || false,
      },
      include: COMMENT_INCLUDE,
    });
    if (userRole === EMPLOYEE_ROLE && ticket.status === 'WAITING_FOR_EMPLOYEE') {
      await prisma.ticket.update({ where: { id: ticketId }, data: { status: TicketStatus.IN_PROGRESS } });
    }
    await prisma.ticket.update({ where: { id: ticketId }, data: { updatedAt: new Date() } });
    const userName = await getUserDisplayName(userId);
    await addAuditLog(ticketId, userId, userName, commentData.isInternal ? 'INTERNAL_NOTE_ADDED' : 'COMMENT_ADDED');
    return comment;
  }

  async updateStatus(ticketId: string, newStatus: TicketStatus, userId: string, userRole: string, note?: string) {
    if (userRole === EMPLOYEE_ROLE) throw new Error('Only HR can change ticket status');
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    const updated = await prisma.ticket.update({ where: { id: ticketId }, data: { status: newStatus, updatedAt: new Date() }, include: TICKET_INCLUDE });
    const userName = await getUserDisplayName(userId);
    await addAuditLog(ticketId, userId, userName, 'STATUS_CHANGED', ticket.status, newStatus, note);
    return updated;
  }

  async assignTicket(ticketId: string, assignedToId: string | null, assignedTeam: string | null, userId: string, userRole: string) {
    if (userRole === EMPLOYEE_ROLE) throw new Error('Only HR can assign tickets');
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    const newStatus = ([TicketStatus.NEW, TicketStatus.OPEN] as TicketStatus[]).includes(ticket.status as TicketStatus) ? TicketStatus.ASSIGNED : ticket.status;
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { assignedToId: assignedToId || null, assignedTeam: assignedTeam || null, status: newStatus, updatedAt: new Date() },
      include: TICKET_INCLUDE,
    });
    const userName = await getUserDisplayName(userId);
    await addAuditLog(ticketId, userId, userName, 'TICKET_ASSIGNED', ticket.assignedTeam || 'None', assignedTeam || assignedToId || 'Unassigned');
    return updated;
  }

  async changePriority(ticketId: string, newPriority: Priority, userId: string, userRole: string) {
    if (userRole === EMPLOYEE_ROLE) throw new Error('Only HR can change priority');
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    const sla = await getSLAConfig(ticket.organizationId, newPriority);
    const now = new Date();
    const slaResponseAt = new Date(now.getTime() + (sla.responseHours || 8) * 3_600_000);
    const slaResolutionAt = new Date(now.getTime() + (sla.resolutionHours || 48) * 3_600_000);
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { priority: newPriority, slaResponseAt, slaResolutionAt, slaBreached: false, updatedAt: new Date() },
      include: TICKET_INCLUDE,
    });
    const userName = await getUserDisplayName(userId);
    await addAuditLog(ticketId, userId, userName, 'PRIORITY_CHANGED', ticket.priority, newPriority);
    return updated;
  }

  async resolveTicket(ticketId: string, resolvedSummary: string, userId: string, userRole: string) {
    if (userRole === EMPLOYEE_ROLE) throw new Error('Only HR can resolve tickets');
    if (!resolvedSummary?.trim()) throw new Error('Resolution summary is required');
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { status: TicketStatus.RESOLVED, resolvedSummary, resolvedAt: new Date(), updatedAt: new Date() },
      include: TICKET_INCLUDE,
    });
    const userName = await getUserDisplayName(userId);
    await addAuditLog(ticketId, userId, userName, 'TICKET_RESOLVED', ticket.status, 'RESOLVED', resolvedSummary);
    return updated;
  }

  async closeTicket(ticketId: string, userId: string, userRole: string) {
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    if (userRole === EMPLOYEE_ROLE) {
      const employee = await getEmployeeForUser(userId);
      if (!employee || ticket.employeeId !== employee.id) throw new Error('Access denied');
      if (ticket.status !== TicketStatus.RESOLVED) throw new Error('Ticket must be RESOLVED to close');
    }
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { status: TicketStatus.CLOSED, closedAt: new Date(), updatedAt: new Date() },
      include: TICKET_INCLUDE,
    });
    const userName = await getUserDisplayName(userId);
    await addAuditLog(ticketId, userId, userName, 'TICKET_CLOSED', 'RESOLVED', 'CLOSED');
    return updated;
  }

  async reopenTicket(ticketId: string, reason: string, userId: string, userRole: string) {
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    if (userRole === EMPLOYEE_ROLE) {
      const employee = await getEmployeeForUser(userId);
      if (!employee || ticket.employeeId !== employee.id) throw new Error('Access denied');
      if (!['RESOLVED','CLOSED'].includes(ticket.status)) throw new Error('Only resolved/closed tickets can be reopened');
    }
    const sla = await getSLAConfig(ticket.organizationId, ticket.priority);
    const now = new Date();
    const slaResolutionAt = new Date(now.getTime() + (sla.resolutionHours || 48) * 3_600_000);
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { status: TicketStatus.REOPENED, reopenCount: { increment: 1 }, slaResolutionAt, slaBreached: false, resolvedAt: null, closedAt: null, updatedAt: new Date() },
      include: TICKET_INCLUDE,
    });
    const userName = await getUserDisplayName(userId);
    await addAuditLog(ticketId, userId, userName, 'TICKET_REOPENED', ticket.status, 'REOPENED', reason || 'Issue not resolved');
    return updated;
  }

  async escalateTicket(ticketId: string, reason: string, escalateToId: string | undefined, userId: string, userRole: string) {
    if (userRole === EMPLOYEE_ROLE) throw new Error('Only HR can escalate tickets');
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { status: TicketStatus.ESCALATED, escalatedAt: new Date(), escalatedToId: escalateToId || null, updatedAt: new Date() },
      include: TICKET_INCLUDE,
    });
    const userName = await getUserDisplayName(userId);
    await addAuditLog(ticketId, userId, userName, 'TICKET_ESCALATED', ticket.status, 'ESCALATED', reason);
    return updated;
  }

  async submitFeedback(ticketId: string, rating: number, comment: string, userId: string) {
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    const employee = await getEmployeeForUser(userId);
    if (!employee || ticket.employeeId !== employee.id) throw new Error('Access denied');
    if (ticket.status !== TicketStatus.CLOSED) throw new Error('Feedback only for closed tickets');
    if (rating < 1 || rating > 5) throw new Error('Rating must be 1–5');
    await prisma.ticket.update({ where: { id: ticketId }, data: { feedbackRating: rating, feedbackComment: comment || null, feedbackAt: new Date() } });
    await addAuditLog(ticketId, userId, employee.displayName, 'FEEDBACK_SUBMITTED', undefined, String(rating));
    return { success: true };
  }

  async getAuditTrail(ticketId: string, userId: string, userRole: string) {
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    if (userRole === EMPLOYEE_ROLE) {
      const employee = await getEmployeeForUser(userId);
      if (!employee || ticket.employeeId !== employee.id) throw new Error('Access denied');
    }
    const db = prisma as any;
    return db.ticketAuditLog.findMany({ where: { ticketId }, orderBy: { createdAt: 'asc' } });
  }

  async addAttachment(ticketId: string, file: Express.Multer.File, userId: string, userRole: string) {
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error('Ticket not found');
    if (userRole === EMPLOYEE_ROLE) {
      const employee = await getEmployeeForUser(userId);
      if (!employee || ticket.employeeId !== employee.id) throw new Error('Access denied');
    }
    const db = prisma as any;
    const attachment = await db.ticketAttachment.create({
      data: { ticketId, organizationId: ticket.organizationId, fileName: file.originalname, fileUrl: `/uploads/${file.filename}`, fileSize: file.size, mimeType: file.mimetype, uploadedBy: userId !== 'mock-user-id' ? userId : null },
    });
    const userName = await getUserDisplayName(userId);
    await addAuditLog(ticketId, userId, userName, 'ATTACHMENT_ADDED', undefined, file.originalname);
    return attachment;
  }

  async getSLAConfigs(userId: string) {
    const organizationId = await getOrgForUser(userId);
    try {
      const db = prisma as any;
      const configs = await db.ticketSLAConfig.findMany({ where: { organizationId }, orderBy: { priority: 'asc' } });
      if (configs.length > 0) return configs;
    } catch {}
    return Object.entries(DEFAULT_SLA).map(([priority, sla]) => ({ priority, ...sla, isDefault: true }));
  }

  async upsertSLAConfig(configs: Array<{ priority: string; responseHours: number; resolutionHours: number }>, userId: string, userRole: string) {
    if (userRole !== 'SUPER_ADMIN') throw new Error('Only Super Admin can configure SLA');
    const organizationId = await getOrgForUser(userId);
    const db = prisma as any;
    return Promise.all(configs.map((cfg) =>
      db.ticketSLAConfig.upsert({
        where: { organizationId_priority: { organizationId, priority: cfg.priority as Priority } },
        create: { organizationId, priority: cfg.priority as Priority, responseHours: cfg.responseHours, resolutionHours: cfg.resolutionHours },
        update: { responseHours: cfg.responseHours, resolutionHours: cfg.resolutionHours },
      })
    ));
  }

  getCategories() { return TICKET_CATEGORIES; }

  async getReports(userId: string, userRole: string) {
    const organizationId = await getOrgForUser(userId);
    const baseWhere = { organizationId, deletedAt: null };
    const [byCategory, byPriority, byStatus, resolved, total, avgFeedback] = await Promise.all([
      prisma.ticket.groupBy({ by: ['category'], where: baseWhere, _count: true }),
      prisma.ticket.groupBy({ by: ['priority'], where: baseWhere, _count: true }),
      prisma.ticket.groupBy({ by: ['status'], where: baseWhere, _count: true }),
      prisma.ticket.findMany({ where: { ...baseWhere, resolvedAt: { not: null } }, select: { createdAt: true, resolvedAt: true } }),
      prisma.ticket.count({ where: baseWhere }),
      prisma.ticket.aggregate({ where: { ...baseWhere, feedbackRating: { not: null } }, _avg: { feedbackRating: true }, _count: { feedbackRating: true } }),
    ]);
    let avgResolutionHours = 0;
    if (resolved.length > 0) {
      const totalMs = resolved.reduce((acc, t) => t.resolvedAt ? acc + (new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime()) : acc, 0);
      avgResolutionHours = Math.round(totalMs / resolved.length / 3_600_000);
    }
    const slaBreachedCount = await prisma.ticket.count({ where: { ...baseWhere, slaBreached: true } });
    const slaCompliance = total > 0 ? Math.round(((total - slaBreachedCount) / total) * 100) : 100;
    return { total, byCategory: byCategory.map((c) => ({ category: c.category, count: c._count })), byPriority: byPriority.map((p) => ({ priority: p.priority, count: p._count })), byStatus: byStatus.map((s) => ({ status: s.status, count: s._count })), avgResolutionHours, slaBreachedCount, slaCompliance, avgFeedbackRating: avgFeedback._avg.feedbackRating || 0, totalFeedbacks: avgFeedback._count.feedbackRating };
  }

  // Asset management (kept for backward compat)
  async createAsset(data: any, userId: string) {
    const orgId = await getOrgForUser(userId);
    if (!orgId) throw new Error('Organization not found');

    const payload = { ...data, organizationId: orgId };
    if (payload.purchaseDate) payload.purchaseDate = new Date(payload.purchaseDate);
    else delete payload.purchaseDate;
    
    // Handle custom categories
    const validCategories = ['LAPTOP', 'DESKTOP', 'MOBILE', 'TABLET', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADSET', 'CHAIR', 'DESK', 'VEHICLE', 'OTHER'];
    if (payload.category && !validCategories.includes(payload.category)) {
      payload.specifications = { ...(payload.specifications || {}), customCategory: payload.category };
      payload.category = 'OTHER';
    }
    
    return prisma.asset.create({ data: payload });
  }
  async getAssets(options: QueryOptions) {
    const [assets, total] = await Promise.all([
      prisma.asset.findMany({
        ...options,
        include: {
          assignments: {
            where: { isActive: true, deletedAt: null },
            include: {
              employee: { select: { id: true, displayName: true, employeeCode: true } }
            }
          }
        }
      }),
      prisma.asset.count({ where: options.where })
    ]);
    
    // Map custom categories back to the category field for frontend
    const mappedAssets = assets.map(a => {
      if (a.category === 'OTHER' && a.specifications && (a.specifications as any).customCategory) {
        return { ...a, category: (a.specifications as any).customCategory };
      }
      return a;
    });
    
    return { assets: mappedAssets, total };
  }
  async assignAsset(assetId: string, employeeId: string) {
    return prisma.$transaction(async (tx) => {
      const a = await tx.asset.findUnique({ where: { id: assetId } });
      const assignment = await tx.assetAssignment.create({ data: { assetId, employeeId, organizationId: a?.organizationId || '', notes: '', isActive: true } });
      await tx.asset.update({ where: { id: assetId }, data: { status: AssetStatus.ASSIGNED } });
      return assignment;
    });
  }
  async returnAsset(assignmentId: string, notes?: string, receivedBy?: string) {
    return prisma.$transaction(async (tx) => {
      const assignment = await tx.assetAssignment.update({ where: { id: assignmentId }, data: { isActive: false } });
      await tx.asset.update({ where: { id: assignment.assetId }, data: { status: AssetStatus.AVAILABLE } });
      
      await tx.assetReturn.create({
        data: {
          organizationId: assignment.organizationId,
          assetId: assignment.assetId,
          employeeId: assignment.employeeId,
          assignmentId: assignment.id,
          notes: notes || 'Returned',
          receivedBy: receivedBy
        }
      });
      
      return assignment;
    });
  }
}
