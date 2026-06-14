import { RefreshToken, Session } from "@prisma/client";
import { prisma, TransactionClient } from "../config/database";
import {
  ITokenRepository,
  ISessionRepository,
  CreateRefreshTokenData,
  CreateSessionData,
} from "../interfaces/token.interface";

// ============================================
// TOKEN REPOSITORY
// ============================================
export class TokenRepository implements ITokenRepository {
  // ----------------------------------------
  // CREATE METHODS
  // ----------------------------------------
  async createRefreshToken(
    data: CreateRefreshTokenData,
  ): Promise<RefreshToken> {
    return prisma.refreshToken.create({
      data: {
        tokenHash: data.tokenHash,
        userId: data.userId,
        familyId: data.familyId,
        expiresAt: data.expiresAt,
        deviceInfo: data.deviceInfo,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  }

  async createRefreshTokenInTransaction(
    tx: TransactionClient,
    data: CreateRefreshTokenData,
  ): Promise<RefreshToken> {
    return tx.refreshToken.create({
      data: {
        tokenHash: data.tokenHash,
        userId: data.userId,
        familyId: data.familyId,
        expiresAt: data.expiresAt,
        deviceInfo: data.deviceInfo,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  }

  // ----------------------------------------
  // FIND METHODS
  // ----------------------------------------
  async findRefreshTokenByHash(
    tokenHash: string,
  ): Promise<RefreshToken | null> {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
  }

  async findRefreshTokensByFamily(familyId: string): Promise<RefreshToken[]> {
    return prisma.refreshToken.findMany({
      where: { familyId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findRefreshTokensByUser(userId: string): Promise<RefreshToken[]> {
    return prisma.refreshToken.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findActiveRefreshTokensByUser(userId: string): Promise<RefreshToken[]> {
    return prisma.refreshToken.findMany({
      where: {
        userId,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  // ----------------------------------------
  // REVOKE METHODS
  // ----------------------------------------
  async revokeToken(id: string, reason: string): Promise<RefreshToken> {
    return prisma.refreshToken.update({
      where: { id },
      data: {
        isRevoked: true,
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
  }

  async revokeTokenByHash(
    tokenHash: string,
    reason: string,
  ): Promise<RefreshToken | null> {
    try {
      return await prisma.refreshToken.update({
        where: { tokenHash },
        data: {
          isRevoked: true,
          revokedAt: new Date(),
          revokedReason: reason,
        },
      });
    } catch {
      return null;
    }
  }

  async revokeTokenFamily(familyId: string, reason: string): Promise<number> {
    const result = await prisma.refreshToken.updateMany({
      where: {
        familyId,
        isRevoked: false,
      },
      data: {
        isRevoked: true,
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    return result.count;
  }

  async revokeTokenFamilyInTransaction(
    tx: TransactionClient,
    familyId: string,
    reason: string,
  ): Promise<number> {
    const result = await tx.refreshToken.updateMany({
      where: {
        familyId,
        isRevoked: false,
      },
      data: {
        isRevoked: true,
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    return result.count;
  }

  async revokeAllUserTokens(userId: string, reason: string): Promise<number> {
    const result = await prisma.refreshToken.updateMany({
      where: {
        userId,
        isRevoked: false,
      },
      data: {
        isRevoked: true,
        revokedAt: new Date(),
        revokedReason: reason,
      },
    });
    return result.count;
  }

  // ----------------------------------------
  // CLEANUP METHODS
  // ----------------------------------------
  async deleteExpiredTokens(): Promise<number> {
    const result = await prisma.refreshToken.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });
    return result.count;
  }

  async deleteRevokedTokens(olderThan: Date): Promise<number> {
    const result = await prisma.refreshToken.deleteMany({
      where: {
        isRevoked: true,
        revokedAt: { lt: olderThan },
      },
    });
    return result.count;
  }
}

// ============================================
// SESSION REPOSITORY
// ============================================
export class SessionRepository implements ISessionRepository {
  // ----------------------------------------
  // CREATE METHODS
  // ----------------------------------------
  async createSession(data: CreateSessionData): Promise<Session> {
    return prisma.session.create({
      data: {
        userId: data.userId,
        tokenFamily: data.tokenFamily,
        deviceInfo: data.deviceInfo,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        expiresAt: data.expiresAt,
      },
    });
  }

  async createSessionInTransaction(
    tx: TransactionClient,
    data: CreateSessionData,
  ): Promise<Session> {
    return tx.session.create({
      data: {
        userId: data.userId,
        tokenFamily: data.tokenFamily,
        deviceInfo: data.deviceInfo,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        expiresAt: data.expiresAt,
      },
    });
  }

  // ----------------------------------------
  // FIND METHODS
  // ----------------------------------------
  async findSessionByFamily(tokenFamily: string): Promise<Session | null> {
    return prisma.session.findUnique({
      where: { tokenFamily },
    });
  }

  async findSessionsByUser(userId: string): Promise<Session[]> {
    return prisma.session.findMany({
      where: { userId },
      orderBy: { lastActivityAt: "desc" },
    });
  }

  async findActiveSessionsByUser(userId: string): Promise<Session[]> {
    return prisma.session.findMany({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastActivityAt: "desc" },
    });
  }

  // ----------------------------------------
  // UPDATE METHODS
  // ----------------------------------------
  async updateSessionActivity(id: string): Promise<Session> {
    return prisma.session.update({
      where: { id },
      data: {
        lastActivityAt: new Date(),
      },
    });
  }

  async deactivateSession(id: string): Promise<Session> {
    return prisma.session.update({
      where: { id },
      data: {
        isActive: false,
      },
    });
  }

  async deactivateSessionByFamily(
    tokenFamily: string,
  ): Promise<Session | null> {
    try {
      return await prisma.session.update({
        where: { tokenFamily },
        data: {
          isActive: false,
        },
      });
    } catch {
      return null;
    }
  }

  async deactivateAllUserSessions(userId: string): Promise<number> {
    const result = await prisma.session.updateMany({
      where: {
        userId,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });
    return result.count;
  }

  // ----------------------------------------
  // DELETE METHODS
  // ----------------------------------------
  async deleteExpiredSessions(): Promise<number> {
    const result = await prisma.session.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });
    return result.count;
  }

  async deleteInactiveSessions(olderThan: Date): Promise<number> {
    const result = await prisma.session.deleteMany({
      where: {
        isActive: false,
        lastActivityAt: { lt: olderThan },
      },
    });
    return result.count;
  }
}

export default { TokenRepository, SessionRepository };
