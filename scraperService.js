/**
 * Scraper Service
 * Dispatches to platform-specific scrapers and saves results to MongoDB
 */

const Post = require("../models/Post");
const { emitUpdate } = require("./socketService");
const logger = require("../utils/logger");

// Platform scrapers
const redditScraper = require("../scrapers/reddit");
const twitterScraper = require("../scrapers/twitter");
const youtubeScraper = require("../scrapers/youtube");
const linkedinScraper = require("../scrapers/linkedin");
const instagramScraper = require("../scrapers/instagram");
const facebookScraper = require("../scrapers/facebook");
const tiktokScraper = require("../scrapers/tiktok");
const newsScraper = require("../scrapers/news");

const SCRAPERS = {
  reddit: redditScraper,
  twitter: twitterScraper,
  youtube: youtubeScraper,
  linkedin: linkedinScraper,
  instagram: instagramScraper,
  facebook: facebookScraper,
  tiktok: tiktokScraper,
  news: newsScraper,
};

/**
 * Run a single platform scraper and persist new posts
 * @returns {Array} newly saved Post documents
 */
async function runScraper(platform, keywords) {
  const scraper = SCRAPERS[platform];
  if (!scraper) {
    logger.warn(`No scraper found for platform: ${platform}`);
    return [];
  }

  let rawPosts = [];
  try {
    rawPosts = await scraper.fetchPosts(keywords);
  } catch (err) {
    logger.error(`[${platform}] Fetch failed: ${err.message}`);
    return [];
  }

  const saved = [];
  for (const raw of rawPosts) {
    try {
      // Upsert by post_url to avoid duplicates
      const doc = await Post.findOneAndUpdate(
        { post_url: raw.post_url },
        {
          $setOnInsert: {
            ...raw,
            is_spam: false,
            is_duplicate: false,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      if (doc.__v === undefined) {
        // Brand new document
        saved.push(doc);
        emitUpdate("new_post", {
          platform,
          id: doc._id,
          summary: doc.content?.substring(0, 100),
        });
      }
    } catch (err) {
      if (err.code !== 11000) {
        // ignore duplicate key, log others
        logger.error(`[${platform}] Save error: ${err.message}`);
      }
    }
  }

  logger.info(`[${platform}] Saved ${saved.length}/${rawPosts.length} new posts`);
  return saved;
}

module.exports = { runScraper };
