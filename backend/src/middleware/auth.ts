import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/auth';
import { errorResponse } from '../utils/response';

export const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  let authHeader = req.headers.authorization;

  if (!authHeader && req.query.token) {
    authHeader = `Bearer ${req.query.token}`;
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.error('Auth failed: missing or invalid Authorization header');
    return errorResponse(res, 'Authorization token missing or invalid', 401);
  }

  const token = authHeader.split(' ')[1];

  // Support local prototype role switcher mock tokens
  if (token.startsWith('mock-token-')) {
    const mockRole = token.replace('mock-token-', '');
    let role = 'EMPLOYEE';
    if (mockRole === 'superadmin') role = 'SUPER_ADMIN';
    else if (mockRole === 'hr') role = 'HR_ADMIN';
    else if (mockRole === 'manager') role = 'MANAGER';
    else if (mockRole === 'payroll') role = 'PAYROLL_ADMIN';

    req.user = {
      id: 'mock-user-id',
      email: `${mockRole}@legpro.com`,
      role: role,
      organizationId: 'b5a8f986-32f3-4a2d-91a5-760eb743d8ca'
    };
    return next();
  }

  const decoded = verifyAccessToken(token);

  if (!decoded) {
    console.error('Auth failed: token expired or invalid signature');
    return errorResponse(res, 'Token expired or invalid', 401);
  }

  req.user = decoded;
  next();
};
