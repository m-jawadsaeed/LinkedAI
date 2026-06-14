import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import { ValidationError } from "../errors/AppError";

// ============================================
// VALIDATION MIDDLEWARE FACTORY
// ============================================
type ValidationTarget = "body" | "query" | "params";

export function validate<T>(
  schema: ZodSchema<T>,
  target: ValidationTarget = "body",
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const dataToValidate = req[target];
    const result = schema.safeParse(dataToValidate);

    if (!result.success) {
      const errors = result.error.issues.map((err) => ({
        field: err.path.join("."),
        message: err.message,
      }));
      return next(new ValidationError(errors));
    }

    // Replace with parsed/transformed data
    req[target] = result.data as (typeof req)[typeof target];
    next();
  };
}

// ============================================
// VALIDATE BODY
// ============================================
export function validateBody<T>(schema: ZodSchema<T>) {
  return validate(schema, "body");
}

// ============================================
// VALIDATE QUERY
// ============================================
export function validateQuery<T>(schema: ZodSchema<T>) {
  return validate(schema, "query");
}

// ============================================
// VALIDATE PARAMS
// ============================================
export function validateParams<T>(schema: ZodSchema<T>) {
  return validate(schema, "params");
}

export default {
  validate,
  validateBody,
  validateQuery,
  validateParams,
};
