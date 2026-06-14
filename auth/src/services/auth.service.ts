import { User } from "@prisma/client";
import { prisma } from "../config/database";
import {
  UserRepository,
  PasswordResetRepository,
} from "../repositories";
import { TokenService } from "./token.service";
import { AuditService } from "./audit.service";
import { RedisService } from "./redis.service";
import { OAuthService } from "./oauth.service";
import { EmailService } from "./email.service";
import {
  hashPassword,
  verifyPassword,
  generateSecureToken,
  generateTokenHash,
  validatePasswordStrength,
} from "../utils/password";
import {
  SafeUser,
  TokenPair,
  SignupData,
  LoginCredentials,
  ChangePasswordData,
  ResetPasswordData,
  GoogleAuthData,
} from "../types";
import { AuthResult } from "../interfaces/auth.interface";
import {
  InvalidCredentialsError,
  UserAlreadyExistsError,
  UserNotFoundError,
  UserLockedError,
  UserInactiveError,
  WeakPasswordError,
  PasswordResetError,
  InvalidPasswordError,
} from "../errors";
import { SECURITY, ROLES, TIME } from "../contants/index";
import { logger } from "../utils/logger";

// ============================================
// AUTH SERVICE
// ============================================
export class AuthService {
  private userRepository: UserRepository;
  private passwordResetRepository: PasswordResetRepository;
  private tokenService: TokenService;
  private auditService: AuditService;
  private redisService: RedisService;
  private oauthService: OAuthService;
  private emailService: EmailService;

  constructor() {
    this.userRepository = new UserRepository();
    this.passwordResetRepository = new PasswordResetRepository();
    this.tokenService = new TokenService();
    this.auditService = new AuditService();
    this.redisService = new RedisService();
    this.oauthService = new OAuthService();
    this.emailService = new EmailService();
  }

