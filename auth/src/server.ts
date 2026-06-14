import app from './app';

import { config, validateConfig } from './config/index';
import {
  connectDatabase,
  disconnectDatabase,
} from './config/database';

import {
  connectRedis,
  disconnectRedis,
} from './config/redis';

import { logger } from './utils/logger';

// ============================================
// GRACEFUL SHUTDOWN
// ============================================
async function gracefulShutdown(
  signal: string
): Promise<void> {
  logger.info(`${signal} received. Starting graceful shutdown...`);

  try {
    await disconnectDatabase();
    await disconnectRedis();

    logger.info('Graceful shutdown completed');

    process.exit(0);
  } catch (error) {
    logger.error('Error during graceful shutdown', {
      error,
    });

    process.exit(1);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// ============================================
// START SERVER
// ============================================
async function startServer(): Promise<void> {
  try {
    // Validate configuration
    validateConfig();
    logger.info('Configuration validated');

    // Connect database
    await connectDatabase();

    // Connect Redis
    await connectRedis();

    // Start Express server
    app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port}`);
      logger.info(`Environment: ${config.env}`);
      logger.info(`API Prefix: ${config.apiPrefix}`);
    });
  } catch (error) {
    logger.error('Failed to start server', {
      error,
    });

    process.exit(1);
  }
}

startServer();
