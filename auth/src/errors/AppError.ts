import {
  HTTP_STATUS,
  ERROR_CODES,
  ErrorCode,
  HttpStatusCode,
} from "../contants/index";

// ============================================
// BASE APPLICATION ERROR
// ============================================
export class AppError extends Error {
  public readonly statusCode: HttpStatusCode;
  public readonly code: ErrorCode;
  public readonly isOperational: boolean;
  public readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    statusCode: HttpStatusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    code: ErrorCode = ERROR_CODES.INTERNAL_ERROR,
    isOperational: boolean = true,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

// ============================================
// AUTHENTICATION ERRORS
// ============================================
export class AuthenticationError extends AppError {
  constructor(
    message: string = "Authentication failed",
    code: ErrorCode = ERROR_CODES.UNAUTHORIZED,
  ) {
    super(message, HTTP_STATUS.UNAUTHORIZED, code);
    Object.setPrototypeOf(this, AuthenticationError.prototype);
  }
}

export class InvalidCredentialsError extends AuthenticationError {
  constructor(message: string = "Invalid email or password") {
    super(message, ERROR_CODES.INVALID_CREDENTIALS);
    Object.setPrototypeOf(this, InvalidCredentialsError.prototype);
  }
}

export class InvalidTokenError extends AuthenticationError {
  constructor(message: string = "Invalid or expired token") {
    super(message, ERROR_CODES.INVALID_TOKEN);
    Object.setPrototypeOf(this, InvalidTokenError.prototype);
  }
}

export class TokenExpiredError extends AuthenticationError {
  constructor(message: string = "Token has expired") {
    super(message, ERROR_CODES.TOKEN_EXPIRED);
    Object.setPrototypeOf(this, TokenExpiredError.prototype);
  }
}

export class TokenRevokedError extends AuthenticationError {
  constructor(message: string = "Token has been revoked") {
    super(message, ERROR_CODES.TOKEN_REVOKED);
    Object.setPrototypeOf(this, TokenRevokedError.prototype);
  }
}

export class TokenReuseError extends AuthenticationError {
  constructor(
    message: string = "Token reuse detected - all sessions invalidated",
  ) {
    super(message, ERROR_CODES.TOKEN_REUSE_DETECTED);
    Object.setPrototypeOf(this, TokenReuseError.prototype);
  }
}

// ============================================
// AUTHORIZATION ERRORS
// ============================================
export class AuthorizationError extends AppError {
  constructor(
    message: string = "Access denied",
    code: ErrorCode = ERROR_CODES.FORBIDDEN,
  ) {
    super(message, HTTP_STATUS.FORBIDDEN, code);
    Object.setPrototypeOf(this, AuthorizationError.prototype);
  }
}

export class ForbiddenError extends AuthorizationError {
  constructor(
    message: string = "You do not have permission to perform this action",
  ) {
    super(message, ERROR_CODES.FORBIDDEN);
    Object.setPrototypeOf(this, ForbiddenError.prototype);
  }
}

// ============================================
// USER ERRORS
// ============================================
export class UserNotFoundError extends AppError {
  constructor(message: string = "User not found") {
    super(message, HTTP_STATUS.NOT_FOUND, ERROR_CODES.USER_NOT_FOUND);
    Object.setPrototypeOf(this, UserNotFoundError.prototype);
  }
}

export class UserAlreadyExistsError extends AppError {
  constructor(message: string = "User already exists") {
    super(message, HTTP_STATUS.CONFLICT, ERROR_CODES.USER_ALREADY_EXISTS);
    Object.setPrototypeOf(this, UserAlreadyExistsError.prototype);
  }
}

export class UserLockedError extends AppError {
  constructor(message: string = "Account is locked") {
    super(message, HTTP_STATUS.FORBIDDEN, ERROR_CODES.USER_LOCKED);
    Object.setPrototypeOf(this, UserLockedError.prototype);
  }
}

export class UserInactiveError extends AppError {
  constructor(message: string = "Account is inactive") {
    super(message, HTTP_STATUS.FORBIDDEN, ERROR_CODES.USER_INACTIVE);
    Object.setPrototypeOf(this, UserInactiveError.prototype);
  }
}

export class EmailNotVerifiedError extends AppError {
  constructor(message: string = "Email not verified") {
    super(message, HTTP_STATUS.FORBIDDEN, ERROR_CODES.EMAIL_NOT_VERIFIED);
    Object.setPrototypeOf(this, EmailNotVerifiedError.prototype);
  }
}

// ============================================
// PASSWORD ERRORS
// ============================================
export class InvalidPasswordError extends AppError {
  constructor(message: string = "Invalid password") {
    super(message, HTTP_STATUS.BAD_REQUEST, ERROR_CODES.INVALID_PASSWORD);
    Object.setPrototypeOf(this, InvalidPasswordError.prototype);
  }
}

export class WeakPasswordError extends AppError {
  constructor(message: string = "Password does not meet requirements") {
    super(message, HTTP_STATUS.BAD_REQUEST, ERROR_CODES.PASSWORD_TOO_WEAK);
    Object.setPrototypeOf(this, WeakPasswordError.prototype);
  }
}

export class PasswordResetError extends AppError {
  constructor(message: string = "Invalid or expired reset token") {
    super(message, HTTP_STATUS.BAD_REQUEST, ERROR_CODES.RESET_TOKEN_INVALID);
    Object.setPrototypeOf(this, PasswordResetError.prototype);
  }
}

// ============================================
// OAUTH ERRORS
// ============================================
export class OAuthError extends AppError {
  constructor(message: string = "OAuth authentication failed") {
    super(message, HTTP_STATUS.BAD_REQUEST, ERROR_CODES.OAUTH_ERROR);
    Object.setPrototypeOf(this, OAuthError.prototype);
  }
}

export class OAuthAccountLinkedError extends AppError {
  constructor(
    message: string = "OAuth account already linked to another user",
  ) {
    super(message, HTTP_STATUS.CONFLICT, ERROR_CODES.OAUTH_ACCOUNT_LINKED);
    Object.setPrototypeOf(this, OAuthAccountLinkedError.prototype);
  }
}

// ============================================
// VALIDATION ERRORS
// ============================================
export class ValidationError extends AppError {
  public readonly errors: Array<{ field: string; message: string }>;

