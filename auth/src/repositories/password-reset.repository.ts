import { PasswordReset } from "@prisma/client";
import { prisma, TransactionClient } from "../config/database";

// ============================================
// PASSWORD RESET REPOSITORY
// ============================================
export class PasswordResetRepository {
  // ----------------------------------------
  // CREATE METHODS
  // ----------------------------------------
  async create(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<PasswordReset> {
    return prisma.passwordReset.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    });
  }

  async createInTransaction(
    tx: TransactionClient,
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<PasswordReset> {
    return tx.passwordReset.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    });
  }

  // ----------------------------------------
  // FIND METHODS
  // ----------------------------------------
  async findByTokenHash(tokenHash: string): Promise<PasswordReset | null> {
    return prisma.passwordReset.findUnique({
      where: { tokenHash },
    });
  }

  async findValidByTokenHash(tokenHash: string): Promise<PasswordReset | null> {
    return prisma.passwordReset.findFirst({
      where: {
        tokenHash,
        expiresAt: { gt: new Date() },
        usedAt: null,
      },
    });
  }

  async findByUserId(userId: string): Promise<PasswordReset[]> {
    return prisma.passwordReset.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findPendingByUserId(userId: string): Promise<PasswordReset[]> {
    return prisma.passwordReset.findMany({
      where: {
        userId,
        expiresAt: { gt: new Date() },
        usedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // ----------------------------------------
  // UPDATE METHODS
  // ----------------------------------------
  async markAsUsed(id: string): Promise<PasswordReset> {
    return prisma.passwordReset.update({
      where: { id },
      data: {
        usedAt: new Date(),
      },
    });
  }

  async markAsUsedInTransaction(
    tx: TransactionClient,
    id: string,
  ): Promise<PasswordReset> {
    return tx.passwordReset.update({
      where: { id },
      data: {
        usedAt: new Date(),
      },
    });
  }

  // ----------------------------------------
  // DELETE METHODS
  // ----------------------------------------
  async deleteByUserId(userId: string): Promise<number> {
    const result = await prisma.passwordReset.deleteMany({
      where: { userId },
    });
    return result.count;
  }

  async deleteExpired(): Promise<number> {
    const result = await prisma.passwordReset.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });
    return result.count;
  }

  async deleteUsed(olderThan: Date): Promise<number> {
    const result = await prisma.passwordReset.deleteMany({
      where: {
        usedAt: { lt: olderThan },
      },
    });
    return result.count;
  }

  // ----------------------------------------
  // INVALIDATE METHODS
  // ----------------------------------------
  async invalidateAllForUser(userId: string): Promise<number> {
    const result = await prisma.passwordReset.updateMany({
      where: {
        userId,
        usedAt: null,
      },
      data: {
        expiresAt: new Date(), // Set to current time to expire them
      },
    });
    return result.count;
  }
}

export default PasswordResetRepository;
