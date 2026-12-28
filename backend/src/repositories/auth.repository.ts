import { prisma } from '../config/prisma';
import { User } from '@prisma/client';

export class AuthRepository {
  async findByEmail(email: string): Promise<any | null> {
    return prisma.user.findFirst({
      where: { email, deletedAt: null },
      include: {
        employee: true,
        client: true,
        userRoles: {
          include: {
            role: true
          }
        }
      },
    });
  }

  async findById(id: string): Promise<any | null> {
    return prisma.user.findUnique({
      where: { id },
      include: {
        employee: true,
        client: true,
        userRoles: {
          include: {
            role: true
          }
        }
      },
    });
  }

  async updateRefreshToken(id: string, token: string | null): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: { refreshToken: token },
    });
  }
}

