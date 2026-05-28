/**
 * Reddit Scraper
 * Uses the official Reddit API (OAuth2 application-only flow)
 * Docs: https://www.reddit.com/dev/api/
 */

const axios = require("axios");
const logger = require("../utils/logger");
const { randomUserAgent } = require("../utils/userAgents");

const DEFAULT_SUBREDDITS = [
  "passports",
  "travel",
  "immigration",
  "india",
  "visa",
];

const DEFAULT_KEYWORDS = [
  "passport",
  "passport renewal",
  "passport seva",
  "visa issue",
  "passport delay",
  "passport appointment",
  "tatkal passport",
  "indian passport renewal",
  "passport application status",
  "passport office",
];

let _token = null;
let _tokenExpiry = 0;

/**
 * Get (or refresh) OAuth2 bearer token
 */
async function getToken() {
  if (_token && Date.now() < _tokenExpiry) return _token;
  if (!hasOAuthCredentials()) return null;

  const resp = await axios.post(
    "https://www.reddit.com/api/v1/access_token",
    "grant_type=client_credentials",
    {
      auth: {
        username: process.env.REDDIT_CLIENT_ID,
        password: process.env.REDDIT_CLIENT_SECRET,
      },
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": `SocialIntel/1.0 by ${process.env.REDDIT_USERNAME}`,
      },
    }
  );

  _token = resp.data.access_token;
  _tokenExpiry = Date.now() + (resp.data.expires_in - 60) * 1000;
  return _token;
}

/**
 * Fetch Reddit posts containing passport keywords.
 *
 * Uses OAuth when credentials are configured, then falls back to public
 * subreddit JSON endpoints so local dev can still collect real posts.
 */
async function fetchPosts(keywords = DEFAULT_KEYWORDS) {
  const searchTerms = normalizeKeywords(keywords);
  const since = Math.floor((Date.now() - lookbackDays() * 24 * 60 * 60 * 1000) / 1000);
  const results = [];

  const token = await getToken().catch((err) => {
    logger.warn(`[Reddit] OAuth unavailable, using public Reddit JSON: ${err.message}`);
    return null;
  });

  if (token) {
    results.push(...(await fetchOAuthSearch(token, searchTerms, since)));
  }

  results.push(...(await fetchSubredditSearch(searchTerms, since)));

  return deduplicate(results);
}

async function fetchOAuthSearch(token, keywords, since) {
  const results = [];

  for (const keyword of keywords) {
    try {
      const resp = await axios.get("https://oauth.reddit.com/search", {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Agent": randomUserAgent(),
        },
        params: {
          q: keyword,
          sort: "new",
          limit: 25,
          type: "link",
          t: redditTimeWindow(),
        },
      });

      results.push(...mapRedditChildren(resp.data?.data?.children, keyword, since));

      // Rate-limit: Reddit allows 60 req/min OAuth
      await sleep(1000);
    } catch (err) {
      logger.error(`[Reddit] Keyword "${keyword}": ${err.message}`);
    }
  }

  return results;
}

async function fetchSubredditSearch(keywords, since) {
  const results = [];
  const subreddits = configuredSubreddits();

  for (const subreddit of subreddits) {
    const terms = subreddit === "passports" ? ["__latest__", ...keywords] : keywords;

    for (const keyword of terms.slice(0, 8)) {
      const endpoint =
        keyword === "__latest__"
          ? `https://www.reddit.com/r/${subreddit}/new.json`
          : `https://www.reddit.com/r/${subreddit}/search.json`;

      try {
        const resp = await axios.get(endpoint, {
          timeout: 15000,
          headers: { "User-Agent": randomUserAgent() },
          params:
            keyword === "__latest__"
              ? { limit: 25, raw_json: 1 }
              : {
                  q: keyword,
                  restrict_sr: 1,
                  sort: "new",
                  t: redditTimeWindow(),
                  limit: 25,
                  raw_json: 1,
                },
        });

        results.push(
          ...mapRedditChildren(
            resp.data?.data?.children,
            keyword === "__latest__" ? `r/${subreddit}` : keyword,
            since
          )
        );

        await sleep(750);
      } catch (err) {
        logger.warn(`[Reddit] r/${subreddit} "${keyword}": ${err.message}`);
      }
    }
  }

  return results;
}

function mapRedditChildren(children = [], keyword, since) {
  return children
    .map((child) => child?.data)
    .filter((d) => d && !d.stickied && d.created_utc >= since)
    .map((d) => ({
      platform: "reddit",
      source_type: "api",
      username: d.author || "reddit_user",
      profile_url: d.author ? `https://reddit.com/user/${d.author}` : "",
      post_url: `https://reddit.com${d.permalink}`,
      content: `${d.title || ""}\n${d.selftext || ""}`.trim(),
      language: "en",
      engagement: {
        likes: d.ups || d.score || 0,
        comments: d.num_comments || 0,
        shares: 0,
        views: 0,
      },
      region: d.subreddit_name_prefixed || (d.subreddit ? `r/${d.subreddit}` : null),
      posted_at: new Date(d.created_utc * 1000),
      keywords: [keyword],
    }))
    .filter((post) => post.content && post.post_url);
}

function normalizeKeywords(keywords = []) {
  const list = Array.isArray(keywords) ? keywords : [];
  return [...new Set([...list, ...DEFAULT_KEYWORDS].map((k) => String(k).trim()).filter(Boolean))];
}

function configuredSubreddits() {
  const raw = process.env.REDDIT_SUBREDDITS;
  if (!raw) return DEFAULT_SUBREDDITS;
  return raw
    .split(",")
    .map((s) => s.trim().replace(/^r\//i, ""))
    .filter(Boolean);
}

function hasOAuthCredentials() {
  return Boolean(
    process.env.REDDIT_CLIENT_ID &&
      process.env.REDDIT_CLIENT_SECRET &&
      !process.env.REDDIT_CLIENT_ID.startsWith("your_") &&
      !process.env.REDDIT_CLIENT_SECRET.startsWith("your_")
  );
}

function lookbackDays() {
  return Number(process.env.SCRAPE_LOOKBACK_DAYS || 30);
}

function redditTimeWindow() {
  const days = lookbackDays();
  if (days <= 1) return "day";
  if (days <= 7) return "week";
  if (days <= 31) return "month";
  return "year";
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
