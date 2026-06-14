import { Request, Response } from "express";
import {AuthService}  from "../services/auth.service";
import { asyncWrapper } from "../middleware/asyncWrapper.middleware";
import {
  getClientIp,
  getUserAgent,
} from "../middleware/requestLogger.middleware";
import { sendSuccess, sendCreated } from "../utils/response";
import { AuthenticatedRequest } from "../types";
import {
  SignupInput,
  LoginInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  GoogleAuthInput,
  RefreshTokenInput,
  VerifyEmailInput,
} from "../validators/auth.validator";
import { COOKIES, TIME } from "../contants/index";
import { config } from "../config";

// ============================================
// AUTH CONTROLLER
// ============================================
class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  // ----------------------------------------
  // SIGNUP
  // ----------------------------------------
  signup = asyncWrapper(async (req: Request, res: Response) => {
    const data = req.body as SignupInput;
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    const result = await this.authService.signup(data, ipAddress, userAgent);

    // Set cookies
    this.setAuthCookies(
      res,
      result.tokens.accessToken,
      result.tokens.refreshToken,
    );

    sendCreated(
      res,
      {
        user: result.user,
        tokens: result.tokens,
      },
      "Registration successful",
    );
  });

  // ----------------------------------------
  // LOGIN
  // ----------------------------------------
  login = asyncWrapper(async (req: Request, res: Response) => {
    const credentials = req.body as LoginInput;
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    const result = await this.authService.login(
      credentials,
      ipAddress,
      userAgent,
    );

    // Set cookies
    this.setAuthCookies(
      res,
      result.tokens.accessToken,
      result.tokens.refreshToken,
    );

    sendSuccess(
      res,
      {
        user: result.user,
        tokens: result.tokens,
      },
      "Login successful",
    );
  });

  // ----------------------------------------
  // LOGOUT
  // ----------------------------------------
  logout = asyncWrapper(async (req: Request, res: Response) => {
    const authReq = req as AuthenticatedRequest;
    const refreshToken =
      req.body.refreshToken || req.cookies[COOKIES.REFRESH_TOKEN];
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    if (refreshToken) {
      await this.authService.logout(
        refreshToken,
        authReq.user.id,
        ipAddress,
        userAgent,
      );
    }

    // Clear cookies
    this.clearAuthCookies(res);

    sendSuccess(res, null, "Logout successful");
  });

  // ----------------------------------------
  // LOGOUT ALL DEVICES
  // ----------------------------------------
  logoutAll = asyncWrapper(async (req: Request, res: Response) => {
    const authReq = req as AuthenticatedRequest;
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    await this.authService.logoutAll(authReq.user.id, ipAddress, userAgent);

    // Clear cookies
    this.clearAuthCookies(res);

    sendSuccess(res, null, "Logged out from all devices");
  });

  // ----------------------------------------
  // REFRESH TOKENS
  // ----------------------------------------
  refresh = asyncWrapper(async (req: Request, res: Response) => {
    const { refreshToken: bodyToken } = req.body as RefreshTokenInput;
    const refreshToken = bodyToken || req.cookies[COOKIES.REFRESH_TOKEN];
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    if (!refreshToken) {
      res.status(400).json({
        success: false,
        message: "Refresh token is required",
      });
      return;
    }

    const tokens = await this.authService.refreshTokens(
      refreshToken,
      ipAddress,
      userAgent,
    );

    // Update cookies
    this.setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    sendSuccess(res, { tokens }, "Tokens refreshed");
  });

  // ----------------------------------------
  // GET CURRENT USER
  // ----------------------------------------
  me = asyncWrapper(async (req: Request, res: Response) => {
    const authReq = req as AuthenticatedRequest;
    const user = await this.authService.getCurrentUser(authReq.user.id);

    sendSuccess(res, { user }, "User retrieved");
  });

  // ----------------------------------------
  // CHANGE PASSWORD
  // ----------------------------------------
  changePassword = asyncWrapper(async (req: Request, res: Response) => {
    const authReq = req as AuthenticatedRequest;
    const data = req.body as ChangePasswordInput;
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    await this.authService.changePassword(
      authReq.user.id,
      data,
      ipAddress,
      userAgent,
    );

    // Clear cookies (user needs to log in again)
    this.clearAuthCookies(res);

    sendSuccess(
      res,
      null,
      "Password changed successfully. Please log in again.",
    );
  });

  // ----------------------------------------
  // FORGOT PASSWORD
  // ----------------------------------------
  forgotPassword = asyncWrapper(async (req: Request, res: Response) => {
    const { email } = req.body as ForgotPasswordInput;
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    await this.authService.forgotPassword(email, ipAddress, userAgent);

    // Always return success to prevent email enumeration
    sendSuccess(
      res,
      null,
      "If the email exists, a password reset link will be sent",
    );
  });

  // ----------------------------------------
  // RESET PASSWORD
  // ----------------------------------------
  resetPassword = asyncWrapper(async (req: Request, res: Response) => {
    const data = req.body as ResetPasswordInput;
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    await this.authService.resetPassword(data, ipAddress, userAgent);

    sendSuccess(
      res,
      null,
      "Password reset successful. Please log in with your new password.",
    );
  });

  // ----------------------------------------
  // GOOGLE AUTH
  // ----------------------------------------
  googleAuth = asyncWrapper(async (req: Request, res: Response) => {
    const data = req.body as GoogleAuthInput;
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    const result = await this.authService.googleAuth(
      data,
      ipAddress,
      userAgent,
    );

    // Set cookies
    this.setAuthCookies(
      res,
      result.tokens.accessToken,
      result.tokens.refreshToken,
    );

    sendSuccess(
      res,
      {
        user: result.user,
        tokens: result.tokens,
        isNewUser: result.isNewUser,
      },
      result.isNewUser ? "Account created successfully" : "Login successful",
    );
  });

  // ----------------------------------------
  // VERIFY EMAIL
  // ----------------------------------------
  verifyEmail = asyncWrapper(async (req: Request, res: Response) => {
    const { token } = req.body as VerifyEmailInput;
    const ipAddress = getClientIp(req);
    const userAgent = getUserAgent(req);

    await this.authService.verifyEmail(token, ipAddress, userAgent);

    sendSuccess(res, null, "Email verified successfully");
  });

  // ----------------------------------------
  // RESEND VERIFICATION EMAIL
  // ----------------------------------------
  resendVerification = asyncWrapper(async (req: Request, res: Response) => {
    const { email } = req.body as ForgotPasswordInput;

    await this.authService.sendVerificationEmail(email);

    sendSuccess(res, null, "Verification email sent");
  });

  // ----------------------------------------
  // COOKIE HELPERS
  // ----------------------------------------
  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    const cookieOptions = {
      httpOnly: true,
      secure: config.cookie.secure,
      sameSite: config.cookie.sameSite,
      domain:
        config.cookie.domain !== "localhost" ? config.cookie.domain : undefined,
    };

    res.cookie(COOKIES.ACCESS_TOKEN, accessToken, {
      ...cookieOptions,
      maxAge: TIME.MINUTE * 15 * 1000, // 15 minutes
    });

    res.cookie(COOKIES.REFRESH_TOKEN, refreshToken, {
      ...cookieOptions,
      maxAge: TIME.WEEK * 1000, // 7 days
      path: "/api/v1/auth", // Only send refresh token to auth routes
    });
  }

  private clearAuthCookies(res: Response): void {
    const cookieOptions = {
      httpOnly: true,
      secure: config.cookie.secure,
      sameSite: config.cookie.sameSite,
      domain:
        config.cookie.domain !== "localhost" ? config.cookie.domain : undefined,
    };

    res.clearCookie(COOKIES.ACCESS_TOKEN, cookieOptions);
    res.clearCookie(COOKIES.REFRESH_TOKEN, {
      ...cookieOptions,
      path: "/api/v1/auth",
    });
  }
}

export const authController = new AuthController();
export default authController;
