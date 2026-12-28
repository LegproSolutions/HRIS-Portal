import { AuthRepository } from '../repositories/auth.repository';
import { randomBytes, createHash } from 'crypto';
import { prisma } from '../config/prisma';
import { comparePassword, generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/auth';
import { logger } from '../config/logger';
import { sendPasswordResetEmail } from '../utils/email';

const authRepository = new AuthRepository();

export class AuthService {
  async login(email: string, password: string) {
    const user = await authRepository.findByEmail(email);
    if (!user || user.status !== 'ACTIVE') {
      throw new Error('Invalid credentials or inactive account');
    }

    if (user.isTempPassword && user.tempPasswordExpiry && new Date() > user.tempPasswordExpiry) {
      throw new Error('Temporary password has expired');
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      throw new Error('Invalid credentials');
    }

    if (user.isTempPassword) {
      const { prisma } = await import('../config/prisma');
      await prisma.user.update({
        where: { id: user.id },
        data: {
          isTempPassword: false,
          mustChangePassword: true,
        },
      });
      user.isTempPassword = false;
      user.mustChangePassword = true;
    }

    const hasSuperAdminRole = user.userRoles?.some(
      (userRole: any) => ['SUPER_ADMIN', 'SUPERADMIN'].includes(userRole.role?.name?.toUpperCase())
    );
    const primaryRole = user.isSuperAdmin || hasSuperAdminRole
      ? 'SUPER_ADMIN'
      : user.userRoles?.[0]?.role?.name?.toUpperCase() || 'EMPLOYEE';
    const payload = { id: user.id, email: user.email, role: primaryRole };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken({ id: user.id });

    await authRepository.updateRefreshToken(user.id, refreshToken);

    const isGlobalSuperAdmin = Boolean(user.isSuperAdmin || hasSuperAdminRole);
    let isOnboardingCompleted = false;
    if (!isGlobalSuperAdmin) {
      const { prisma: prismaConfig } = await import('../config/prisma');
      const onboardingApp = await prismaConfig.onboardingApplication.findFirst({
        where: { email: user.email },
        orderBy: { createdAt: 'desc' },
      });
      const activeEmployee = await prismaConfig.employee.findFirst({
        where: { email: user.email },
      });
      isOnboardingCompleted = !!activeEmployee || (onboardingApp ? onboardingApp.status === 'APPROVED' : false);
    }

    const mappedUser = this.mapUserForFrontend(user, primaryRole, isOnboardingCompleted);

    return {
      user: mappedUser,
      accessToken,
      refreshToken,
    };
  }

  async refreshToken(token: string) {
    const decoded = verifyRefreshToken(token);
    if (!decoded) {
      throw new Error('Invalid or expired refresh token');
    }

    const user = await authRepository.findById(decoded.id);
    if (!user || user.refreshToken !== token) {
      throw new Error('Refresh token mismatch or user not found');
    }

    const hasSuperAdminRole = user.userRoles?.some(
      (userRole: any) => ['SUPER_ADMIN', 'SUPERADMIN'].includes(userRole.role?.name?.toUpperCase())
    );
    const primaryRole = user.isSuperAdmin || hasSuperAdminRole
      ? 'SUPER_ADMIN'
      : user.userRoles?.[0]?.role?.name?.toUpperCase() || 'EMPLOYEE';
    const payload = { id: user.id, email: user.email, role: primaryRole };
    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken({ id: user.id });

    await authRepository.updateRefreshToken(user.id, newRefreshToken);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  private mapUserForFrontend(user: any, primaryRole: string, isOnboardingCompleted?: boolean) {
    const emailLower = user.email.toLowerCase();
    const isGlobalSuperAdmin = Boolean(
      user.isSuperAdmin ||
      user.userRoles?.some((userRole: any) =>
        ['SUPER_ADMIN', 'SUPERADMIN'].includes(userRole.role?.name?.toUpperCase())
      ) ||
      ['SUPER_ADMIN', 'SUPERADMIN'].includes(primaryRole.toUpperCase())
    );

    if (isGlobalSuperAdmin) {
      return {
        id: user.id,
        name: user.name || user.email.split('@')[0],
        email: user.email,
        phone: user.phone || undefined,
        dateOfBirth: user.dateOfBirth?.toISOString() || undefined,
        role: 'superadmin',
        title: 'Platform Owner',
        loginMode: 'legpro',
        mustChangePassword: user.mustChangePassword || false,
        isOnboardingCompleted: false,
      };
    }
    
    // Hardcoded demo user details override for seamless backward compatibility
    if (emailLower === 'admin@legpro.com') {
      return {
        id: user.id,
        name: 'Arvind Mehta',
        email: user.email,
        role: 'superadmin',
        title: 'Super Administrator',
        loginMode: 'legpro',
      };
    }
    if (emailLower === 'hr@legpro.com') {
      return {
        id: user.id,
        name: 'Sunita Joshi',
        email: user.email,
        role: 'hr',
        title: 'HR Manager',
        loginMode: 'legpro',
      };
    }
    if (emailLower === 'manager@legpro.com') {
      return {
        id: user.id,
        name: 'Team Manager',
        email: user.email,
        role: 'manager',
        title: 'Manager',
        loginMode: 'legpro',
      };
    }
    if (emailLower === 'employee@legpro.com') {
      return {
        id: user.id,
        name: 'Employee User',
        email: user.email,
        role: 'employee',
        title: 'Staff Member',
        loginMode: 'legpro',
      };
    }

    let role = 'employee';
    const rName = primaryRole.toLowerCase();
    if (rName === 'super_admin' || rName === 'superadmin') role = 'superadmin';
    else if (rName === 'hr_admin' || rName === 'hr' || rName === 'hr manager') role = 'hr';
    else if (rName === 'payroll_admin' || rName === 'payroll') role = 'payroll';
    else if (rName === 'manager') role = 'manager';
    else if (rName === 'client_admin') role = 'client_admin';
    else if (rName === 'it_admin') role = 'it_admin';

    let loginMode: 'legpro' | 'client' = 'legpro';
    if (!isGlobalSuperAdmin && user.clientId) {
      role = 'client_admin';
      loginMode = 'client';
    }

    const name = user.employee 
      ? `${user.employee.firstName} ${user.employee.lastName || ''}`.trim() 
      : (user.name || user.email.split('@')[0]);

    const title = isGlobalSuperAdmin
      ? 'Platform Owner'
      : user.employee?.designation || (user.clientId ? 'Plant Manager' : 'Staff Member');

    return {
      id: user.id,
      name,
      email: user.email,
      role,
      title,
      loginMode,
      assignedClientId: isGlobalSuperAdmin ? undefined : user.clientId || undefined,
      mustChangePassword: user.mustChangePassword || false,
      isOnboardingCompleted: isOnboardingCompleted || false,
      clientContext: !isGlobalSuperAdmin && user.client ? {
        clientId: user.client.id,
        clientName: user.client.clientName,
        clientCode: user.client.clientCode,
      } : undefined,
    };
  }

  async logout(userId: string) {
    await authRepository.updateRefreshToken(userId, null);
    return true;
  }

  async forgotPassword(email: string) {
    const normalizedEmail = email.trim();
    const user = await prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' }, deletedAt: null },
      include: { employee: true },
    });
    if (!user) {
      return true;
    }

    const resetToken = randomBytes(32).toString('hex');
    const resetTokenHash = createHash('sha256').update(resetToken).digest('hex');
    const resetExpiry = new Date(Date.now() + 60 * 60 * 1000);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: resetTokenHash,
        passwordResetExpiry: resetExpiry,
      },
    });

    try {
      await sendPasswordResetEmail(user.email, user.employee?.displayName || '', resetToken);
    } catch {
      await prisma.user.updateMany({
        where: { id: user.id, passwordResetToken: resetTokenHash },
        data: { passwordResetToken: null, passwordResetExpiry: null },
      });
      logger.error('Password reset email delivery failed.');
      const error = new Error('Unable to send a password reset email right now. Please try again later.');
      (error as Error & { statusCode?: number }).statusCode = 503;
      throw error;
    }

    logger.info('Password reset email sent.');
    return true;
  }

  async resetPassword(token: string, newPasswordHash: string) {
    const resetTokenHash = createHash('sha256').update(token).digest('hex');
    const result = await prisma.user.updateMany({
      where: {
        passwordResetToken: resetTokenHash,
        passwordResetExpiry: { gt: new Date() },
        deletedAt: null,
      },
      data: {
        passwordHash: newPasswordHash,
        passwordResetToken: null,
        passwordResetExpiry: null,
        refreshToken: null,
        isTempPassword: false,
        tempPasswordExpiry: null,
        mustChangePassword: false,
      },
    });
    if (result.count !== 1) {
      const error = new Error('This password reset link is invalid, expired, or has already been used.');
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }
    return true;
  }

  async changePassword(userId: string, newPasswordHash: string) {
    const { prisma } = await import('../config/prisma');
    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: newPasswordHash,
        mustChangePassword: false,
        isTempPassword: false,
        tempPasswordExpiry: null,
      },
    });
    return true;
  }
}
