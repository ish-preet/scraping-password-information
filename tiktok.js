/**
 * TikTok Scraper – public hashtag search via Playwright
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
        const tag = keyword.replace(/\s+/g, "").toLowerCase();
        await page.goto(`https://www.tiktok.com/tag/${tag}`, {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        });

        await sleep(4000);

        const videos = await page.$$eval('[class*="DivItemContainerV2"]', (els) =>
          els.slice(0, 10).map((el) => ({
            content: el.querySelector("p")?.innerText || el.getAttribute("aria-label") || "",
            post_url: el.querySelector("a")?.href || "",
            username: el.querySelector("[class*='author']")?.innerText || "tiktok_user",
            likes: el.querySelector('[class*="like"]')?.innerText || "0",
          }))
        );

        for (const v of videos) {
          if (!v.content || v.content.length < 10) continue;
          results.push({
            platform: "tiktok",
            source_type: "scrape",
            username: v.username,
            profile_url: `https://tiktok.com/@${v.username}`,
            post_url: v.post_url || `https://tiktok.com/tag/${tag}`,
            content: v.content,
            language: "en",
            engagement: {
              likes: parseInt((v.likes || "0").replace(/[^0-9]/g, "")) || 0,
              comments: 0,
              shares: 0,
              views: 0,
            },
            region: null,
            posted_at: new Date(),
            keywords: [keyword],
          });
        }
      } catch (err) {
        logger.error(`[TikTok] "${keyword}": ${err.message}`);
      } finally {
        await context.close();
        await sleep(4000);
      }
    }
  } catch (err) {
    logger.error(`[TikTok] Browser error: ${err.message}`);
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
