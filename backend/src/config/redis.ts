import { createClient } from 'redis';
import { logger } from '../utils/logger';

let redisClient: ReturnType<typeof createClient> | null = null;

export const connectRedis = async (): Promise<boolean> => {
  try {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

    redisClient = createClient({
      url: redisUrl,
    });

    try {
      await redisClient.connect();
      logger.info('Connected to Redis successfully');

      redisClient.on('error', (error) => {
        logger.error('Redis Client Error:', error);
      });

      redisClient.on('connect', () => {
        logger.info('Redis Client Connected');
      });

      redisClient.on('ready', () => {
        logger.info('Redis Client Ready');
      });

      redisClient.on('end', () => {
        logger.info('Redis Client Disconnected');
      });

      return true;
    } catch (connectionError) {
      logger.warn('Redis connection unavailable, continuing without Redis:', connectionError);
      if (redisClient) {
        redisClient.removeAllListeners();
      }
      redisClient = null;
      return false;
    }
  } catch (error) {
    logger.error('Redis connection error:', error);
    redisClient = null;
    return false;
  }
};

export const getRedisClient = () => {
  if (!redisClient) {
    throw new Error('Redis client not initialized');
  }
  return redisClient;
};

export const disconnectRedis = async (): Promise<void> => {
  try {
    if (redisClient) {
      await redisClient.quit();
      redisClient = null;
      logger.info('Disconnected from Redis');
    }
  } catch (error) {
    logger.error('Redis disconnection error:', error);
    throw error;
  }
};
