// ============================================
// HTTP STATUS CODES
// ============================================
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

export type HttpStatusCode = (typeof HTTP_STATUS)[keyof typeof HTTP_STATUS];

// ============================================
// ERROR CODES
// ============================================
export const ERROR_CODES = {
  // Authentication Errors
  INVALID_CREDENTIALS: "AUTH_001",
  INVALID_TOKEN: "AUTH_002",
  TOKEN_EXPIRED: "AUTH_003",
  TOKEN_REVOKED: "AUTH_004",
  TOKEN_REUSE_DETECTED: "AUTH_005",
  UNAUTHORIZED: "AUTH_006",
  FORBIDDEN: "AUTH_007",

  // User Errors
  USER_NOT_FOUND: "USER_001",
  USER_ALREADY_EXISTS: "USER_002",
  USER_LOCKED: "USER_003",
  USER_INACTIVE: "USER_004",
  EMAIL_NOT_VERIFIED: "USER_005",

  // Password Errors
  INVALID_PASSWORD: "PASS_001",
  PASSWORD_TOO_WEAK: "PASS_002",
  PASSWORD_SAME_AS_OLD: "PASS_003",
  RESET_TOKEN_INVALID: "PASS_004",
  RESET_TOKEN_EXPIRED: "PASS_005",

  // OAuth Errors
  OAUTH_ERROR: "OAUTH_001",
  OAUTH_ACCOUNT_LINKED: "OAUTH_002",
  OAUTH_ACCOUNT_NOT_FOUND: "OAUTH_003",

  // Validation Errors
  VALIDATION_ERROR: "VAL_001",
  MISSING_FIELD: "VAL_002",
  INVALID_FORMAT: "VAL_003",

  // Rate Limiting
  RATE_LIMIT_EXCEEDED: "RATE_001",

  // Server Errors
  INTERNAL_ERROR: "SRV_001",
  DATABASE_ERROR: "SRV_002",
  REDIS_ERROR: "SRV_003",
  EMAIL_ERROR: "SRV_004",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

// ============================================
// AUDIT ACTIONS
// ============================================
export const AUDIT_ACTIONS = {
  LOGIN_SUCCESS: "LOGIN_SUCCESS",
  LOGIN_FAILURE: "LOGIN_FAILURE",
  LOGOUT: "LOGOUT",
  LOGOUT_ALL: "LOGOUT_ALL",
  TOKEN_REFRESH: "TOKEN_REFRESH",
  TOKEN_REUSE_DETECTED: "TOKEN_REUSE_DETECTED",
  PASSWORD_CHANGE: "PASSWORD_CHANGE",
  PASSWORD_RESET_REQUEST: "PASSWORD_RESET_REQUEST",
  PASSWORD_RESET_SUCCESS: "PASSWORD_RESET_SUCCESS",
  SIGNUP: "SIGNUP",
  GOOGLE_LOGIN: "GOOGLE_LOGIN",
  GOOGLE_SIGNUP: "GOOGLE_SIGNUP",
  ACCOUNT_LOCKED: "ACCOUNT_LOCKED",
  ACCOUNT_UNLOCKED: "ACCOUNT_UNLOCKED",
  EMAIL_VERIFIED: "EMAIL_VERIFIED",
  EMAIL_VERIFICATION_SENT: "EMAIL_VERIFICATION_SENT",
  OAUTH_ACCOUNT_LINKED: "OAUTH_ACCOUNT_LINKED",
  OAUTH_ACCOUNT_UNLINKED: "OAUTH_ACCOUNT_UNLINKED",
  SESSION_CREATED: "SESSION_CREATED",
  SESSION_INVALIDATED: "SESSION_INVALIDATED",
} as const;

export type AuditActionType =
  (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

// ============================================
// ROLES
// ============================================
export const ROLES = {
  USER: "USER",
  ADMIN: "ADMIN",
  MODERATOR: "MODERATOR",
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];

// ============================================
// PERMISSIONS
// ============================================
export const PERMISSIONS = {
  // User permissions
  USER_READ: "user:read",
  USER_WRITE: "user:write",
  USER_DELETE: "user:delete",

  // Admin permissions
  ADMIN_READ: "admin:read",
  ADMIN_WRITE: "admin:write",
  ADMIN_DELETE: "admin:delete",

  // Role permissions
  ROLE_ASSIGN: "role:assign",
  ROLE_MANAGE: "role:manage",

  // Audit permissions
  AUDIT_READ: "audit:read",
} as const;

export type PermissionName = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// ============================================
// TOKEN TYPES
// ============================================
export const TOKEN_TYPES = {
  ACCESS: "access",
  REFRESH: "refresh",
  RESET: "reset",
  VERIFY: "verify",
} as const;

export type TokenTypeName = (typeof TOKEN_TYPES)[keyof typeof TOKEN_TYPES];

// ============================================
// OAUTH PROVIDERS
// ============================================
export const OAUTH_PROVIDERS = {
  GOOGLE: "google",
  GITHUB: "github",
  FACEBOOK: "facebook",
} as const;

export type OAuthProvider =
  (typeof OAUTH_PROVIDERS)[keyof typeof OAUTH_PROVIDERS];

// ============================================
// REDIS KEYS
// ============================================
export const REDIS_KEYS = {
  TOKEN_BLACKLIST: "token:blacklist:",
  SESSION: "session:",
  USER_SESSIONS: "user:sessions:",
  RATE_LIMIT: "rate:limit:",
  REFRESH_TOKEN_FAMILY: "token:family:",
  PASSWORD_RESET: "password:reset:",
  EMAIL_VERIFICATION: "email:verify:",
} as const;

// ============================================
// TIME CONSTANTS (in seconds)
// ============================================
export const TIME = {
  MINUTE: 60,
  HOUR: 3600,
  DAY: 86400,
  WEEK: 604800,
  MONTH: 2592000,
} as const;

// ============================================
// SECURITY CONSTANTS
// ============================================
export const SECURITY = {
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_DURATION_MINUTES: 30,
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 128,
  TOKEN_BYTES: 32,
  SALT_ROUNDS: 12,
} as const;

// ============================================
// COOKIE NAMES
// ============================================
export const COOKIES = {
  ACCESS_TOKEN: "access_token",
  REFRESH_TOKEN: "refresh_token",
  CSRF_TOKEN: "csrf_token",
} as const;

// ============================================
// REQUEST HEADERS
// ============================================
export const HEADERS = {
  AUTHORIZATION: "Authorization",
  X_REQUEST_ID: "X-Request-ID",
  X_FORWARDED_FOR: "X-Forwarded-For",
  X_REAL_IP: "X-Real-IP",
  X_CSRF_TOKEN: "X-CSRF-Token",
} as const;
