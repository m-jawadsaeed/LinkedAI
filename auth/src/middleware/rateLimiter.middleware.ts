import rateLimit from "express-rate-limit";
import { Request, Response } from "express";
import { config } from "../config/index";
import { HTTP_STATUS, ERROR_CODES } from "../contants/index";
import { ApiResponse } from "../types/index";

// ============================================
// RATE LIMIT ERROR RESPONSE
// ============================================
function rateLimitResponse(_req: Request, res: Response): void {
  const response: ApiResponse = {
    success: false,
    message: "Too many requests, please try again later",
    meta: {
      timestamp: new Date().toISOString(),
      code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
    },
  };
  res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json(response);
}

// ============================================
// GENERAL RATE LIMITER
// ============================================
export const generalLimiter = rateLimit({
  windowMs: config.security.rateLimitWindowMs,
  max: config.security.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitResponse,
  keyGenerator: (req: Request) => {
    return req.ip || (req.headers["x-forwarded-for"] as string) || "unknown";
  },
});

// ============================================
// AUTH RATE LIMITER (Stricter)
// ============================================
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitResponse,
  keyGenerator: (req: Request) => {
    return req.ip || (req.headers["x-forwarded-for"] as string) || "unknown";
  },
  skipSuccessfulRequests: true, // Only count failed requests
});

// ============================================
// LOGIN RATE LIMITER (Very Strict)
// ============================================
export const loginLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 failed attempts per hour
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    const response: ApiResponse = {
      success: false,
      message: "Too many login attempts, please try again in an hour",
      meta: {
        timestamp: new Date().toISOString(),
        code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      },
    };
    res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json(response);
  },
  keyGenerator: (req: Request) => {
    // Use IP + email for more granular limiting
    const email = req.body?.email || "";
    const ip =
      req.ip || (req.headers["x-forwarded-for"] as string) || "unknown";
    return `${ip}:${email}`;
  },
  skipSuccessfulRequests: true,
});

// ============================================
// PASSWORD RESET RATE LIMITER
// ============================================
export const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 attempts per hour
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    const response: ApiResponse = {
      success: false,
      message: "Too many password reset attempts, please try again later",
      meta: {
        timestamp: new Date().toISOString(),
        code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      },
    };
    res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json(response);
  },
  keyGenerator: (req: Request) => {
    const email = req.body?.email || "";
    const ip =
      req.ip || (req.headers["x-forwarded-for"] as string) || "unknown";
    return `password-reset:${ip}:${email}`;
  },
});

// ============================================
// SIGNUP RATE LIMITER
// ============================================
export const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 signups per hour per IP
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    const response: ApiResponse = {
      success: false,
      message: "Too many signup attempts, please try again later",
      meta: {
        timestamp: new Date().toISOString(),
        code: ERROR_CODES.RATE_LIMIT_EXCEEDED,
      },
    };
    res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json(response);
  },
  keyGenerator: (req: Request) => {
    return `signup:${req.ip || "unknown"}`;
  },
});

export default {
  generalLimiter,
  authLimiter,
  loginLimiter,
  passwordResetLimiter,
  signupLimiter,
};
