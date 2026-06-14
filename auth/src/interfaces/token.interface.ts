import { RefreshToken, Session } from "@prisma/client";
import { TokenPair, AccessTokenPayload, RefreshTokenPayload } from "../types";

// ============================================
// TOKEN REPOSITORY INTERFACE
// ============================================
export interface ITokenRepository {
  createRefreshToken(data: CreateRefreshTokenData): Promise<RefreshToken>;
  findRefreshTokenByHash(tokenHash: string): Promise<RefreshToken | null>;
  findRefreshTokensByFamily(familyId: string): Promise<RefreshToken[]>;
  findRefreshTokensByUser(userId: string): Promise<RefreshToken[]>;
  revokeToken(id: string, reason: string): Promise<RefreshToken>;
  revokeTokenFamily(familyId: string, reason: string): Promise<number>;
  revokeAllUserTokens(userId: string, reason: string): Promise<number>;
  deleteExpiredTokens(): Promise<number>;
}

// ============================================
// SESSION REPOSITORY INTERFACE
// ============================================
export interface ISessionRepository {
  createSession(data: CreateSessionData): Promise<Session>;
  findSessionByFamily(tokenFamily: string): Promise<Session | null>;
  findSessionsByUser(userId: string): Promise<Session[]>;
  findActiveSessionsByUser(userId: string): Promise<Session[]>;
  updateSessionActivity(id: string): Promise<Session>;
  deactivateSession(id: string): Promise<Session>;
  deactivateAllUserSessions(userId: string): Promise<number>;
  deactivateSessionByFamily(tokenFamily: string): Promise<Session | null>;
  deleteExpiredSessions(): Promise<number>;
}

// ============================================
// TOKEN SERVICE INTERFACE
// ============================================
export interface ITokenService {
  generateTokenPair(
    userId: string,
    familyId?: string,
  ): Promise<TokenPairWithFamily>;
  verifyAccessToken(token: string): AccessTokenPayload;
  verifyRefreshToken(token: string): RefreshTokenPayload;
  refreshTokens(refreshToken: string): Promise<TokenPairWithFamily>;
  revokeToken(refreshToken: string): Promise<void>;
  revokeAllUserTokens(userId: string): Promise<void>;
  blacklistToken(token: string, expiresIn: number): Promise<void>;
  isTokenBlacklisted(token: string): Promise<boolean>;
}

// ============================================
// DATA TRANSFER OBJECTS
// ============================================
export interface CreateRefreshTokenData {
  tokenHash: string;
  userId: string;
  familyId: string;
  expiresAt: Date;
  deviceInfo?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface CreateSessionData {
  userId: string;
  tokenFamily: string;
  deviceInfo?: string;
  ipAddress?: string;
  userAgent?: string;
  expiresAt: Date;
}

export interface TokenPairWithFamily extends TokenPair {
  familyId: string;
}

export interface RefreshTokenResult {
  tokens: TokenPair;
  familyId: string;
  isReused: boolean;
}

export interface TokenValidationResult {
  valid: boolean;
  payload?: AccessTokenPayload | RefreshTokenPayload;
  error?: string;
}

export interface TokenMetadata {
  tokenId: string;
  familyId: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
  deviceInfo?: string;
  ipAddress?: string;
}
