import { User } from "@prisma/client";
import { prisma } from "../config/database";
import {
  IUserRepository,
  CreateUserData,
  UpdateUserData,
} from "../interfaces/user.interface";
import { UserWithRoles, PaginationOptions } from "../types";

// ============================================
// USER REPOSITORY
// ============================================
export class UserRepository implements IUserRepository {
  // ----------------------------------------
  // FIND METHODS
  // ----------------------------------------
  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  async findByIdWithRoles(id: string): Promise<UserWithRoles | null> {
    return prisma.user.findUnique({
      where: { id },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
  }

  async findByEmailWithRoles(email: string): Promise<UserWithRoles | null> {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async findMany(options?: PaginationOptions): Promise<User[]> {
    const page = options?.page || 1;
    const limit = options?.limit || 10;
    const skip = (page - 1) * limit;

    return prisma.user.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    });
  }

  async count(): Promise<number> {
    return prisma.user.count();
  }

  // ----------------------------------------
  // CREATE METHODS
  // ----------------------------------------
  async create(data: CreateUserData): Promise<User> {
    return prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        passwordHash: data.passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        isEmailVerified: data.isEmailVerified || false,
      },
    });
  }

  async createWithRole(data: CreateUserData, roleName: string): Promise<User> {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email.toLowerCase(),
          passwordHash: data.passwordHash,
          firstName: data.firstName,
          lastName: data.lastName,
          isEmailVerified: data.isEmailVerified || false,
        },
      });

      const role = await tx.role.findUnique({
        where: { name: roleName },
      });

      if (role) {
        await tx.userRole.create({
          data: {
            userId: user.id,
            roleId: role.id,
          },
        });
      }

      return user;
    });
  }

  // ----------------------------------------
  // UPDATE METHODS
  // ----------------------------------------
  async update(id: string, data: UpdateUserData): Promise<User> {
    return prisma.user.update({
      where: { id },
      data,
    });
  }

  async updatePassword(id: string, passwordHash: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        passwordHash,
        passwordChangedAt: new Date(),
      },
    });
  }

  async updateLastLogin(id: string, ipAddress: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        lastLoginAt: new Date(),
        lastLoginIp: ipAddress,
        failedLoginAttempts: 0,
      },
    });
  }

  async incrementFailedLoginAttempts(id: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        failedLoginAttempts: { increment: 1 },
      },
    });
  }

  async resetFailedLoginAttempts(id: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        failedLoginAttempts: 0,
      },
    });
  }

  async lockAccount(id: string, reason: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        isLocked: true,
        lockReason: reason,
        lockedAt: new Date(),
      },
    });
  }

  async unlockAccount(id: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        isLocked: false,
        lockReason: null,
        lockedAt: null,
        failedLoginAttempts: 0,
      },
    });
  }

  async verifyEmail(id: string): Promise<User> {
    return prisma.user.update({
      where: { id },
      data: {
        isEmailVerified: true,
      },
    });
  }

  // ----------------------------------------
  // DELETE METHODS
  // ----------------------------------------
  async delete(id: string): Promise<void> {
    await prisma.user.delete({
      where: { id },
    });
  }

  // ----------------------------------------
  // ROLE MANAGEMENT
  // ----------------------------------------
  async assignRole(
    userId: string,
    roleId: string,
    assignedBy?: string,
  ): Promise<void> {
    await prisma.userRole.create({
      data: {
        userId,
        roleId,
        assignedBy,
      },
    });
  }

  async removeRole(userId: string, roleId: string): Promise<void> {
    await prisma.userRole.deleteMany({
      where: {
        userId,
        roleId,
      },
    });
  }

  async getUserRoles(userId: string): Promise<string[]> {
    const userRoles = await prisma.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
    return userRoles.map((ur) => ur.role.name);
  }
}

export default UserRepository;
