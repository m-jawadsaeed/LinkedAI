import { User } from "@prisma/client";
import { prisma } from "../config/database";
import { TokenRepository, SessionRepository } from "../repositories";
import { RedisService } from "./redis.service";
import { AuditService } from "./audit.service";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  getRefreshTokenExpirationDate,
  parseExpiration,
} from "../utils/jwt";
import { generateTokenHash, generateNanoId } from "../utils/password";
import { RefreshTokenPayload } from "../types";
import { TokenPairWithFamily } from "../interfaces/token.interface";
import { TokenReuseError, InvalidTokenError } from "../errors";
import { config } from "../config";
import { logger } from "../utils/logger";

// ============================================
// TOKEN SERVICE
// ============================================
export class TokenService {
  private tokenRepository: TokenRepository;
  private sessionRepository: SessionRepository;
  private redisService: RedisService;
  private auditService: AuditService;

  constructor() {
    this.tokenRepository = new TokenRepository();
    this.sessionRepository = new SessionRepository();
    this.redisService = new RedisService();
    this.auditService = new AuditService();
  }

  // ----------------------------------------
  // TOKEN GENERATION
  // ----------------------------------------
  async generateTokenPair(
    user: User,
    familyId?: string,
    metadata?: { ipAddress?: string; userAgent?: string; deviceInfo?: string },
  ): Promise<TokenPairWithFamily> {
    const tokenFamilyId = familyId || generateNanoId();
    const tokenId = generateNanoId();

    // Generate tokens
    const accessToken = generateAccessToken(user.id, user.email);
    const refreshToken = generateRefreshToken(user.id, tokenFamilyId, tokenId);
    const refreshTokenHash = generateTokenHash(refreshToken);
    const expiresAt = getRefreshTokenExpirationDate();

    // Use transaction to ensure consistency
    await prisma.$transaction(async (tx) => {
      // Store refresh token
      await tx.refreshToken.create({
        data: {
          tokenHash: refreshTokenHash,
          userId: user.id,
          familyId: tokenFamilyId,
          expiresAt,
          deviceInfo: metadata?.deviceInfo,
          ipAddress: metadata?.ipAddress,
          userAgent: metadata?.userAgent,
        },
      });

      // Create or update session
      const existingSession = await tx.session.findUnique({
        where: { tokenFamily: tokenFamilyId },
      });

      if (existingSession) {
        await tx.session.update({
          where: { id: existingSession.id },
          data: {
            lastActivityAt: new Date(),
            expiresAt,
          },
        });
      } else {
        await tx.session.create({
          data: {
            userId: user.id,
            tokenFamily: tokenFamilyId,
            deviceInfo: metadata?.deviceInfo,
            ipAddress: metadata?.ipAddress,
            userAgent: metadata?.userAgent,
            expiresAt,
          },
        });
      }
    });

    // Track token in Redis for reuse detection
    await this.redisService.addTokenToFamily(tokenFamilyId, tokenId);

    return {
      accessToken,
      refreshToken,
      familyId: tokenFamilyId,
    };
  }

  // ----------------------------------------
  // TOKEN REFRESH (with rotation)
  // ----------------------------------------
  async refreshTokens(
    refreshToken: string,
    metadata?: { ipAddress?: string; userAgent?: string },
  ): Promise<TokenPairWithFamily> {
    // Verify refresh token
    let payload: RefreshTokenPayload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new InvalidTokenError("Invalid refresh token");
    }

    const { sub: userId, familyId, tokenId } = payload;
    const refreshTokenHash = generateTokenHash(refreshToken);

    // Check if token was already used (reuse detection)
    const wasUsed = await this.redisService.isTokenAlreadyUsed(
      familyId,
      tokenId,
    );
    if (wasUsed) {
      // Token reuse detected! Invalidate entire family
      await this.invalidateTokenFamily(
        familyId,
        userId,
        "Token reuse detected",
      );
      await this.auditService.logTokenReuseDetected(
        userId,
        familyId,
        metadata?.ipAddress,
        metadata?.userAgent,
      );
      throw new TokenReuseError();
    }

