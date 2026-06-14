import Redis from "ioredis";
import { config } from "./index";
import { logger } from "../utils/logger";

// ============================================
// REDIS CLIENT
// ============================================
let redisClient: Redis | null = null;

export function getRedisClient(): Redis {
  if (!redisClient) {
    redisClient = new Redis(config.redis.url, {
      maxRetriesPerRequest: 3,
      retryStrategy(times: number) {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      reconnectOnError(err) {
        const targetError = "READONLY";
        if (err.message.includes(targetError)) {
          return true;
        }
        return false;
      },
    });

    redisClient.on("connect", () => {
      logger.info("Redis connected successfully");
    });

    redisClient.on("error", (error) => {
      logger.error("Redis connection error", { error: error.message });
    });

    redisClient.on("close", () => {
      logger.warn("Redis connection closed");
    });

    redisClient.on("reconnecting", () => {
      logger.info("Redis reconnecting...");
    });
  }

  return redisClient;
}

// ============================================
// REDIS HELPER FUNCTIONS
// ============================================
export async function setWithExpiry(
  key: string,
  value: string,
  expirySeconds: number,
): Promise<void> {
  const client = getRedisClient();
  await client.setex(key, expirySeconds, value);
}

export async function get(key: string): Promise<string | null> {
  const client = getRedisClient();
  return client.get(key);
}

export async function del(key: string): Promise<number> {
  const client = getRedisClient();
  return client.del(key);
}

export async function exists(key: string): Promise<boolean> {
  const client = getRedisClient();
  const result = await client.exists(key);
  return result === 1;
}

export async function setAdd(
  key: string,
  ...members: string[]
): Promise<number> {
  const client = getRedisClient();
  return client.sadd(key, ...members);
}

export async function setIsMember(
  key: string,
  member: string,
): Promise<boolean> {
  const client = getRedisClient();
  const result = await client.sismember(key, member);
  return result === 1;
}

export async function setRemove(
  key: string,
  ...members: string[]
): Promise<number> {
  const client = getRedisClient();
  return client.srem(key, ...members);
}

export async function setMembers(key: string): Promise<string[]> {
  const client = getRedisClient();
  return client.smembers(key);
}

export async function expire(key: string, seconds: number): Promise<boolean> {
  const client = getRedisClient();
  const result = await client.expire(key, seconds);
  return result === 1;
}

export async function ttl(key: string): Promise<number> {
  const client = getRedisClient();
  return client.ttl(key);
}

export async function keys(pattern: string): Promise<string[]> {
  const client = getRedisClient();
  return client.keys(pattern);
}

export async function flushPattern(pattern: string): Promise<number> {
  const client = getRedisClient();
  const matchingKeys = await client.keys(pattern);
  if (matchingKeys.length === 0) {
    return 0;
  }
  return client.del(...matchingKeys);
}

// ============================================
// CONNECTION MANAGEMENT
// ============================================
export async function connectRedis(): Promise<void> {
  const client = getRedisClient();
  await client.ping();
  logger.info("Redis connection verified");
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info("Redis disconnected successfully");
  }
}

// ============================================
// HEALTH CHECK
// ============================================
export async function isRedisHealthy(): Promise<boolean> {
  try {
    const client = getRedisClient();
    const result = await client.ping();
    return result === "PONG";
  } catch {
    return false;
  }
}

export default {
  getClient: getRedisClient,
  connect: connectRedis,
  disconnect: disconnectRedis,
  isHealthy: isRedisHealthy,
  set: setWithExpiry,
  get,
  del,
  exists,
  setAdd,
  setIsMember,
  setRemove,
  setMembers,
  expire,
  ttl,
  keys,
  flushPattern,
};
