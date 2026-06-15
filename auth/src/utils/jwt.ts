import jwt, { SignOptions, JwtPayload } from "jsonwebtoken";
import { config } from "../config/index";
import {
  AccessTokenPayload,
  RefreshTokenPayload,
  DecodedToken,
} from "../types/index";
import { TOKEN_TYPES } from "../contants/index";
import { generateNanoId } from "./password";
import { StringValue } from "ms";

// ============================================
// TOKEN GENERATION
// ============================================
export function generateAccessToken(userId: string, email: string): string {
  const payload: Omit<AccessTokenPayload, "iat" | "exp"> = {
    sub: userId,
    email,
    type: TOKEN_TYPES.ACCESS,
  };

  const options: SignOptions = {
    expiresIn: config.jwt.accessExpiration as StringValue,
    algorithm: "HS256",
  };

  return jwt.sign(payload, config.jwt.accessSecret, options);
}

export function generateRefreshToken(
  userId: string,
  familyId: string,
  tokenId?: string,
): string {
  const payload: Omit<RefreshTokenPayload, "iat" | "exp"> = {
    sub: userId,
    familyId,
    tokenId: tokenId || generateNanoId(),
    type: TOKEN_TYPES.REFRESH,
  };

  const options: SignOptions = {
    expiresIn: config.jwt.refreshExpiration as StringValue,
    algorithm: "HS256",
  };

  return jwt.sign(payload, config.jwt.refreshSecret, options);
}

// ============================================
// TOKEN VERIFICATION
// ============================================
export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(
    token,
    config.jwt.accessSecret,
  ) as AccessTokenPayload;

  if (decoded.type !== TOKEN_TYPES.ACCESS) {
    throw new Error("Invalid token type");
  }

  return decoded;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const decoded = jwt.verify(
    token,
    config.jwt.refreshSecret,
  ) as RefreshTokenPayload;

  if (decoded.type !== TOKEN_TYPES.REFRESH) {
    throw new Error("Invalid token type");
  }

  return decoded;
}

// ============================================
// TOKEN DECODING (without verification)
// ============================================
export function decodeToken(token: string): DecodedToken | null {
  try {
    const decoded = jwt.decode(token) as DecodedToken | null;
    return decoded;
  } catch {
    return null;
  }
}

export function decodeTokenUnsafe(token: string): JwtPayload | null {
  const decoded = jwt.decode(token, { complete: true });
  return decoded?.payload as JwtPayload | null;
}

// ============================================
// TOKEN UTILITIES
// ============================================
export function isTokenExpired(token: string): boolean {
  try {
    const decoded = decodeToken(token);
    if (!decoded || !decoded.exp) {
      return true;
    }
    return Date.now() >= decoded.exp * 1000;
  } catch {
    return true;
  }
}

export function getTokenExpiration(token: string): Date | null {
  try {
    const decoded = decodeToken(token);
    if (!decoded || !decoded.exp) {
      return null;
    }
    return new Date(decoded.exp * 1000);
  } catch {
    return null;
  }
}

export function getTokenTimeToLive(token: string): number {
  try {
    const decoded = decodeToken(token);
    if (!decoded || !decoded.exp) {
      return 0;
    }
    const ttl = decoded.exp - Math.floor(Date.now() / 1000);
    return Math.max(0, ttl);
  } catch {
    return 0;
  }
}

// ============================================
// EXPIRATION HELPERS
// ============================================
export function parseExpiration(expiration: string): number {
  const match = expiration.match(/^(\d+)([smhd])$/);
  if (!match) {
    throw new Error(`Invalid expiration format: ${expiration}`);
  }

  const value = parseInt(match[1], 10);
  const unit = match[2];

  switch (unit) {
    case "s":
      return value;
    case "m":
      return value * 60;
    case "h":
      return value * 60 * 60;
    case "d":
      return value * 60 * 60 * 24;
    default:
      throw new Error(`Invalid expiration unit: ${unit}`);
  }
}

export function getAccessTokenExpirationDate(): Date {
  const seconds = parseExpiration(config.jwt.accessExpiration);
  return new Date(Date.now() + seconds * 1000);
}

export function getRefreshTokenExpirationDate(): Date {
  const seconds = parseExpiration(config.jwt.refreshExpiration);
  return new Date(Date.now() + seconds * 1000);
}

export default {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken,
  isTokenExpired,
  getTokenExpiration,
  getTokenTimeToLive,
  parseExpiration,
  getAccessTokenExpirationDate,
  getRefreshTokenExpirationDate,
};
