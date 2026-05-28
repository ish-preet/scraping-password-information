const Redis = require("ioredis");
const logger = require("../utils/logger");
let _client;
exports.connectRedis = async () => {
  _client = new Redis({
    host: process.env.REDIS_HOST || "redis",
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASS || "redispass",
    retryStrategy: (t) => Math.min(t * 100, 3000),
  });
  _client.on("error", (err) => logger.error("Redis: " + err.message));
  await _client.ping();
  exports.redisClient = _client;
};
exports.redisClient = null;
