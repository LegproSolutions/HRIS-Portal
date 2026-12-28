// ============================================================
// HELPDESK CONTROLLER — Enterprise HRMS Ticket Management
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { HelpdeskService } from '../services/helpdesk.service';
import { successResponse, errorResponse } from '../utils/response';
import { parseQueryParams } from '../utils/prismaHelper';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const service = new HelpdeskService();

// ─── Multer for attachments ────────────────────────────────────
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});
export const uploadMiddleware = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ─── Helper ───────────────────────────────────────────────────
function getRole(req: Request): string {
  return (req.user as any)?.role || 'EMPLOYEE';
}

function getAssignedClientIds(req: Request): string[] | undefined {
  return (req.user as any)?.assignedClientIds || undefined;
}

export class HelpdeskController {

  // ─── GET /tickets ─────────────────────────────────────────────
  async getTickets(req: Request, res: Response, next: NextFunction) {
    try {
      const options = parseQueryParams(req, ['subject', 'ticketNumber', 'subCategory']);
      const result = await service.getTickets(options, req.user!.id, getRole(req), getAssignedClientIds(req));
      return successResponse(res, result);
    } catch (err) { next(err); }
  }

  // ─── GET /tickets/stats ───────────────────────────────────────
  async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.getStats(req.user!.id, getRole(req), getAssignedClientIds(req));
      return successResponse(res, result);
    } catch (err) { next(err); }
  }

  // ─── GET /tickets/categories ──────────────────────────────────
  async getCategories(_req: Request, res: Response, next: NextFunction) {
    try {
      return successResponse(res, service.getCategories());
    } catch (err) { next(err); }
  }

  // ─── POST /tickets ────────────────────────────────────────────
  async createTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.createTicket(req.body, req.user!.id);
      return successResponse(res, result, 'Ticket created successfully', 201);
    } catch (err) { next(err); }
  }

  // ─── GET /tickets/:id ─────────────────────────────────────────
  async getTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.getTicketById(req.params.id, req.user!.id, getRole(req));
      if (!result) return errorResponse(res, 'Ticket not found', 404);
      return successResponse(res, result);
    } catch (err: any) {
      if (err.message === 'Access denied') return errorResponse(res, 'Access denied', 403);
      next(err);
    }
  }

  // ─── POST /tickets/:id/comments ───────────────────────────────
  async addComment(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.addComment(req.params.id, req.body, req.user!.id, getRole(req));
      return successResponse(res, result, 'Comment added', 201);
    } catch (err: any) {
      if (err.message === 'Access denied') return errorResponse(res, 'Access denied', 403);
      next(err);
    }
  }

  // ─── PUT /tickets/:id/status ──────────────────────────────────
  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, note } = req.body;
      const result = await service.updateStatus(req.params.id, status, req.user!.id, getRole(req), note);
      return successResponse(res, result, 'Status updated');
    } catch (err: any) {
      if (err.message?.includes('Only HR')) return errorResponse(res, err.message, 403);
      next(err);
    }
  }

  // ─── PUT /tickets/:id/assign ──────────────────────────────────
  async assignTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const { assignedToId, assignedTeam } = req.body;
      const result = await service.assignTicket(req.params.id, assignedToId || null, assignedTeam || null, req.user!.id, getRole(req));
      return successResponse(res, result, 'Ticket assigned');
    } catch (err: any) {
      if (err.message?.includes('Only HR')) return errorResponse(res, err.message, 403);
      next(err);
    }
  }

  // ─── PUT /tickets/:id/priority ────────────────────────────────
  async changePriority(req: Request, res: Response, next: NextFunction) {
    try {
      const { priority } = req.body;
      const result = await service.changePriority(req.params.id, priority, req.user!.id, getRole(req));
      return successResponse(res, result, 'Priority updated');
    } catch (err: any) {
      if (err.message?.includes('Only HR')) return errorResponse(res, err.message, 403);
      next(err);
    }
  }

  // ─── POST /tickets/:id/resolve ────────────────────────────────
  async resolveTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const { resolvedSummary } = req.body;
      const result = await service.resolveTicket(req.params.id, resolvedSummary, req.user!.id, getRole(req));
      return successResponse(res, result, 'Ticket resolved');
    } catch (err: any) {
      if (err.message?.includes('Only HR') || err.message?.includes('required')) return errorResponse(res, err.message, 400);
      next(err);
    }
  }

  // ─── POST /tickets/:id/close ──────────────────────────────────
  async closeTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.closeTicket(req.params.id, req.user!.id, getRole(req));
      return successResponse(res, result, 'Ticket closed');
    } catch (err: any) {
      if (err.message === 'Access denied') return errorResponse(res, 'Access denied', 403);
      next(err);
    }
  }

  // ─── POST /tickets/:id/reopen ─────────────────────────────────
  async reopenTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const { reason } = req.body;
      const result = await service.reopenTicket(req.params.id, reason, req.user!.id, getRole(req));
      return successResponse(res, result, 'Ticket reopened');
    } catch (err: any) {
      if (err.message === 'Access denied') return errorResponse(res, 'Access denied', 403);
      next(err);
    }
  }

  // ─── POST /tickets/:id/escalate ───────────────────────────────
  async escalateTicket(req: Request, res: Response, next: NextFunction) {
    try {
      const { reason, escalateToId } = req.body;
      const result = await service.escalateTicket(req.params.id, reason, escalateToId, req.user!.id, getRole(req));
      return successResponse(res, result, 'Ticket escalated');
    } catch (err: any) {
      if (err.message?.includes('Only HR')) return errorResponse(res, err.message, 403);
      next(err);
    }
  }

  // ─── POST /tickets/:id/feedback ───────────────────────────────
  async submitFeedback(req: Request, res: Response, next: NextFunction) {
    try {
      const { rating, comment } = req.body;
      const result = await service.submitFeedback(req.params.id, Number(rating), comment, req.user!.id);
      return successResponse(res, result, 'Feedback submitted');
    } catch (err: any) {
      if (err.message === 'Access denied') return errorResponse(res, 'Access denied', 403);
      next(err);
    }
  }

  // ─── GET /tickets/:id/audit ───────────────────────────────────
  async getAuditTrail(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.getAuditTrail(req.params.id, req.user!.id, getRole(req));
      return successResponse(res, result);
    } catch (err: any) {
      if (err.message === 'Access denied') return errorResponse(res, 'Access denied', 403);
      next(err);
    }
  }

  // ─── POST /tickets/:id/attachments ────────────────────────────
  async addAttachment(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) return errorResponse(res, 'No file uploaded', 400);
      const result = await service.addAttachment(req.params.id, req.file, req.user!.id, getRole(req));
      return successResponse(res, result, 'Attachment uploaded', 201);
    } catch (err: any) {
      if (err.message === 'Access denied') return errorResponse(res, 'Access denied', 403);
      next(err);
    }
  }

  // ─── GET /sla-config ──────────────────────────────────────────
  async getSLAConfigs(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.getSLAConfigs(req.user!.id);
      return successResponse(res, result);
    } catch (err) { next(err); }
  }

  // ─── PUT /sla-config ──────────────────────────────────────────
  async upsertSLAConfig(req: Request, res: Response, next: NextFunction) {
    try {
      const { configs } = req.body;
      const result = await service.upsertSLAConfig(configs, req.user!.id, getRole(req));
      return successResponse(res, result, 'SLA config updated');
    } catch (err: any) {
      if (err.message?.includes('Only Super Admin')) return errorResponse(res, err.message, 403);
      next(err);
    }
  }

  // ─── GET /reports ─────────────────────────────────────────────
  async getReports(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.getReports(req.user!.id, getRole(req));
      return successResponse(res, result);
    } catch (err) { next(err); }
  }

  // ─── Asset management (legacy) ────────────────────────────────
  async createAsset(req: Request, res: Response, next: NextFunction) {
    try {
      return successResponse(res, await service.createAsset(req.body, req.user!.id), 'Asset created', 201);
    } catch (err: any) {
      if (err.message === 'Organization not found') return errorResponse(res, err.message, 403);
      next(err);
    }
  }
  async getAssets(req: Request, res: Response, next: NextFunction) {
    try { return successResponse(res, await service.getAssets(parseQueryParams(req, ['name', 'assetTag', 'serialNumber', 'brand', 'model']))); } catch (err) { next(err); }
  }
  async assignAsset(req: Request, res: Response, next: NextFunction) {
    try { return successResponse(res, await service.assignAsset(req.params.id, req.body.employeeId), 'Asset assigned'); } catch (err) { next(err); }
  }
  async returnAsset(req: Request, res: Response, next: NextFunction) {
    try {
      const { notes } = req.body;
      return successResponse(res, await service.returnAsset(req.params.id, notes, req.user!.id), 'Asset returned');
    } catch (err) { next(err); }
  }
}
