import { Request, Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../types/index";
import { ForbiddenError, AuthenticationError } from "../errors/AppError";
import { RoleName, PermissionName } from "../contants/index";

// ============================================
// REQUIRE ROLE MIDDLEWARE
// ============================================
export function requireRole(...allowedRoles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;

    if (!authReq.user) {
      return next(new AuthenticationError("Authentication required"));
    }

    const userRoles = authReq.user.roles;
    const hasRole = allowedRoles.some((role) => userRoles.includes(role));

    if (!hasRole) {
      return next(
        new ForbiddenError(
          `Requires one of the following roles: ${allowedRoles.join(", ")}`,
        ),
      );
    }

    next();
  };
}

// ============================================
// REQUIRE PERMISSION MIDDLEWARE
// ============================================
export function requirePermission(...requiredPermissions: PermissionName[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;

    if (!authReq.user) {
      return next(new AuthenticationError("Authentication required"));
    }

    const userPermissions = authReq.user.permissions;
    const hasPermission = requiredPermissions.every((perm) =>
      userPermissions.includes(perm),
    );

    if (!hasPermission) {
      return next(
        new ForbiddenError(
          `Missing required permissions: ${requiredPermissions.join(", ")}`,
        ),
      );
    }

    next();
  };
}

// ============================================
// REQUIRE ANY PERMISSION MIDDLEWARE
// ============================================
export function requireAnyPermission(...permissions: PermissionName[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;

    if (!authReq.user) {
      return next(new AuthenticationError("Authentication required"));
    }

    const userPermissions = authReq.user.permissions;
    const hasPermission = permissions.some((perm) =>
      userPermissions.includes(perm),
    );

    if (!hasPermission) {
      return next(
        new ForbiddenError(
          `Requires one of the following permissions: ${permissions.join(", ")}`,
        ),
      );
    }

    next();
  };
}

// ============================================
// REQUIRE ADMIN MIDDLEWARE
// ============================================
export function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const authReq = req as AuthenticatedRequest;

  if (!authReq.user) {
    return next(new AuthenticationError("Authentication required"));
  }

  if (!authReq.user.roles.includes("ADMIN")) {
    return next(new ForbiddenError("Admin access required"));
  }

  next();
}

// ============================================
// REQUIRE OWNER OR ADMIN MIDDLEWARE
// ============================================
export function requireOwnerOrAdmin(userIdParam: string = "userId") {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authReq = req as AuthenticatedRequest;

    if (!authReq.user) {
      return next(new AuthenticationError("Authentication required"));
    }

    const targetUserId = req.params[userIdParam];
    const isOwner = authReq.user.id === targetUserId;
    const isAdmin = authReq.user.roles.includes("ADMIN");

    if (!isOwner && !isAdmin) {
      return next(new ForbiddenError("Access denied"));
    }

    next();
  };
}

// ============================================
// REQUIRE VERIFIED EMAIL MIDDLEWARE
// ============================================
export function requireVerifiedEmail(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const authReq = req as AuthenticatedRequest;

  if (!authReq.user) {
    return next(new AuthenticationError("Authentication required"));
  }

  if (!authReq.user.isEmailVerified) {
    return next(new ForbiddenError("Email verification required"));
  }

  next();
}

export default {
  requireRole,
  requirePermission,
  requireAnyPermission,
  requireAdmin,
  requireOwnerOrAdmin,
  requireVerifiedEmail,
};
