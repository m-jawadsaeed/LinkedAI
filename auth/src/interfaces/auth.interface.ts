import { User } from "@prisma/client";
import {
  TokenPair,
  SafeUser,
  LoginCredentials,
  SignupData,
  ChangePasswordData,
  ResetPasswordData,
  GoogleAuthData,
  OAuthUserInfo,
  SessionInfo,
} from "../types";

// ============================================
// AUTH SERVICE INTERFACE
// ============================================
export interface IAuthService {
  signup(
    data: SignupData,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResult>;
  login(
    credentials: LoginCredentials,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResult>;
  logout(refreshToken: string, userId: string): Promise<void>;
  logoutAll(userId: string): Promise<void>;
  refreshTokens(refreshToken: string): Promise<AuthResult>;
  getCurrentUser(userId: string): Promise<SafeUser | null>;
  changePassword(userId: string, data: ChangePasswordData): Promise<void>;
  forgotPassword(email: string): Promise<void>;
  resetPassword(data: ResetPasswordData): Promise<void>;
  googleAuth(
    data: GoogleAuthData,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResult>;
  verifyEmail(token: string): Promise<void>;
  resendVerificationEmail(email: string): Promise<void>;
}

// ============================================
// OAUTH SERVICE INTERFACE
// ============================================
export interface IOAuthService {
  verifyGoogleToken(idToken: string): Promise<OAuthUserInfo>;
  findOrCreateOAuthUser(userInfo: OAuthUserInfo): Promise<User>;
  linkOAuthAccount(userId: string, userInfo: OAuthUserInfo): Promise<void>;
  unlinkOAuthAccount(userId: string, provider: string): Promise<void>;
  getLinkedAccounts(userId: string): Promise<LinkedAccount[]>;
}

// ============================================
// PASSWORD RESET SERVICE INTERFACE
// ============================================
export interface IPasswordResetService {
  createResetToken(email: string): Promise<string>;
  verifyResetToken(token: string): Promise<string>; // Returns userId
  resetPassword(token: string, newPassword: string): Promise<void>;
  invalidateResetTokens(userId: string): Promise<void>;
}

// ============================================
// EMAIL VERIFICATION SERVICE INTERFACE
// ============================================
export interface IEmailVerificationService {
  createVerificationToken(email: string): Promise<string>;
  verifyToken(token: string): Promise<string>; // Returns email
  sendVerificationEmail(email: string, token: string): Promise<void>;
}

// ============================================
// AUTH RESULT TYPES
// ============================================
export interface AuthResult {
  user: SafeUser;
  tokens: TokenPair;
  isNewUser?: boolean;
}

export interface LoginResult {
  user: SafeUser;
  tokens: TokenPair;
  requiresMfa?: boolean;
}

export interface SignupResult {
  user: SafeUser;
  tokens: TokenPair;
  verificationEmailSent: boolean;
}

// ============================================
// OAUTH TYPES
// ============================================
export interface LinkedAccount {
  provider: string;
  email: string | null;
  linkedAt: Date;
}

export interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
}

// ============================================
// PASSWORD RESET TYPES
// ============================================
export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetConfirm {
  token: string;
  newPassword: string;
}

// ============================================
// SESSION MANAGEMENT INTERFACE
// ============================================
export interface ISessionService {
  createSession(
    userId: string,
    tokenFamily: string,
    metadata: SessionMetadata,
  ): Promise<string>;
  getSession(sessionId: string): Promise<SessionInfo | null>;
  getUserSessions(
    userId: string,
    currentFamily?: string,
  ): Promise<SessionInfo[]>;
  updateSessionActivity(sessionId: string): Promise<void>;
  invalidateSession(sessionId: string): Promise<void>;
  invalidateAllUserSessions(userId: string): Promise<void>;
  isSessionValid(sessionId: string): Promise<boolean>;
}

export interface SessionMetadata {
  deviceInfo?: string;
  ipAddress?: string;
  userAgent?: string;
}

// ============================================
// ROLE & PERMISSION TYPES
// ============================================
export interface RoleWithPermissions {
  id: string;
  name: string;
  description: string | null;
  permissions: string[];
}

export interface UserPermissions {
  roles: string[];
  permissions: string[];
}
