import { AuditLog, Prisma } from "@prisma/client";
import { prisma, TransactionClient } from "../config/database";
import { AuditLogData } from "../types";
import { AuditActionType } from "../contants/index";

// ============================================
// AUDIT REPOSITORY
// ============================================
export class AuditRepository {
  // ----------------------------------------
  // CREATE METHODS
  // ----------------------------------------
  async create(data: AuditLogData): Promise<AuditLog> {
    return prisma.auditLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        details: data.details as Prisma.InputJsonValue,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        success: data.success ?? true,
      },
    });
  }

  async createInTransaction(
    tx: TransactionClient,
    data: AuditLogData,
  ): Promise<AuditLog> {
    return tx.auditLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        details: data.details as Prisma.InputJsonValue,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        success: data.success ?? true,
      },
    });
  }

  // ----------------------------------------
  // FIND METHODS
  // ----------------------------------------
  async findById(id: string): Promise<AuditLog | null> {
    return prisma.auditLog.findUnique({
      where: { id },
    });
  }

  async findByUserId(
    userId: string,
    options?: { page?: number; limit?: number },
  ): Promise<AuditLog[]> {
    const page = options?.page || 1;
    const limit = options?.limit || 50;
    const skip = (page - 1) * limit;

    return prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    });
  }

  async findByAction(
    action: AuditActionType,
    options?: {
      page?: number;
      limit?: number;
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<AuditLog[]> {
    const page = options?.page || 1;
    const limit = options?.limit || 50;
    const skip = (page - 1) * limit;

    return prisma.auditLog.findMany({
      where: {
        action,
        createdAt: {
          gte: options?.startDate,
          lte: options?.endDate,
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    });
  }

  async findSecurityEvents(options?: {
    page?: number;
    limit?: number;
    startDate?: Date;
    endDate?: Date;
  }): Promise<AuditLog[]> {
    const page = options?.page || 1;
    const limit = options?.limit || 50;
    const skip = (page - 1) * limit;

    const securityActions = [
      "LOGIN_FAILURE",
      "TOKEN_REUSE_DETECTED",
      "ACCOUNT_LOCKED",
      "PASSWORD_RESET_REQUEST",
    ];

    return prisma.auditLog.findMany({
      where: {
        action: { in: securityActions },
        createdAt: {
          gte: options?.startDate,
          lte: options?.endDate,
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    });
  }

  async findFailedLoginAttempts(
    ipAddress: string,
    since: Date,
  ): Promise<number> {
    return prisma.auditLog.count({
      where: {
        action: "LOGIN_FAILURE",
        ipAddress,
        createdAt: { gte: since },
      },
    });
  }

  async findRecentActivityByUser(
    userId: string,
    limit: number = 10,
  ): Promise<AuditLog[]> {
    return prisma.auditLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  // ----------------------------------------
  // COUNT METHODS
  // ----------------------------------------
  async countByUserId(userId: string): Promise<number> {
    return prisma.auditLog.count({
      where: { userId },
    });
  }

  async countByAction(action: AuditActionType): Promise<number> {
    return prisma.auditLog.count({
      where: { action },
    });
  }

  async countFailedAttemptsByIp(
    ipAddress: string,
    since: Date,
  ): Promise<number> {
    return prisma.auditLog.count({
      where: {
        action: "LOGIN_FAILURE",
        ipAddress,
        createdAt: { gte: since },
        success: false,
      },
    });
  }

  // ----------------------------------------
  // DELETE METHODS (for data retention)
  // ----------------------------------------
  async deleteOlderThan(date: Date): Promise<number> {
    const result = await prisma.auditLog.deleteMany({
      where: {
        createdAt: { lt: date },
      },
    });
    return result.count;
  }
}

export default AuditRepository;
