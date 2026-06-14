import {
  getRedisClient,
  setWithExpiry,
  get,
  del,
  exists,
  setAdd,
  setIsMember,
} from "../config/redis";
import { REDIS_KEYS, TIME } from "../contants/index";
import { parseExpiration } from "../utils/jwt";
import { config } from "../config";

// ============================================
// REDIS SERVICE
// ============================================
export class RedisService {
  // ----------------------------------------
  // TOKEN BLACKLIST OPERATIONS
  // ----------------------------------------
  async blacklistToken(
    token: string,
    expiresInSeconds?: number,
  ): Promise<void> {
    const key = `${REDIS_KEYS.TOKEN_BLACKLIST}${token}`;
    const ttl =
      expiresInSeconds || parseExpiration(config.jwt.accessExpiration);
    await setWithExpiry(key, "1", ttl);
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    const key = `${REDIS_KEYS.TOKEN_BLACKLIST}${token}`;
    return exists(key);
  }

  // ----------------------------------------
  // REFRESH TOKEN FAMILY OPERATIONS
  // ----------------------------------------
  async addTokenToFamily(familyId: string, tokenId: string): Promise<void> {
    const key = `${REDIS_KEYS.REFRESH_TOKEN_FAMILY}${familyId}`;
    await setAdd(key, tokenId);
    // Set expiry for the family (7 days by default)
    const client = getRedisClient();
    await client.expire(key, parseExpiration(config.jwt.refreshExpiration));
  }

  async isTokenInFamily(familyId: string, tokenId: string): Promise<boolean> {
    const key = `${REDIS_KEYS.REFRESH_TOKEN_FAMILY}${familyId}`;
    return setIsMember(key, tokenId);
  }

  async invalidateTokenFamily(familyId: string): Promise<void> {
    const key = `${REDIS_KEYS.REFRESH_TOKEN_FAMILY}${familyId}`;
    await del(key);
  }

  async markTokenAsUsed(familyId: string, tokenId: string): Promise<void> {
    const usedKey = `${REDIS_KEYS.REFRESH_TOKEN_FAMILY}${familyId}:used`;
    await setAdd(usedKey, tokenId);
    const client = getRedisClient();
    await client.expire(usedKey, parseExpiration(config.jwt.refreshExpiration));
  }

  async isTokenAlreadyUsed(
    familyId: string,
    tokenId: string,
  ): Promise<boolean> {
    const usedKey = `${REDIS_KEYS.REFRESH_TOKEN_FAMILY}${familyId}:used`;
    return setIsMember(usedKey, tokenId);
  }

  // ----------------------------------------
  // SESSION OPERATIONS
  // ----------------------------------------
  async cacheSession(
    sessionId: string,
    data: string,
    expiresInSeconds: number,
  ): Promise<void> {
    const key = `${REDIS_KEYS.SESSION}${sessionId}`;
    await setWithExpiry(key, data, expiresInSeconds);
  }

  async getSession(sessionId: string): Promise<string | null> {
    const key = `${REDIS_KEYS.SESSION}${sessionId}`;
    return get(key);
  }

  async invalidateSession(sessionId: string): Promise<void> {
    const key = `${REDIS_KEYS.SESSION}${sessionId}`;
    await del(key);
  }

  // ----------------------------------------
  // USER SESSIONS TRACKING
  // ----------------------------------------
  async addUserSession(userId: string, sessionId: string): Promise<void> {
    const key = `${REDIS_KEYS.USER_SESSIONS}${userId}`;
    await setAdd(key, sessionId);
  }

  async removeUserSession(userId: string, sessionId: string): Promise<void> {
    const key = `${REDIS_KEYS.USER_SESSIONS}${userId}`;
    const client = getRedisClient();
    await client.srem(key, sessionId);
  }

  async getUserSessions(userId: string): Promise<string[]> {
    const key = `${REDIS_KEYS.USER_SESSIONS}${userId}`;
    const client = getRedisClient();
    return client.smembers(key);
  }

  async invalidateAllUserSessions(userId: string): Promise<void> {
    const key = `${REDIS_KEYS.USER_SESSIONS}${userId}`;
    const sessions = await this.getUserSessions(userId);

    // Invalidate each session
    for (const sessionId of sessions) {
      await this.invalidateSession(sessionId);
    }

    // Remove user sessions set
    await del(key);
  }

  // ----------------------------------------
  // PASSWORD RESET OPERATIONS
  // ----------------------------------------
  async storePasswordResetToken(
    userId: string,
    tokenHash: string,
    expiresInSeconds: number = TIME.HOUR,
  ): Promise<void> {
    const key = `${REDIS_KEYS.PASSWORD_RESET}${tokenHash}`;
    await setWithExpiry(key, userId, expiresInSeconds);
  }

  async getPasswordResetUserId(tokenHash: string): Promise<string | null> {
    const key = `${REDIS_KEYS.PASSWORD_RESET}${tokenHash}`;
    return get(key);
  }

  async invalidatePasswordResetToken(tokenHash: string): Promise<void> {
    const key = `${REDIS_KEYS.PASSWORD_RESET}${tokenHash}`;
    await del(key);
  }

  // ----------------------------------------
  // EMAIL VERIFICATION OPERATIONS
  // ----------------------------------------
  async storeEmailVerificationToken(
    email: string,
    tokenHash: string,
    expiresInSeconds: number = TIME.DAY,
  ): Promise<void> {
    const key = `${REDIS_KEYS.EMAIL_VERIFICATION}${tokenHash}`;
    await setWithExpiry(key, email, expiresInSeconds);
  }

  async getEmailFromVerificationToken(
    tokenHash: string,
  ): Promise<string | null> {
    const key = `${REDIS_KEYS.EMAIL_VERIFICATION}${tokenHash}`;
    return get(key);
  }

  async invalidateEmailVerificationToken(tokenHash: string): Promise<void> {
    const key = `${REDIS_KEYS.EMAIL_VERIFICATION}${tokenHash}`;
    await del(key);
  }

  // ----------------------------------------
  // RATE LIMITING SUPPORT
  // ----------------------------------------
  async incrementRateLimit(
    key: string,
    windowSeconds: number,
  ): Promise<number> {
    const redisKey = `${REDIS_KEYS.RATE_LIMIT}${key}`;
    const client = getRedisClient();

    const count = await client.incr(redisKey);

    if (count === 1) {
      await client.expire(redisKey, windowSeconds);
    }

    return count;
  }

  async getRateLimitCount(key: string): Promise<number> {
    const redisKey = `${REDIS_KEYS.RATE_LIMIT}${key}`;
    const count = await get(redisKey);
    return count ? parseInt(count, 10) : 0;
  }

  async resetRateLimit(key: string): Promise<void> {
    const redisKey = `${REDIS_KEYS.RATE_LIMIT}${key}`;
    await del(redisKey);
  }
}

export default RedisService;
