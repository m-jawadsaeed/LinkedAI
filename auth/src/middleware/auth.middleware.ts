import { Request, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt";
import { UserPayload, AuthenticatedRequest } from "../types/index";
import { AuthenticationError, InvalidTokenError } from "../errors/AppError";
import { COOKIES, HEADERS } from "../contants/index";
import { RedisService } from "../services/redis.service";
import { UserRepository } from "../repositories/user.repository";
import { logger } from "../utils/logger";

// ============================================
// EXTRACT TOKEN FROM REQUEST
// ============================================
function extractToken(req: Request): string | null {
  // Try Authorization header first
  const authHeader = req.headers[HEADERS.AUTHORIZATION.toLowerCase()];
  if (authHeader && typeof authHeader === "string") {
    const parts = authHeader.split(" ");
    if (parts.length === 2 && parts[0].toLowerCase() === "bearer") {
      return parts[1];
    }
  }

  // Try cookie
  if (req.cookies && req.cookies[COOKIES.ACCESS_TOKEN]) {
    return req.cookies[COOKIES.ACCESS_TOKEN];
  }

  return null;
}

// ============================================
// REQUIRE AUTH MIDDLEWARE
// ============================================
export async function requireAuth(
  req: Request,
  // res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractToken(req);

    if (!token) {
      throw new AuthenticationError("No token provided");
    }

    // Check if token is blacklisted
    const redisService = new RedisService();
    const isBlacklisted = await redisService.isTokenBlacklisted(token);
    if (isBlacklisted) {
      throw new InvalidTokenError("Token has been revoked");
    }

    // Verify token
    const payload = verifyAccessToken(token);

    // Get user with roles
    const userRepository = new UserRepository();
    const userWithRoles = await userRepository.findByIdWithRoles(payload.sub);

    if (!userWithRoles) {
      throw new AuthenticationError("User not found");
    }

    if (!userWithRoles.isActive) {
      throw new AuthenticationError("Account is inactive");
    }

    if (userWithRoles.isLocked) {
      throw new AuthenticationError("Account is locked");
    }

    // Build user payload
    const roles = userWithRoles.userRoles.map((ur) => ur.role.name);
    const permissions = userWithRoles.userRoles.flatMap((ur) =>
      ur.role.rolePermissions.map((rp) => rp.permission.name),
    );

    const userPayload: UserPayload = {
      id: userWithRoles.id,
      email: userWithRoles.email,
      firstName: userWithRoles.firstName,
      lastName: userWithRoles.lastName,
      isEmailVerified: userWithRoles.isEmailVerified,
      isActive: userWithRoles.isActive,
      roles: [...new Set(roles)],
      permissions: [...new Set(permissions)],
    };

    // Attach user to request
    (req as AuthenticatedRequest).user = userPayload;

    next();
  } catch (error) {
    next(error);
  }
}

// ============================================
// OPTIONAL AUTH MIDDLEWARE
// ============================================
export async function optionalAuth(
  req: Request,
  // res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractToken(req);

    if (!token) {
      return next();
    }

    // Check if token is blacklisted
    const redisService = new RedisService();
    const isBlacklisted = await redisService.isTokenBlacklisted(token);
    if (isBlacklisted) {
      return next();
    }

    // Verify token
    const payload = verifyAccessToken(token);

    // Get user with roles
    const userRepository = new UserRepository();
    const userWithRoles = await userRepository.findByIdWithRoles(payload.sub);

    if (!userWithRoles || !userWithRoles.isActive || userWithRoles.isLocked) {
      return next();
    }

    // Build user payload
    const roles = userWithRoles.userRoles.map((ur) => ur.role.name);
    const permissions = userWithRoles.userRoles.flatMap((ur) =>
      ur.role.rolePermissions.map((rp) => rp.permission.name),
    );

    const userPayload: UserPayload = {
      id: userWithRoles.id,
      email: userWithRoles.email,
      firstName: userWithRoles.firstName,
      lastName: userWithRoles.lastName,
      isEmailVerified: userWithRoles.isEmailVerified,
      isActive: userWithRoles.isActive,
      roles: [...new Set(roles)],
      permissions: [...new Set(permissions)],
    };

    (req as AuthenticatedRequest).user = userPayload;
    next();
  } catch (error) {
    // Log but don't throw - this is optional auth
    logger.debug("Optional auth failed", { error: (error as Error).message });
    next();
  }
}

export default requireAuth;
