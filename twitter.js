/**
 * Twitter/X Scraper
 * Uses Playwright to scrape public search results (no official API required)
 * Rotates user agents and handles rate limiting / CAPTCHA gracefully
 */

const { chromium } = require("playwright");
const logger = require("../utils/logger");
const { randomUserAgent } = require("../utils/userAgents");

async function fetchPosts(keywords) {
  const results = [];
  let browser;

  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-blink-features=AutomationControlled",
      ],
    });

    for (const keyword of keywords.slice(0, 4)) {
      const context = await browser.newContext({
        userAgent: randomUserAgent(),
        viewport: { width: 1280, height: 900 },
        locale: "en-US",
      });

      const page = await context.newPage();

      try {
        const query = encodeURIComponent(`${keyword} within_time:1d lang:en`);
        await page.goto(`https://twitter.com/search?q=${query}&src=typed_query&f=live`, {
          waitUntil: "domcontentloaded",
          timeout: 30000,
        });

        // Wait for tweets to load
        await page.waitForSelector('[data-testid="tweet"]', { timeout: 15000 }).catch(() => {});

        // Scroll to load more
        for (let i = 0; i < 3; i++) {
          await page.evaluate(() => window.scrollBy(0, 2000));
          await sleep(1500);
        }

        const tweets = await page.$$eval('[data-testid="tweet"]', (nodes) =>
          nodes.map((n) => {
            const textEl = n.querySelector('[data-testid="tweetText"]');
            const userEl = n.querySelector('[data-testid="User-Name"]');
            const timeEl = n.querySelector("time");
            const linkEl = n.querySelector("a[href*='/status/']");

            const likeEl = n.querySelector('[data-testid="like"] span span');
            const replyEl = n.querySelector('[data-testid="reply"] span span');
            const retweetEl = n.querySelector('[data-testid="retweet"] span span');

            return {
              content: textEl?.innerText || "",
              username: userEl?.querySelector("span")?.innerText || "unknown",
              posted_at: timeEl?.dateTime || null,
              post_url: linkEl ? `https://twitter.com${linkEl.getAttribute("href")}` : null,
              likes: parseInt(likeEl?.innerText?.replace(/,/g, "") || "0") || 0,
              replies: parseInt(replyEl?.innerText?.replace(/,/g, "") || "0") || 0,
              retweets: parseInt(retweetEl?.innerText?.replace(/,/g, "") || "0") || 0,
            };
          })
        );

        for (const t of tweets) {
          if (!t.post_url || !t.content || t.content.length < 15) continue;

          // Extract twitter handle from post_url
          const handle = t.post_url.split("/")[3] || t.username;

          results.push({
            platform: "twitter",
            source_type: "scrape",
            username: handle,
            profile_url: `https://twitter.com/${handle}`,
            post_url: t.post_url,
            content: t.content,
            language: "en",
            engagement: {
              likes: t.likes,
              comments: t.replies,
              shares: 0,
              retweets: t.retweets,
              views: 0,
            },
            region: null,
            posted_at: t.posted_at ? new Date(t.posted_at) : new Date(),
            keywords: [keyword],
          });
        }
      } catch (err) {
        logger.error(`[Twitter] "${keyword}": ${err.message}`);
      } finally {
        await context.close();
        await sleep(3000 + Math.random() * 2000);
      }
    }
  } catch (err) {
    logger.error(`[Twitter] Browser launch failed: ${err.message}`);
  } finally {
    if (browser) await browser.close();
  }

  return deduplicate(results);
}

function deduplicate(posts) {
  const seen = new Set();
  return posts.filter((p) => {
    if (seen.has(p.post_url)) return false;
    seen.add(p.post_url);
    return true;
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

module.exports = { fetchPosts };
