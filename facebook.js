/**
 * Facebook Public Page Scraper
 * Scrapes public search results and public page posts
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
      const context = await browser.newContext({ userAgent: randomUserAgent(), locale: "en-US" });
      const page = await context.newPage();

      try {
        const q = encodeURIComponent(keyword);
        await page.goto(`https://www.facebook.com/public?query=${q}`, {
          waitUntil: "domcontentloaded",
          timeout: 25000,
        });

        await sleep(3000);

        const posts = await page.$$eval('[data-ad-preview="message"]', (els) =>
          els.slice(0, 10).map((el) => el.innerText)
        );

        for (const content of posts) {
          if (!content || content.length < 20) continue;
          results.push({
            platform: "facebook",
            source_type: "scrape",
            username: "facebook_public",
            profile_url: "https://facebook.com",
            post_url: `https://facebook.com/search/posts?q=${encodeURIComponent(keyword)}&_rdr`,
            content,
            language: "en",
            engagement: { likes: 0, comments: 0, shares: 0, views: 0 },
            region: null,
            posted_at: new Date(),
            keywords: [keyword],
          });
        }
      } catch (err) {
        logger.error(`[Facebook] "${keyword}": ${err.message}`);
      } finally {
        await context.close();
        await sleep(4000);
      }
    }
  } catch (err) {
    logger.error(`[Facebook] Browser error: ${err.message}`);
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
