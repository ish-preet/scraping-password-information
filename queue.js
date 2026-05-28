/**
 * BullMQ Queue Configuration
 */

const { Queue } = require("bullmq");
const { redisClient } = require("./redis");

const connection = {
  host: process.env.REDIS_HOST || "redis",
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASS || "redispass",
};

// ── Queues ────────────────────────────────────────────────────────────────────
const scrapeQueue = new Queue("scrape", { connection });
const nlpQueue = new Queue("nlp", { connection });

module.exports = { scrapeQueue, nlpQueue, connection };
