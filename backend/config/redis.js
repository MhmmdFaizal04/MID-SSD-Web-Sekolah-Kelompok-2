const Redis = require('ioredis');
const logger = require('./logger');

const redis = new Redis({
  host:     process.env.REDIS_HOST     || 'localhost',
  port:     parseInt(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || 'redis_secret_2024',
  retryStrategy: (times) => Math.min(times * 50, 2000),
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

redis.on('connect', () => logger.info('✅ Redis connected'));
redis.on('error',   (err) => logger.error(`Redis error: ${err.message}`));
redis.on('reconnecting', () => logger.warn('Redis reconnecting...'));

async function testRedis() {
  await redis.connect();
  await redis.ping();
  logger.info('✅ Redis ping successful');
}

/**
 * Get cached value. Returns parsed JSON or null.
 */
async function getCache(key) {
  try {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch (err) {
    logger.warn(`Cache get failed for key "${key}": ${err.message}`);
    return null;
  }
}

/**
 * Set cache with TTL in seconds (default: 5 minutes).
 */
async function setCache(key, value, ttlSeconds = 300) {
  try {
    await redis.setex(key, ttlSeconds, JSON.stringify(value));
  } catch (err) {
    logger.warn(`Cache set failed for key "${key}": ${err.message}`);
  }
}

/**
 * Delete cache by key or pattern.
 */
async function deleteCache(pattern) {
  try {
    if (pattern.includes('*')) {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) await redis.del(...keys);
    } else {
      await redis.del(pattern);
    }
  } catch (err) {
    logger.warn(`Cache delete failed for "${pattern}": ${err.message}`);
  }
}

module.exports = { redis, testRedis, getCache, setCache, deleteCache };
