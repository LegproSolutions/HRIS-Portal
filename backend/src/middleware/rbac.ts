import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { errorResponse } from '../utils/response';

export const authorizeRoles = (...allowedRoles: (UserRole | string)[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      console.error('RBAC failed: User not authenticated on request');
      return errorResponse(res, 'User not authenticated', 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      console.error(`RBAC failed: User role '${req.user.role}' is not in allowed roles:`, allowedRoles);
      return errorResponse(res, 'Forbidden: You do not have permission to access this resource', 403);
    }

    next();
  };
};