  constructor(
    errors: Array<{ field: string; message: string }>,
    message: string = "Validation failed",
  ) {
    super(
      message,
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      ERROR_CODES.VALIDATION_ERROR,
    );
    this.errors = errors;
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

// ============================================
// RATE LIMIT ERROR
// ============================================
export class RateLimitError extends AppError {
  constructor(message: string = "Too many requests") {
    super(
      message,
      HTTP_STATUS.TOO_MANY_REQUESTS,
      ERROR_CODES.RATE_LIMIT_EXCEEDED,
    );
    Object.setPrototypeOf(this, RateLimitError.prototype);
  }
}

// ============================================
// SERVER ERRORS
// ============================================
export class DatabaseError extends AppError {
  constructor(message: string = "Database error occurred") {
    super(
      message,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      ERROR_CODES.DATABASE_ERROR,
      false,
    );
    Object.setPrototypeOf(this, DatabaseError.prototype);
  }
}

export class RedisError extends AppError {
  constructor(message: string = "Redis error occurred") {
    super(
      message,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      ERROR_CODES.REDIS_ERROR,
      false,
    );
    Object.setPrototypeOf(this, RedisError.prototype);
  }
}

export class EmailError extends AppError {
  constructor(message: string = "Failed to send email") {
    super(
      message,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      ERROR_CODES.EMAIL_ERROR,
      false,
    );
    Object.setPrototypeOf(this, EmailError.prototype);
  }
}

export default AppError;
