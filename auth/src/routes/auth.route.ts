import { Router, RequestHandler } from "express";
import { authController } from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validation.middleware";
import {
  loginLimiter,
  signupLimiter,
  passwordResetLimiter,
  authLimiter,
} from "../middleware/rateLimiter.middleware";
import {
  signupSchema,
  loginSchema,
  refreshTokenSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleAuthSchema,
  verifyEmailSchema,
  resendVerificationSchema,
} from "../validators/auth.validator";

// ============================================
// AUTH ROUTES
// ============================================
const router = Router();

// Fix typing mismatch between custom middleware and express RequestHandler
const requireAuthMiddleware: RequestHandler = requireAuth as unknown as RequestHandler;

// Public routes
router.post(
  "/signup",
  signupLimiter,
  validateBody(signupSchema),
  authController.signup,
);

router.post(
  "/login",
  loginLimiter,
  validateBody(loginSchema),
  authController.login,
);

router.post(
  "/refresh",
  authLimiter,
  validateBody(refreshTokenSchema),
  authController.refresh,
);

router.post(
  "/forgot-password",
  passwordResetLimiter,
  validateBody(forgotPasswordSchema),
  authController.forgotPassword,
);

router.post(
  "/reset-password",
  authLimiter,
  validateBody(resetPasswordSchema),
  authController.resetPassword,
);

router.post(
  "/google",
  authLimiter,
  validateBody(googleAuthSchema),
  authController.googleAuth,
);

router.post(
  "/verify-email",
  authLimiter,
  validateBody(verifyEmailSchema),
  authController.verifyEmail,
);

router.post(
  "/resend-verification",
  authLimiter,
  validateBody(resendVerificationSchema),
  authController.resendVerification,
);

// Protected routes (require authentication)
router.post("/logout", requireAuthMiddleware, authController.logout);

router.post("/logout-all", requireAuthMiddleware, authController.logoutAll);

router.get("/me", requireAuthMiddleware, authController.me);

router.post(
  "/change-password",
  requireAuthMiddleware,
  validateBody(changePasswordSchema),
  authController.changePassword,
);

export default router;
