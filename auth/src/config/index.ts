import { AppConfig } from "../types";

// ============================================
// ENVIRONMENT VARIABLE HELPERS
// ============================================
function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key] || defaultValue;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function getEnvNumber(key: string, defaultValue?: number): number {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue === undefined) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number`);
  }
  return parsed;
}

function getEnvBoolean(key: string, defaultValue: boolean): boolean {
  const value = process.env[key];
  if (value === undefined) {
    return defaultValue;
  }
  return value.toLowerCase() === "true";
}

// ============================================
// APPLICATION CONFIGURATION
// ============================================
export const config: AppConfig = {
  env: getEnv("NODE_ENV", "development"),
  port: getEnvNumber("PORT", 3000),
  apiPrefix: getEnv("API_PREFIX", "/api/v1"),
  frontendUrl: getEnv("FRONTEND_URL", "http://localhost:3001"),

  database: {
    url: getEnv("DATABASE_URL"),
  },

  redis: {
    url: getEnv("REDIS_URL", "redis://localhost:6379"),
  },

  jwt: {
    accessSecret: getEnv("JWT_ACCESS_SECRET"),
    refreshSecret: getEnv("JWT_REFRESH_SECRET"),
    accessExpiration: getEnv("JWT_ACCESS_EXPIRATION", "15m"),
    refreshExpiration: getEnv("JWT_REFRESH_EXPIRATION", "7d"),
  },

  google: {
    clientId: getEnv("GOOGLE_CLIENT_ID", ""),
    clientSecret: getEnv("GOOGLE_CLIENT_SECRET", ""),
    redirectUri: getEnv("GOOGLE_REDIRECT_URI", ""),
  },

  smtp: {
    host: getEnv("SMTP_HOST", "smtp.gmail.com"),
    port: getEnvNumber("SMTP_PORT", 587),
    user: getEnv("SMTP_USER", ""),
    password: getEnv("SMTP_PASSWORD", ""),
    from: getEnv("SMTP_FROM", "noreply@authservice.com"),
  },

  cookie: {
    domain: getEnv("COOKIE_DOMAIN", "localhost"),
    secure: getEnvBoolean("COOKIE_SECURE", false),
    sameSite: getEnv("COOKIE_SAME_SITE", "lax") as "strict" | "lax" | "none",
  },

  security: {
    bcryptRounds: getEnvNumber("BCRYPT_ROUNDS", 12),
    rateLimitWindowMs: getEnvNumber("RATE_LIMIT_WINDOW_MS", 900000),
    rateLimitMaxRequests: getEnvNumber("RATE_LIMIT_MAX_REQUESTS", 100),
  },
};

// ============================================
// CONFIGURATION VALIDATION
// ============================================
export function validateConfig(): void {
  const requiredEnvVars = [
    "DATABASE_URL",
    "JWT_ACCESS_SECRET",
    "JWT_REFRESH_SECRET",
  ];

  const missing = requiredEnvVars.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`,
    );
  }

  // Validate JWT secrets are strong enough
  if (config.jwt.accessSecret.length < 32) {
    console.warn("Warning: JWT_ACCESS_SECRET should be at least 32 characters");
  }
  if (config.jwt.refreshSecret.length < 32) {
    console.warn(
      "Warning: JWT_REFRESH_SECRET should be at least 32 characters",
    );
  }
}

export default config;
