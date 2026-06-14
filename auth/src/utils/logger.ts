import winston from "winston";

// ============================================
// LOG FORMAT
// ============================================
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ level, message, timestamp, ...metadata }) => {
    let msg = `${timestamp} [${level.toUpperCase()}]: ${message}`;

    if (Object.keys(metadata).length > 0) {
      msg += ` ${JSON.stringify(metadata)}`;
    }

    return msg;
  }),
);

const jsonFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json(),
);

// ============================================
// LOGGER INSTANCE
// ============================================
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: process.env.NODE_ENV === "production" ? jsonFormat : logFormat,
  defaultMeta: { service: "auth-service" },
  transports: [
    new winston.transports.Console({
      format:
        process.env.NODE_ENV === "production"
          ? jsonFormat
          : winston.format.combine(winston.format.colorize(), logFormat),
    }),
  ],
});

// ============================================
// STREAM FOR MORGAN
// ============================================
export const stream = {
  write: (message: string): void => {
    logger.http(message.trim());
  },
};

// ============================================
// TYPED LOGGING METHODS
// ============================================
interface LogContext {
  [key: string]: unknown;
}

export function logInfo(message: string, context?: LogContext): void {
  logger.info(message, context);
}

export function logError(
  message: string,
  error?: Error | unknown,
  context?: LogContext,
): void {
  if (error instanceof Error) {
    logger.error(message, {
      error: error.message,
      stack: error.stack,
      ...context,
    });
  } else {
    logger.error(message, { error, ...context });
  }
}

export function logWarn(message: string, context?: LogContext): void {
  logger.warn(message, context);
}

export function logDebug(message: string, context?: LogContext): void {
  logger.debug(message, context);
}

export function logHttp(message: string, context?: LogContext): void {
  logger.http(message, context);
}

// ============================================
// SECURITY EVENT LOGGING
// ============================================
export function logSecurityEvent(
  action: string,
  userId: string | undefined,
  success: boolean,
  details?: LogContext,
): void {
  logger.info("SECURITY_EVENT", {
    action,
    userId,
    success,
    ...details,
  });
}

// ============================================
// AUDIT LOGGING
// ============================================
export function logAudit(
  action: string,
  userId: string | undefined,
  entityType?: string,
  entityId?: string,
  details?: LogContext,
): void {
  logger.info("AUDIT", {
    action,
    userId,
    entityType,
    entityId,
    ...details,
  });
}

export default logger;
