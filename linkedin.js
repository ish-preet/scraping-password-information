/**
 * LinkedIn Scraper – public post search via Playwright
 * Uses public /search/results/content endpoint (no auth required for public posts)
 */

const { chromium } = require("playwright");
const logger = require("../utils/logger");
const { randomUserAgent } = require("../utils/userAgents");

async function fetchPosts(keywords) {
  const results = [];
  let browser;

  try {
    browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-setuid-sandbox"] });

    for (const keyword of keywords.slice(0, 3)) {
      const context = await browser.newContext({
        userAgent: randomUserAgent(),
        locale: "en-US",
      });
      const page = await context.newPage();

      try {
        const q = encodeURIComponent(keyword);
        await page.goto(
          `https://www.linkedin.com/search/results/content/?keywords=${q}&datePosted=past-24h`,
          { waitUntil: "domcontentloaded", timeout: 30000 }
        );

        await page.waitForSelector(".search-results__list", { timeout: 10000 }).catch(() => {});
        await sleep(2000);

        const posts = await page.$$eval(".occludable-update", (nodes) =>
          nodes.slice(0, 8).map((n) => ({
            content: n.querySelector(".attributed-text-segment-list__content")?.innerText || "",
            username: n.querySelector(".app-aware-link span[aria-hidden='true']")?.innerText || "linkedin_user",
            profile_url: n.querySelector(".app-aware-link")?.href || "https://linkedin.com",
            post_url: n.querySelector(".app-aware-link")?.href || "",
            likes: parseInt(n.querySelector(".social-details-social-counts__reactions-count")?.innerText || "0") || 0,
            comments: parseInt(n.querySelector(".social-details-social-counts__comments")?.innerText || "0") || 0,
          }))
        );

        for (const p of posts) {
          if (!p.content || p.content.length < 20) continue;
          results.push({
            platform: "linkedin",
            source_type: "scrape",
            username: p.username,
            profile_url: p.profile_url,
            post_url: p.post_url || `https://linkedin.com/search?q=${encodeURIComponent(keyword)}`,
            content: p.content,
            language: "en",
            engagement: { likes: p.likes, comments: p.comments, shares: 0, views: 0 },
            region: null,
            posted_at: new Date(),
            keywords: [keyword],
          });
        }
      } catch (err) {
        logger.error(`[LinkedIn] "${keyword}": ${err.message}`);
      } finally {
        await context.close();
        await sleep(5000);
      }
    }
  } catch (err) {
    logger.error(`[LinkedIn] Browser error: ${err.message}`);
  } finally {
    if (browser) await browser.close();
  }

  return deduplicate(results);
}

function deduplicate(posts) {
  const seen = new Set();
  return posts.filter((p) => { if (seen.has(p.post_url)) return false; seen.add(p.post_url); return true; });
}
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

module.exports = { fetchPosts };
