import { Request, Response, NextFunction } from "express";
import { User, Role, Permission } from "@prisma/client";
import { ParamsDictionary } from "express-serve-static-core";
// ============================================
// UTILITY TYPES
// ============================================
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type AsyncFunction<T = void> = () => Promise<T>;

// ============================================
// USER TYPES
// ============================================
export interface UserPayload {
  id: string;
  email: string;
  firstName: Nullable<string>;
  lastName: Nullable<string>;
  isEmailVerified: boolean;
  isActive: boolean;
  roles: string[];
  permissions: string[];
}

export interface UserWithRoles extends User {
  userRoles: Array<{
    role: Role & {
      rolePermissions: Array<{
        permission: Permission;
      }>;
    };
  }>;
}

export type SafeUser = Omit<User, "passwordHash">;

// ============================================
// TOKEN TYPES
// ============================================
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AccessTokenPayload {
  sub: string;
  email: string;
  type: "access";
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  sub: string;
  familyId: string;
  tokenId: string;
  type: "refresh";
  iat: number;
  exp: number;
}

export type TokenType = "access" | "refresh" | "reset" | "verify";

export interface DecodedToken {
  sub: string;
  type: TokenType;
  iat: number;
  exp: number;
  [key: string]: unknown;
}

// ============================================
// REQUEST TYPES
// ============================================
export type TypedRequest<
  TBody = unknown,
  TQuery = Record<string, unknown>,
  TParams extends ParamsDictionary = ParamsDictionary,
> = Request<TParams, unknown, TBody, TQuery>;

export interface AuthenticatedRequest<
  TBody = unknown,
  TQuery = Record<string, unknown>,
  TParams extends ParamsDictionary = ParamsDictionary,
> extends TypedRequest<TBody, TQuery, TParams> {
  user: UserPayload;
}

// ============================================
// RESPONSE TYPES
// ============================================
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: ValidationError[];
  meta?: ResponseMeta;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ResponseMeta {
  timestamp?: string;
  requestId?: string;
  [key: string]: unknown;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: ResponseMeta & {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ============================================
// AUTH TYPES
// ============================================
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupData {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

export interface ResetPasswordData {
  token: string;
  newPassword: string;
}

export interface GoogleAuthData {
  idToken: string;
}

export interface OAuthUserInfo {
  provider: string;
  providerId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  picture?: string;
  emailVerified?: boolean;
}

// ============================================
// SESSION TYPES
// ============================================
export interface SessionInfo {
  id: string;
  deviceInfo: Nullable<string>;
  ipAddress: Nullable<string>;
  userAgent: Nullable<string>;
  lastActivityAt: Date;
  createdAt: Date;
  isCurrent: boolean;
}

// ============================================
// AUDIT TYPES
// ============================================
export type AuditAction =
  | "LOGIN_SUCCESS"
  | "LOGIN_FAILURE"
  | "LOGOUT"
  | "LOGOUT_ALL"
  | "TOKEN_REFRESH"
  | "TOKEN_REUSE_DETECTED"
  | "PASSWORD_CHANGE"
  | "PASSWORD_RESET_REQUEST"
  | "PASSWORD_RESET_SUCCESS"
  | "SIGNUP"
  | "GOOGLE_SIGNUP"
  | "GOOGLE_LOGIN"
  | "ACCOUNT_LOCKED"
  | "ACCOUNT_UNLOCKED"
  | "EMAIL_VERIFIED";

export interface AuditLogData {
  userId?: string;
  action: AuditAction;
  entityType?: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  success?: boolean;
}

// ============================================
// CONFIG TYPES
// ============================================
export interface DatabaseConfig {
  url: string;
}

export interface RedisConfig {
  url: string;
}

export interface JwtConfig {
  accessSecret: string;
  refreshSecret: string;
  accessExpiration: string;
  refreshExpiration: string;
}

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
}

export interface CookieConfig {
  domain: string;
  secure: boolean;
  sameSite: "strict" | "lax" | "none";
}

export interface AppConfig {
  env: string;
  port: number;
  apiPrefix: string;
  frontendUrl: string;
  database: DatabaseConfig;
  redis: RedisConfig;
  jwt: JwtConfig;
  google: GoogleOAuthConfig;
  smtp: SmtpConfig;
  cookie: CookieConfig;
  security: {
    bcryptRounds: number;
    rateLimitWindowMs: number;
    rateLimitMaxRequests: number;
  };
}

// ============================================
// MIDDLEWARE TYPES
// ============================================
export type AsyncRequestHandler<
  TBody = unknown,
  TQuery = Record<string, unknown>,
  TParams extends ParamsDictionary = ParamsDictionary,
> = (
  req: TypedRequest<TBody, TQuery, TParams>,
  res: Response,
  next: NextFunction,
) => Promise<void>;

export type AuthenticatedRequestHandler<
  TBody = unknown,
  TQuery = Record<string, unknown>,
  TParams extends ParamsDictionary = ParamsDictionary,
> = (
  req: AuthenticatedRequest<TBody, TQuery, TParams>,
  res: Response,
  next: NextFunction,
) => Promise<void>;

// ============================================
// SERVICE RESULT TYPES
// ============================================
export interface ServiceResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
}

export type Result<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E };

// ============================================
// REPOSITORY TYPES
// ============================================
export interface PaginationOptions {
  page: number;
  limit: number;
}

export interface SortOptions {
  field: string;
  order: "asc" | "desc";
}

export interface QueryOptions {
  pagination?: PaginationOptions;
  sort?: SortOptions;
}

// ============================================
// EXPRESS EXTENSION
// ============================================
declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
      requestId?: string;
    }
  }
}

export {};