    // Get the stored token
    const storedToken =
      await this.tokenRepository.findRefreshTokenByHash(refreshTokenHash);
    if (!storedToken) {
      throw new InvalidTokenError("Refresh token not found");
    }

    if (storedToken.isRevoked) {
      // Token was revoked, invalidate family
      await this.invalidateTokenFamily(familyId, userId, "Revoked token used");
      throw new InvalidTokenError("Refresh token has been revoked");
    }

    if (storedToken.expiresAt < new Date()) {
      throw new InvalidTokenError("Refresh token has expired");
    }

    // Mark current token as used
    await this.redisService.markTokenAsUsed(familyId, tokenId);

    // Revoke current token
    await this.tokenRepository.revokeToken(storedToken.id, "Rotated");

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.isActive) {
      throw new InvalidTokenError("User not found or inactive");
    }

    // Generate new token pair (same family)
    const newTokens = await this.generateTokenPair(user, familyId, metadata);

    // Log token refresh
    await this.auditService.logTokenRefresh(
      userId,
      familyId,
      metadata?.ipAddress,
      metadata?.userAgent,
    );

    return newTokens;
  }

  // ----------------------------------------
  // TOKEN REVOCATION
  // ----------------------------------------
  async revokeToken(refreshToken: string): Promise<void> {
    const refreshTokenHash = generateTokenHash(refreshToken);
    const storedToken =
      await this.tokenRepository.findRefreshTokenByHash(refreshTokenHash);

    if (storedToken && !storedToken.isRevoked) {
      await this.tokenRepository.revokeToken(
        storedToken.id,
        "Manual revocation",
      );

      // Invalidate session
      await this.sessionRepository.deactivateSessionByFamily(
        storedToken.familyId,
      );

      // Invalidate in Redis
      await this.redisService.invalidateTokenFamily(storedToken.familyId);
    }
  }

  async invalidateTokenFamily(
    familyId: string,
    userId: string,
    reason: string,
  ): Promise<void> {
    // Revoke all tokens in family in database
    await this.tokenRepository.revokeTokenFamily(familyId, reason);

    // Deactivate session
    await this.sessionRepository.deactivateSessionByFamily(familyId);

    // Invalidate in Redis
    await this.redisService.invalidateTokenFamily(familyId);

    logger.warn("Token family invalidated", { familyId, userId, reason });
  }

  async revokeAllUserTokens(userId: string, reason: string): Promise<void> {
    // Revoke all tokens in database
    await this.tokenRepository.revokeAllUserTokens(userId, reason);

    // Deactivate all sessions
    await this.sessionRepository.deactivateAllUserSessions(userId);

    // Invalidate all user sessions in Redis
    await this.redisService.invalidateAllUserSessions(userId);

    logger.info("All user tokens revoked", { userId, reason });
  }

  // ----------------------------------------
  // TOKEN BLACKLISTING
  // ----------------------------------------
  async blacklistAccessToken(accessToken: string): Promise<void> {
    const expiresIn = parseExpiration(config.jwt.accessExpiration);
    await this.redisService.blacklistToken(accessToken, expiresIn);
  }

  async isAccessTokenBlacklisted(accessToken: string): Promise<boolean> {
    return this.redisService.isTokenBlacklisted(accessToken);
  }

  // ----------------------------------------
  // CLEANUP
  // ----------------------------------------
  async cleanupExpiredTokens(): Promise<{ tokens: number; sessions: number }> {
    const tokens = await this.tokenRepository.deleteExpiredTokens();
    const sessions = await this.sessionRepository.deleteExpiredSessions();

    logger.info("Cleanup completed", {
      expiredTokens: tokens,
      expiredSessions: sessions,
    });

    return { tokens, sessions };
  }
}

export default TokenService;
