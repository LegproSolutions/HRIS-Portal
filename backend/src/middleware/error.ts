import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger';
import { errorResponse } from '../utils/response';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error(`Unhandled Error: ${err.message} \nStack: ${err.stack}`);

  // Prisma unique constraint errors
  if (err.code === 'P2002') {
    return errorResponse(res, 'Duplicate resource violation', 409, err.meta);
  }

  // Prisma record not found
  if (err.code === 'P2025') {
    return errorResponse(res, 'Resource not found', 404);
  }

  // Zod Validation errors
  if (err.name === 'ZodError') {
    logger.error(`Validation Error Details: ${JSON.stringify(err.errors, null, 2)}`);
    return errorResponse(res, 'Validation error', 400, err.errors);
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'An unexpected error occurred';

  return errorResponse(res, message, statusCode, process.env.NODE_ENV === 'development' ? err.stack : null);
};
