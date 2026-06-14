import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { logger } from "../utils/logger";
import { HEADERS } from "../contants/index";

// ============================================
// REQUEST ID MIDDLEWARE
// ============================================
export function requestId(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const existingId = req.headers[HEADERS.X_REQUEST_ID.toLowerCase()] as string;
  req.requestId = existingId || crypto.randomUUID();
  next();
}

// ============================================
// REQUEST LOGGER MIDDLEWARE
// ============================================
export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const startTime = Date.now();

  // Log request
  logger.http("Incoming request", {
    requestId: req.requestId,
    method: req.method,
    path: req.path,
    query: req.query,
    ip: getClientIp(req),
    userAgent: req.headers["user-agent"],
  });

  // Log response
  res.on("finish", () => {
    const duration = Date.now() - startTime;
    const logLevel = res.statusCode >= 400 ? "warn" : "http";

    logger[logLevel]("Request completed", {
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      contentLength: res.get("content-length"),
    });
  });

  next();
}

// ============================================
// GET CLIENT IP
// ============================================
export function getClientIp(req: Request): string {
  const forwardedFor = req.headers[HEADERS.X_FORWARDED_FOR.toLowerCase()];
  const realIp = req.headers[HEADERS.X_REAL_IP.toLowerCase()];

  if (typeof forwardedFor === "string") {
    return forwardedFor.split(",")[0].trim();
  }

  if (typeof realIp === "string") {
    return realIp;
  }

  return req.ip || req.socket.remoteAddress || "unknown";
}

// ============================================
// GET USER AGENT
// ============================================
export function getUserAgent(req: Request): string {
  return req.headers["user-agent"] || "unknown";
}

// ============================================
// SECURITY HEADERS LOGGER
// ============================================
export function securityLogger(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.on("finish", () => {
    // Log security-relevant events
    if (req.path.includes("/auth/")) {
      logger.info("Security event", {
        requestId: req.requestId,
        action: `${req.method} ${req.path}`,
        ip: getClientIp(req),
        userAgent: getUserAgent(req),
        statusCode: res.statusCode,
        userId: (req as { user?: { id: string } }).user?.id,
      });
    }
  });

  next();
}

export default {
  requestId,
  requestLogger,
  getClientIp,
  getUserAgent,
  securityLogger,
};
