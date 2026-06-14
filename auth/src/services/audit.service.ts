import { AuditRepository } from "../repositories/audit.repository";
import { AuditLogData } from "../types";
import {  AUDIT_ACTIONS } from "../contants/index";
import { logger, logSecurityEvent } from "../utils/logger";

// ============================================
// AUDIT SERVICE
// ============================================
export class AuditService {
  private auditRepository: AuditRepository;

  constructor() {
    this.auditRepository = new AuditRepository();
  }

  // ----------------------------------------
  // LOG SECURITY EVENTS
  // ----------------------------------------
  async logLoginSuccess(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.LOGIN_SUCCESS,
      entityType: "User",
      entityId: userId,
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(AUDIT_ACTIONS.LOGIN_SUCCESS, userId, true, { ipAddress });
  }

  async logLoginFailure(
    email: string,
    reason: string,
    ipAddress?: string,
    userAgent?: string,
    userId?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.LOGIN_FAILURE,
      entityType: "User",
      details: { email, reason },
      ipAddress,
      userAgent,
      success: false,
    });
    logSecurityEvent(AUDIT_ACTIONS.LOGIN_FAILURE, userId, false, {
      email,
      reason,
      ipAddress,
    });
  }

  async logLogout(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.LOGOUT,
      entityType: "User",
      entityId: userId,
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(AUDIT_ACTIONS.LOGOUT, userId, true, { ipAddress });
  }

  async logLogoutAll(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.LOGOUT_ALL,
      entityType: "User",
      entityId: userId,
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(AUDIT_ACTIONS.LOGOUT_ALL, userId, true, { ipAddress });
  }

  async logTokenRefresh(
    userId: string,
    familyId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.TOKEN_REFRESH,
      entityType: "RefreshToken",
      details: { familyId },
      ipAddress,
      userAgent,
      success: true,
    });
  }

  async logTokenReuseDetected(
    userId: string,
    familyId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.TOKEN_REUSE_DETECTED,
      entityType: "RefreshToken",
      details: { familyId },
      ipAddress,
      userAgent,
      success: false,
    });
    logSecurityEvent(AUDIT_ACTIONS.TOKEN_REUSE_DETECTED, userId, false, {
      familyId,
      ipAddress,
    });
  }

  async logPasswordChange(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.PASSWORD_CHANGE,
      entityType: "User",
      entityId: userId,
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(AUDIT_ACTIONS.PASSWORD_CHANGE, userId, true, {
      ipAddress,
    });
  }

  async logPasswordResetRequest(
    email: string,
    userId?: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.PASSWORD_RESET_REQUEST,
      entityType: "User",
      details: { email },
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(AUDIT_ACTIONS.PASSWORD_RESET_REQUEST, userId, true, {
      email,
      ipAddress,
    });
  }

  async logPasswordResetSuccess(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.PASSWORD_RESET_SUCCESS,
      entityType: "User",
      entityId: userId,
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(AUDIT_ACTIONS.PASSWORD_RESET_SUCCESS, userId, true, {
      ipAddress,
    });
  }

  async logSignup(
    userId: string,
    email: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.SIGNUP,
      entityType: "User",
      entityId: userId,
      details: { email },
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(AUDIT_ACTIONS.SIGNUP, userId, true, { email, ipAddress });
  }

  async logGoogleLogin(
    userId: string,
    isNewUser: boolean,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    const action = isNewUser
      ? AUDIT_ACTIONS.GOOGLE_SIGNUP
      : AUDIT_ACTIONS.GOOGLE_LOGIN;
    await this.createAuditLog({
      userId,
      action,
      entityType: "User",
      entityId: userId,
      details: { isNewUser },
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(action, userId, true, { isNewUser, ipAddress });
  }

  async logAccountLocked(
    userId: string,
    reason: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.ACCOUNT_LOCKED,
      entityType: "User",
      entityId: userId,
      details: { reason },
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(AUDIT_ACTIONS.ACCOUNT_LOCKED, userId, true, {
      reason,
      ipAddress,
    });
  }

  async logAccountUnlocked(
    userId: string,
    unlockedBy: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.ACCOUNT_UNLOCKED,
      entityType: "User",
      entityId: userId,
      details: { unlockedBy },
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(AUDIT_ACTIONS.ACCOUNT_UNLOCKED, userId, true, {
      unlockedBy,
      ipAddress,
    });
  }

  async logEmailVerified(
    userId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    await this.createAuditLog({
      userId,
      action: AUDIT_ACTIONS.EMAIL_VERIFIED,
      entityType: "User",
      entityId: userId,
      ipAddress,
      userAgent,
      success: true,
    });
    logSecurityEvent(AUDIT_ACTIONS.EMAIL_VERIFIED, userId, true, { ipAddress });
  }

  // ----------------------------------------
  // HELPER METHODS
  // ----------------------------------------
  private async createAuditLog(data: AuditLogData): Promise<void> {
    try {
      await this.auditRepository.create(data);
    } catch (error) {
      // Log error but don't throw - audit logging should not break the flow
      logger.error("Failed to create audit log", { error, data });
    }
  }

  // ----------------------------------------
  // QUERY METHODS
  // ----------------------------------------
  async getUserAuditLogs(userId: string, page: number = 1, limit: number = 50) {
    return this.auditRepository.findByUserId(userId, { page, limit });
  }

  async getSecurityEvents(options?: {
    page?: number;
    limit?: number;
    startDate?: Date;
    endDate?: Date;
  }) {
    return this.auditRepository.findSecurityEvents(options);
  }

  async getFailedLoginCount(
    ipAddress: string,
    minutes: number = 30,
  ): Promise<number> {
    const since = new Date(Date.now() - minutes * 60 * 1000);
    return this.auditRepository.findFailedLoginAttempts(ipAddress, since);
  }
}

export default AuditService;
