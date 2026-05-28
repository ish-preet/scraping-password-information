/**
 * YouTube Scraper
 * Uses YouTube Data API v3 – searches for videos + fetches comments
 * Quota-aware: videos search = 100 units, comments = 1 unit each
 */

const axios = require("axios");
const logger = require("../utils/logger");

const BASE = "https://www.googleapis.com/youtube/v3";

async function fetchPosts(keywords) {
  if (!process.env.YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY.startsWith("your_")) {
    logger.warn("[YouTube] YOUTUBE_API_KEY is not configured; skipping YouTube API scrape");
    return [];
  }

  const results = [];
  const since = new Date(Date.now() - lookbackDays() * 24 * 60 * 60 * 1000).toISOString();

  for (const keyword of keywords.slice(0, 5)) {
    // limit keywords to preserve quota
    try {
      // 1. Search videos
      const searchResp = await axios.get(`${BASE}/search`, {
        params: {
          key: process.env.YOUTUBE_API_KEY,
          q: keyword,
          part: "snippet",
          type: "video",
          order: "date",
          publishedAfter: since,
          maxResults: 10,
          relevanceLanguage: "en",
        },
      });

      const items = searchResp.data?.items || [];

      for (const item of items) {
        const s = item.snippet;
        const videoId = item.id?.videoId;
        if (!videoId) continue;

        // Add as a post (video description)
        results.push({
          platform: "youtube",
          source_type: "api",
          username: s.channelTitle,
          profile_url: `https://youtube.com/channel/${s.channelId}`,
          post_url: `https://youtube.com/watch?v=${videoId}`,
          content: `${s.title}\n${s.description || ""}`.trim(),
          language: "en",
          engagement: { likes: 0, comments: 0, shares: 0, views: 0 },
          region: null,
          posted_at: new Date(s.publishedAt),
          keywords: [keyword],
        });

        // 2. Fetch top comments for that video
        try {
          const commentsResp = await axios.get(`${BASE}/commentThreads`, {
            params: {
              key: process.env.YOUTUBE_API_KEY,
              videoId,
              part: "snippet",
              maxResults: 5,
              order: "relevance",
            },
          });

          for (const ct of commentsResp.data?.items || []) {
            const c = ct.snippet?.topLevelComment?.snippet;
            if (!c) continue;
            results.push({
              platform: "youtube",
              source_type: "api",
              username: c.authorDisplayName,
              profile_url: c.authorChannelUrl || "",
              post_url: `https://youtube.com/watch?v=${videoId}&lc=${ct.id}`,
              content: c.textDisplay,
              language: "en",
              engagement: { likes: c.likeCount || 0, comments: 0, shares: 0, views: 0 },
              region: null,
              posted_at: new Date(c.publishedAt),
              keywords: [keyword],
            });
          }
        } catch {
          // comment fetch quota may exhaust – skip silently
        }

        await sleep(300);
      }
    } catch (err) {
      logger.error(`[YouTube] "${keyword}": ${err.message}`);
    }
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

function lookbackDays() {
  return Number(process.env.SCRAPE_LOOKBACK_DAYS || 30);
}

module.exports = { fetchPosts };
