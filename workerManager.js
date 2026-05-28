/**
 * Worker Manager
 * - Starts BullMQ workers for scrape and NLP queues
 * - Schedules repeated scraping every 10 minutes via a repeatable job
 */

const { Worker } = require("bullmq");
const { scrapeQueue, nlpQueue, connection } = require("../config/queue");
const { runScraper } = require("../services/scraperService");
const { runNLP } = require("../services/nlpService");
const logger = require("../utils/logger");

const KEYWORDS = [
  "passport",
  "passport renewal",
  "passport seva",
  "visa issue",
  "tatkal passport",
  "passport delay",
  "passport appointment",
  "passport scam",
  "passport application status",
  "indian passport renewal",
  "passport office",
];

const PLATFORMS = ["reddit", "youtube", "news"];

async function initWorkers() {
  // ── Scrape Worker ─────────────────────────────────────────────────────────
  const scrapeWorker = new Worker(
    "scrape",
    async (job) => {
      logger.info(`[Worker] Scraping ${job.data.platform}…`);
      const posts = await runScraper(job.data.platform, job.data.keywords);
      logger.info(`[Worker] ${job.data.platform}: ${posts.length} new posts`);

      // Queue each post for NLP processing
      for (const post of posts) {
        await nlpQueue.add("nlp", { postId: post._id.toString() }, {
          attempts: 2,
          removeOnComplete: 200,
        });
      }
    },
    { connection, concurrency: 4 }
  );

  scrapeWorker.on("failed", (job, err) =>
    logger.error(`[Worker] Scrape failed [${job?.data?.platform}]: ${err.message}`)
  );

  // ── NLP Worker ────────────────────────────────────────────────────────────
  const nlpWorker = new Worker(
    "nlp",
    async (job) => {
      await runNLP(job.data.postId);
    },
    { connection, concurrency: 8 }
  );

  nlpWorker.on("failed", (job, err) =>
    logger.error(`[Worker] NLP failed [${job?.data?.postId}]: ${err.message}`)
  );

  // ── Schedule repeatable scrape every 10 minutes ────────────────────────────
  // Remove old repeatable jobs first
  const existing = await scrapeQueue.getRepeatableJobs();
  for (const job of existing) {
    await scrapeQueue.removeRepeatableByKey(job.key);
  }

  for (const platform of PLATFORMS) {
    await scrapeQueue.add(
      "scrape",
      { platform, keywords: KEYWORDS },
      {
        repeat: { every: 10 * 60 * 1000 }, // every 10 minutes
        attempts: 3,
        backoff: { type: "exponential", delay: 3000 },
      }
    );
  }

  logger.info("✅ Scheduled scrape jobs for all platforms every 10 minutes");

  return { scrapeWorker, nlpWorker };
}

module.exports = { initWorkers };
