/**
 * Cache Service – Redis-backed caching
 */

const { redisClient } = require("../config/redis");
const logger = require("../utils/logger");

async function getCached(key) {
  try {
    const val = await redisClient.get(key);
    return val ? JSON.parse(val) : null;
  } catch (err) {
    logger.warn(`Cache get failed [${key}]: ${err.message}`);
    return null;
  }
}

async function setCache(key, value, ttlSeconds = 60) {
  try {
    await redisClient.setex(key, ttlSeconds, JSON.stringify(value));
  } catch (err) {
    logger.warn(`Cache set failed [${key}]: ${err.message}`);
  }
}

async function invalidateCache(pattern) {
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length) await redisClient.del(...keys);
  } catch (err) {
    logger.warn(`Cache invalidate failed [${pattern}]: ${err.message}`);
  }
}

module.exports = { getCached, setCache, invalidateCache };
