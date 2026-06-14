import { Response } from "express";
import { ApiResponse, ValidationError, ResponseMeta } from "../types/index";
import { HTTP_STATUS } from "../contants/index";

// ============================================
// SUCCESS RESPONSES
// ============================================
export function sendSuccess<T>(
  res: Response,
  data: T,
  message: string = "Success",
  statusCode: number = HTTP_STATUS.OK,
): void {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
    meta: {
      timestamp: new Date().toISOString(),
    },
  };

  res.status(statusCode).json(response);
}

export function sendCreated<T>(
  res: Response,
  data: T,
  message: string = "Created successfully",
): void {
  sendSuccess(res, data, message, HTTP_STATUS.CREATED);
}

export function sendNoContent(res: Response): void {
  res.status(HTTP_STATUS.NO_CONTENT).send();
}

// ============================================
// ERROR RESPONSES
// ============================================
export function sendError(
  res: Response,
  message: string,
  statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
  errors?: ValidationError[],
): void {
  const response: ApiResponse = {
    success: false,
    message,
    errors,
    meta: {
      timestamp: new Date().toISOString(),
    },
  };

  res.status(statusCode).json(response);
}

export function sendBadRequest(
  res: Response,
  message: string = "Bad request",
  errors?: ValidationError[],
): void {
  sendError(res, message, HTTP_STATUS.BAD_REQUEST, errors);
}

export function sendUnauthorized(
  res: Response,
  message: string = "Unauthorized",
): void {
  sendError(res, message, HTTP_STATUS.UNAUTHORIZED);
}

export function sendForbidden(
  res: Response,
  message: string = "Forbidden",
): void {
  sendError(res, message, HTTP_STATUS.FORBIDDEN);
}

export function sendNotFound(
  res: Response,
  message: string = "Resource not found",
): void {
  sendError(res, message, HTTP_STATUS.NOT_FOUND);
}

export function sendConflict(
  res: Response,
  message: string = "Resource already exists",
): void {
  sendError(res, message, HTTP_STATUS.CONFLICT);
}

export function sendTooManyRequests(
  res: Response,
  message: string = "Too many requests",
): void {
  sendError(res, message, HTTP_STATUS.TOO_MANY_REQUESTS);
}

export function sendValidationError(
  res: Response,
  errors: ValidationError[],
): void {
  sendError(res, "Validation failed", HTTP_STATUS.UNPROCESSABLE_ENTITY, errors);
}

// ============================================
// PAGINATED RESPONSE
// ============================================
export function sendPaginated<T>(
  res: Response,
  data: T[],
  page: number,
  limit: number,
  total: number,
  message: string = "Success",
): void {
  const totalPages = Math.ceil(total / limit);

  const meta: ResponseMeta = {
    timestamp: new Date().toISOString(),
    page,
    limit,
    total,
    totalPages,
  };

  const response: ApiResponse<T[]> = {
    success: true,
    message,
    data,
    meta,
  };

  res.status(HTTP_STATUS.OK).json(response);
}

// ============================================
// RESPONSE BUILDER CLASS
// ============================================
export class ResponseBuilder<T = unknown> {
  private response: ApiResponse<T>;
  private statusCode: number;

  constructor() {
    this.response = {
      success: true,
      message: "Success",
      meta: {
        timestamp: new Date().toISOString(),
      },
    };
    this.statusCode = HTTP_STATUS.OK;
  }

  setSuccess(success: boolean): this {
    this.response.success = success;
    return this;
  }

  setMessage(message: string): this {
    this.response.message = message;
    return this;
  }

  setData(data: T): this {
    this.response.data = data;
    return this;
  }

  setErrors(errors: ValidationError[]): this {
    this.response.errors = errors;
    return this;
  }

  setMeta(meta: Partial<ResponseMeta>): this {
    this.response.meta = {
      ...this.response.meta,
      ...meta,
    };
    return this;
  }

  setStatusCode(code: number): this {
    this.statusCode = code;
    return this;
  }

  send(res: Response): void {
    res.status(this.statusCode).json(this.response);
  }
}

export default {
  sendSuccess,
  sendCreated,
  sendNoContent,
  sendError,
  sendBadRequest,
  sendUnauthorized,
  sendForbidden,
  sendNotFound,
  sendConflict,
  sendTooManyRequests,
  sendValidationError,
  sendPaginated,
  ResponseBuilder,
};
