/**
 * Scrape Controller
 * POST /api/scrape  – manually trigger a scrape cycle
 * GET  /api/scrape/status – queue health
 */

const { scrapeQueue } = require("../config/queue");
const logger = require("../utils/logger");

const PLATFORMS = ["reddit", "youtube", "news"];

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

exports.triggerScrape = async (req, res, next) => {
  try {
    const { platforms = PLATFORMS, keywords } = req.body;

    const jobs = await Promise.all(
      platforms.map((platform) =>
        scrapeQueue.add(
          "scrape",
          {
            platform,
            keywords: keywords || KEYWORDS,
          },
          {
            attempts: 3,
            backoff: { type: "exponential", delay: 2000 },
            removeOnComplete: 100,
            removeOnFail: 50,
          }
        )
      )
    );

    logger.info(`Manually triggered scrape for: ${platforms.join(", ")}`);
    return res.json({
      success: true,
      message: `Scrape jobs queued for ${platforms.length} platforms`,
      job_ids: jobs.map((j) => j.id),
    });
  } catch (err) {
    next(err);
  }
};

exports.getQueueStatus = async (req, res, next) => {
  try {
    const [waiting, active, completed, failed] = await Promise.all([
      scrapeQueue.getWaitingCount(),
      scrapeQueue.getActiveCount(),
      scrapeQueue.getCompletedCount(),
      scrapeQueue.getFailedCount(),
    ]);

    return res.json({
      success: true,
      data: { waiting, active, completed, failed },
    });
  } catch (err) {
    next(err);
  }
};
