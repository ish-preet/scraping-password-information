/**
 * News / Government Portal Scraper
 * Pulls from RSS feeds of government passport portals + news sites
 */

const axios = require("axios");
const { XMLParser } = require("fast-xml-parser");
const logger = require("../utils/logger");

const RSS_FEEDS = [
  "https://www.passportindia.gov.in/AppOnlineProject/rss/rss.html",
  "https://www.mea.gov.in/Portal/XML/News_1.xml",
  "https://www.mea.gov.in/Portal/XML/Press_Releases_1.xml",
  "https://rss.app/feeds/passport-india.xml", // aggregator fallback
  "https://news.google.com/rss/search?q=passport%20renewal%20india&hl=en-IN&gl=IN&ceid=IN:en",
  "https://news.google.com/rss/search?q=passport%20seva&hl=en-IN&gl=IN&ceid=IN:en",
  "https://news.google.com/rss/search?q=visa%20issue%20passport&hl=en-IN&gl=IN&ceid=IN:en",
  "https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms", // TOI india
  "https://www.thehindu.com/news/national/?service=rss",
  "https://feeds.bbci.co.uk/news/world/asia/india/rss.xml",
];

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

async function fetchPosts(keywords) {
  const results = [];
  const since = new Date(Date.now() - lookbackDays() * 24 * 60 * 60 * 1000);
  const keyLower = keywords.map((k) => k.toLowerCase());

  for (const feedUrl of RSS_FEEDS) {
    try {
      const resp = await axios.get(feedUrl, {
        timeout: 10000,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; SocialIntel/1.0)" },
      });

      const parsed = parser.parse(resp.data);
      const channel = parsed?.rss?.channel || parsed?.feed;
      if (!channel) continue;

      const items = channel.item || channel.entry || [];
      const list = Array.isArray(items) ? items : [items];

      for (const item of list) {
        const title = item.title || "";
        const description = item.description || item.summary || "";
        const combined = `${title} ${description}`.toLowerCase();

        // Only include if relevant to passport keywords
        if (!keyLower.some((k) => combined.includes(k))) continue;

        const pubDate = item.pubDate || item.published || item.updated;
        const postedAt = pubDate ? new Date(pubDate) : new Date();
        if (postedAt < since) continue;

        const url = item.link?.["@_href"] || item.link?.["#text"] || item.link || item.guid;

        results.push({
          platform: "news",
          source_type: "rss",
          username: channel.title || "news_source",
          profile_url: feedUrl,
          post_url: typeof url === "string" ? url : feedUrl,
          content: `${title}\n${description}`.trim(),
          language: "en",
          engagement: { likes: 0, comments: 0, shares: 0, views: 0 },
          region: "IN",
          posted_at: postedAt,
          keywords: keyLower.filter((k) => combined.includes(k)),
        });
      }
    } catch (err) {
      logger.error(`[News] Feed ${feedUrl}: ${err.message}`);
    }
  }

  return results;
}

function lookbackDays() {
  return Number(process.env.SCRAPE_LOOKBACK_DAYS || 30);
}

module.exports = { fetchPosts };