  // ----------------------------------------
  // SIGNUP
  // ----------------------------------------
  async signup(
    data: SignupData,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResult> {
    // Validate password strength
    const passwordValidation = validatePasswordStrength(data.password);
    if (!passwordValidation.isValid) {
      throw new WeakPasswordError(passwordValidation.errors.join(", "));
    }

    // Check if user exists
    const existingUser = await this.userRepository.findByEmail(data.email);
    if (existingUser) {
      throw new UserAlreadyExistsError("A user with this email already exists");
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    // Create user with transaction
    const user = await prisma.$transaction(async (tx) => {
      // Create user
      const newUser = await tx.user.create({
        data: {
          email: data.email.toLowerCase(),
          passwordHash,
          firstName: data.firstName,
          lastName: data.lastName,
          isEmailVerified: false,
        },
      });

      // Assign default role
      const userRole = await tx.role.findUnique({
        where: { name: ROLES.USER },
      });

      if (userRole) {
        await tx.userRole.create({
          data: {
            userId: newUser.id,
            roleId: userRole.id,
          },
        });
      }

      return newUser;
    });

    // Generate tokens
    const tokens = await this.tokenService.generateTokenPair(user, undefined, {
      ipAddress,
      userAgent,
    });

    // Log signup
    await this.auditService.logSignup(
      user.id,
      user.email,
      ipAddress,
      userAgent,
    );

    // Send verification email (async, don't wait)
    this.sendVerificationEmail(user.email).catch((err) => {
      logger.error("Failed to send verification email", {
        error: err,
        email: user.email,
      });
    });

    return {
      user: this.sanitizeUser(user),
      tokens: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      },
    };
  }

  // ----------------------------------------
  // LOGIN
  // ----------------------------------------
  async login(
    credentials: LoginCredentials,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResult> {
    const { email, password } = credentials;

    // Find user
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      await this.auditService.logLoginFailure(
        email,
        "User not found",
        ipAddress,
        userAgent,
      );
      throw new InvalidCredentialsError();
    }

    // Check if account is locked
    if (user.isLocked) {
      await this.auditService.logLoginFailure(
        email,
        "Account locked",
        ipAddress,
        userAgent,
        user.id,
      );
      throw new UserLockedError(
        `Account is locked: ${user.lockReason || "Too many failed attempts"}`,
      );
    }

    // Check if account is active
    if (!user.isActive) {
      await this.auditService.logLoginFailure(
        email,
        "Account inactive",
        ipAddress,
        userAgent,
        user.id,
      );
      throw new UserInactiveError();
    }

    // Check if user has password (might be OAuth-only user)
    if (!user.passwordHash) {
      await this.auditService.logLoginFailure(
        email,
        "No password set",
        ipAddress,
        userAgent,
        user.id,
      );
      throw new InvalidCredentialsError(
        "Please use Google sign-in for this account",
      );
    }

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      // Increment failed login attempts
      const updatedUser =
        await this.userRepository.incrementFailedLoginAttempts(user.id);

      // Check if should lock account
      if (updatedUser.failedLoginAttempts >= SECURITY.MAX_LOGIN_ATTEMPTS) {
        await this.userRepository.lockAccount(
          user.id,
          "Too many failed login attempts",
        );
        await this.auditService.logAccountLocked(
          user.id,
          "Too many failed login attempts",
          ipAddress,
          userAgent,
        );
      }

      await this.auditService.logLoginFailure(
        email,
        "Invalid password",
        ipAddress,
        userAgent,
        user.id,
      );
      throw new InvalidCredentialsError();
    }

    // Reset failed login attempts and update last login
    await this.userRepository.updateLastLogin(user.id, ipAddress || "unknown");

    // Generate tokens
    const tokens = await this.tokenService.generateTokenPair(user, undefined, {
      ipAddress,
      userAgent,
    });

    // Log successful login
    await this.auditService.logLoginSuccess(user.id, ipAddress, userAgent);

    return {
      user: this.sanitizeUser(user),
      tokens: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      },
    };
  }

  // ----------------------------------------
  // LOGOUT
  // ----------------------------------------
  async logout(
    refreshToken: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.tokenService.revokeToken(refreshToken);
    await this.auditService.logLogout(userId, ipAddress, userAgent);
  }

  // ----------------------------------------
  // LOGOUT ALL DEVICES
  // ----------------------------------------
  async logoutAll(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.tokenService.revokeAllUserTokens(userId, "Logout all devices");
    await this.auditService.logLogoutAll(userId, ipAddress, userAgent);
  }

  // ----------------------------------------
  // REFRESH TOKENS
  // ----------------------------------------
  async refreshTokens(
    refreshToken: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<TokenPair> {
    const tokens = await this.tokenService.refreshTokens(refreshToken, {
      ipAddress,
      userAgent,
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  // ----------------------------------------
  // GET CURRENT USER
  // ----------------------------------------
  async getCurrentUser(userId: string): Promise<SafeUser | null> {
    const user = await this.userRepository.findById(userId);
    if (!user) return null;
    return this.sanitizeUser(user);
  }

  // ----------------------------------------
  // CHANGE PASSWORD
  // ----------------------------------------
  async changePassword(
    userId: string,
    data: ChangePasswordData,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    if (!user.passwordHash) {
      throw new InvalidPasswordError("No password set for this account");
    }

    // Verify current password
    const isPasswordValid = await verifyPassword(
      data.currentPassword,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new InvalidPasswordError("Current password is incorrect");
    }

    // Validate new password strength
    const passwordValidation = validatePasswordStrength(data.newPassword);
    if (!passwordValidation.isValid) {
      throw new WeakPasswordError(passwordValidation.errors.join(", "));
    }

    // Hash new password
    const newPasswordHash = await hashPassword(data.newPassword);

    // Update password
    await this.userRepository.updatePassword(userId, newPasswordHash);

    // Revoke all existing tokens (force re-login)
    await this.tokenService.revokeAllUserTokens(userId, "Password changed");

    // Log password change
    await this.auditService.logPasswordChange(userId, ipAddress, userAgent);
  }

  // ----------------------------------------
  // FORGOT PASSWORD
  // ----------------------------------------
  async forgotPassword(
    email: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    const user = await this.userRepository.findByEmail(email);

    // Always return success to prevent email enumeration
    if (!user) {
      logger.info("Forgot password requested for non-existent email", {
        email,
      });
      return;
    }

    // Generate reset token
    const resetToken = generateSecureToken();
    const tokenHash = generateTokenHash(resetToken);
    const expiresAt = new Date(Date.now() + TIME.HOUR * 1000); // 1 hour

    // Store in database
    await this.passwordResetRepository.create(user.id, tokenHash, expiresAt);

    // Store in Redis for faster lookup
    await this.redisService.storePasswordResetToken(
      user.id,
      tokenHash,
      TIME.HOUR,
    );

    // Log password reset request
    await this.auditService.logPasswordResetRequest(
      email,
      user.id,
      ipAddress,
      userAgent,
    );

    // Send email
    await this.emailService.sendPasswordResetEmail(email, resetToken);
  }

  // ----------------------------------------
  // RESET PASSWORD
  // ----------------------------------------
  async resetPassword(
    data: ResetPasswordData,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    const tokenHash = generateTokenHash(data.token);

    // Find valid reset token
    const resetRecord =
      await this.passwordResetRepository.findValidByTokenHash(tokenHash);
    if (!resetRecord) {
      throw new PasswordResetError("Invalid or expired reset token");
    }

    // Validate new password strength
    const passwordValidation = validatePasswordStrength(data.newPassword);
    if (!passwordValidation.isValid) {
      throw new WeakPasswordError(passwordValidation.errors.join(", "));
    }

    // Hash new password
    const newPasswordHash = await hashPassword(data.newPassword);

    // Update password and mark token as used in transaction
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: resetRecord.userId },
        data: {
          passwordHash: newPasswordHash,
          passwordChangedAt: new Date(),
        },
      });

      await tx.passwordReset.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      });
    });

    // Invalidate token in Redis
    await this.redisService.invalidatePasswordResetToken(tokenHash);

    // Revoke all existing tokens
    await this.tokenService.revokeAllUserTokens(
      resetRecord.userId,
      "Password reset",
    );

    // Log password reset success
    await this.auditService.logPasswordResetSuccess(
      resetRecord.userId,
      ipAddress,
      userAgent,
    );
  }

  // ----------------------------------------
  // GOOGLE AUTH
  // ----------------------------------------
  async googleAuth(
    data: GoogleAuthData,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResult> {
    const { user, isNewUser } = await this.oauthService.handleGoogleAuth(
      data.idToken,
    );

    // Generate tokens
    const tokens = await this.tokenService.generateTokenPair(user, undefined, {
      ipAddress,
      userAgent,
    });

    // Update last login
    await this.userRepository.updateLastLogin(user.id, ipAddress || "unknown");

    // Log Google auth
    await this.auditService.logGoogleLogin(
      user.id,
      isNewUser,
      ipAddress,
      userAgent,
    );

    return {
      user: this.sanitizeUser(user),
      tokens: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      },
      isNewUser,
    };
  }

  // ----------------------------------------
  // EMAIL VERIFICATION
  // ----------------------------------------
  async sendVerificationEmail(email: string): Promise<void> {
    const verificationToken = generateSecureToken();
    const tokenHash = generateTokenHash(verificationToken);

    // Store in Redis
    await this.redisService.storeEmailVerificationToken(
      email,
      tokenHash,
      TIME.DAY,
    );

    // Send email
    await this.emailService.sendVerificationEmail(email, verificationToken);
  }

  async verifyEmail(
    token: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    const tokenHash = generateTokenHash(token);
    const email =
      await this.redisService.getEmailFromVerificationToken(tokenHash);

    if (!email) {
      throw new Error("Invalid or expired verification token");
    }

    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new UserNotFoundError();
    }

    // Verify email
    await this.userRepository.verifyEmail(user.id);

    // Invalidate token
    await this.redisService.invalidateEmailVerificationToken(tokenHash);

    // Log email verification
    await this.auditService.logEmailVerified(user.id, ipAddress, userAgent);
  }

  // ----------------------------------------
  // HELPER METHODS
  // ----------------------------------------
  private sanitizeUser(user: User): SafeUser {
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }
}

export default AuthService;
