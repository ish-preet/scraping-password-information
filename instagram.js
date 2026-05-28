/**
 * Instagram Scraper – public hashtag pages via Playwright
 */

const { chromium } = require("playwright");
const logger = require("../utils/logger");
const { randomUserAgent } = require("../utils/userAgents");

async function fetchPosts(keywords) {
  const results = [];
  let browser;

  try {
    browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });

    for (const keyword of keywords.slice(0, 3)) {
      const tag = keyword.replace(/\s+/g, "").toLowerCase();
      const context = await browser.newContext({ userAgent: randomUserAgent() });
      const page = await context.newPage();

      try {
        await page.goto(`https://www.instagram.com/explore/tags/${tag}/`, {
          waitUntil: "networkidle",
          timeout: 30000,
        });

        // Instagram requires login for most content – grab what's public
        const posts = await page.$$eval("article a[href*='/p/']", (els) =>
          els.slice(0, 12).map((el) => ({
            post_url: `https://www.instagram.com${el.getAttribute("href")}`,
            alt: el.querySelector("img")?.alt || "",
          }))
        );

        for (const p of posts) {
          if (!p.post_url || p.alt.length < 10) continue;
          results.push({
            platform: "instagram",
            source_type: "scrape",
            username: "instagram_user",
            profile_url: "https://www.instagram.com",
            post_url: p.post_url,
            content: p.alt,
            language: "en",
            engagement: { likes: 0, comments: 0, shares: 0, views: 0 },
            region: null,
            posted_at: new Date(),
            keywords: [keyword],
          });
        }
      } catch (err) {
        logger.error(`[Instagram] "${keyword}": ${err.message}`);
      } finally {
        await context.close();
        await sleep(4000);
      }
    }
  } catch (err) {
    logger.error(`[Instagram] Browser error: ${err.message}`);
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
