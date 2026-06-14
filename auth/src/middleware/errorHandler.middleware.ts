import { Request, Response, NextFunction, ErrorRequestHandler } from "express";
import {
  JsonWebTokenError,
  TokenExpiredError as JwtExpiredError,
} from "jsonwebtoken";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError, ValidationError as AppValidationError } from "../errors/AppError";
import { HTTP_STATUS, ERROR_CODES } from "../contants/index";
import { logger } from "../utils/logger";
import { ApiResponse } from "../types/index";

// ============================================
// ERROR RESPONSE FORMATTER
// ============================================
function formatErrorResponse(
  message: string,
  code: string,
  errors?: Array<{ field: string; message: string }>,
): ApiResponse {
  return {
    success: false,
    message,
    errors,
    meta: {
      timestamp: new Date().toISOString(),
      code,
    },
  };
}

// ============================================
// GLOBAL ERROR HANDLER
// ============================================
export const errorHandler: ErrorRequestHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  // Log the error
  logger.error("Error occurred", {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    requestId: req.requestId,
  });

  // Handle AppError instances
  if (err instanceof AppError) {
    const errors = err instanceof AppValidationError ? err.errors : undefined;
    res
      .status(err.statusCode)
      .json(formatErrorResponse(err.message, err.code, errors));
    return;
  }

  // Handle JWT errors
  if (err instanceof JwtExpiredError) {
    res
      .status(HTTP_STATUS.UNAUTHORIZED)
      .json(
        formatErrorResponse(
          "Token has expired",
          ERROR_CODES.TOKEN_EXPIRED,
        ),
      );
    return;
  }

  if (err instanceof JsonWebTokenError) {
    res
      .status(HTTP_STATUS.UNAUTHORIZED)
      .json(
        formatErrorResponse(
          "Invalid token",
          ERROR_CODES.INVALID_TOKEN,
        ),
      );
    return;
  }

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const errors = err.issues.map((e) => ({
      field: e.path.join("."),
      message: e.message,
    }));
    res
      .status(HTTP_STATUS.UNPROCESSABLE_ENTITY)
      .json(
        formatErrorResponse(
          "Validation failed",
          ERROR_CODES.VALIDATION_ERROR,
          errors,
        ),
      );
    return;
  }

  // Handle Prisma errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002": {
        // Unique constraint violation
        const target = (err.meta?.target as string[]) || ["field"];
        res
          .status(HTTP_STATUS.CONFLICT)
          .json(
            formatErrorResponse(
              `A record with this ${target.join(", ")} already exists`,
              ERROR_CODES.USER_ALREADY_EXISTS,
            ),
          );
        return;
      }
      case "P2025": {
        // Record not found
        res
          .status(HTTP_STATUS.NOT_FOUND)
          .json(
            formatErrorResponse(
              "Record not found",
              ERROR_CODES.USER_NOT_FOUND,
            ),
          );
        return;
      }
      default: {
        res
          .status(HTTP_STATUS.INTERNAL_SERVER_ERROR)
          .json(
            formatErrorResponse(
              "Database error occurred",
              ERROR_CODES.DATABASE_ERROR,
            ),
          );
        return;
      }
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    res
      .status(HTTP_STATUS.BAD_REQUEST)
      .json(
        formatErrorResponse(
          "Invalid data provided",
          ERROR_CODES.VALIDATION_ERROR,
        ),
      );
    return;
  }

  // Handle syntax errors (malformed JSON)
  if (err instanceof SyntaxError && "body" in err) {
    res
      .status(HTTP_STATUS.BAD_REQUEST)
      .json(
        formatErrorResponse(
          "Invalid JSON",
          ERROR_CODES.VALIDATION_ERROR,
        ),
      );
    return;
  }

  // Default to internal server error
  res
    .status(HTTP_STATUS.INTERNAL_SERVER_ERROR)
    .json(
      formatErrorResponse(
        process.env.NODE_ENV === "production"
          ? "An unexpected error occurred"
          : err.message,
        ERROR_CODES.INTERNAL_ERROR,
      ),
    );
};

// ============================================
// NOT FOUND HANDLER
// ============================================
export const notFoundHandler = (req: Request, res: Response): void => {
  res
    .status(HTTP_STATUS.NOT_FOUND)
    .json(
      formatErrorResponse(
        `Route ${req.method} ${req.path} not found`,
        ERROR_CODES.USER_NOT_FOUND,
      ),
    );
};

export default errorHandler;
