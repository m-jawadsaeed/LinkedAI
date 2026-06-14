
import express, { Application, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import { config } from './config/index';
import routes from './routes/index';

import {
  errorHandler,
  notFoundHandler,
  generalLimiter,
  requestId,
  requestLogger,
  securityLogger,
} from './middleware';

import { prisma } from './config/database';
import { isRedisHealthy } from './config/redis';

// ============================================
// CREATE APPLICATION
// ============================================
const app: Application = express();

// ============================================
// SECURITY MIDDLEWARE
// ============================================
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

app.use(
  cors({
    origin: config.frontendUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Request-ID',
      'X-CSRF-Token',
    ],
  })
);

// ============================================
// BODY PARSING
// ============================================
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// ============================================
// REQUEST LOGGING
// ============================================
app.use(requestId);
app.use(requestLogger);
app.use(securityLogger);

// ============================================
// RATE LIMITING
// ============================================
app.use(generalLimiter);

// ============================================
// HEALTH CHECK
// ============================================
app.get('/health', async (_req: Request, res: Response) => {
  const healthCheck = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    checks: {
      database: 'unknown',
      redis: 'unknown',
    },
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    healthCheck.checks.database = 'healthy';
  } catch {
    healthCheck.checks.database = 'unhealthy';
    healthCheck.status = 'degraded';
  }

  try {
    const redisHealthy = await isRedisHealthy();

    healthCheck.checks.redis = redisHealthy
      ? 'healthy'
      : 'unhealthy';

    if (!redisHealthy) {
      healthCheck.status = 'degraded';
    }
  } catch {
    healthCheck.checks.redis = 'unhealthy';
    healthCheck.status = 'degraded';
  }

  res
    .status(healthCheck.status === 'ok' ? 200 : 503)
    .json(healthCheck);
});

// ============================================
// API ROUTES
// ============================================
app.use(config.apiPrefix, routes);

// ============================================
// ERROR HANDLING
// ============================================
app.use(notFoundHandler);
app.use(errorHandler);

export default app;