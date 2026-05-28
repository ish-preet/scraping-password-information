/**
 * Analytics Controller
 * Aggregated metrics for dashboard charts
 */

const Post = require("../models/Post");
const { getCached, setCache } = require("../services/cacheService");

const CACHE_TTL = 120; // 2 minutes

// ── Helper: get default analytics window ──────────────────────────────────────
const defaultSince = () => {
  const days = Number(process.env.SCRAPE_LOOKBACK_DAYS || 30);
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
};

/**
 * GET /api/analytics
 * Returns summary cards + all chart data in a single call
 */
exports.getAnalytics = async (req, res, next) => {
  try {
    const cacheKey = "analytics:main";
    const cached = await getCached(cacheKey);
    if (cached) return res.json(cached);

    const since = defaultSince();

    const [
      totalPosts,
      byPlatform,
      bySentiment,
      byCategory,
      byLanguage,
      byRegion,
      hourlyVolume,
      topEngaged,
    ] = await Promise.all([
      // Total post count
      Post.countDocuments({ posted_at: { $gte: since }, is_spam: false }),

      // Posts per platform
      Post.aggregate([
        { $match: { posted_at: { $gte: since }, is_spam: false } },
        { $group: { _id: "$platform", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Posts per sentiment
      Post.aggregate([
        { $match: { posted_at: { $gte: since }, is_spam: false } },
        { $group: { _id: "$sentiment.label", count: { $sum: 1 } } },
      ]),

      // Posts per category
      Post.aggregate([
        { $match: { posted_at: { $gte: since }, is_spam: false } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Posts per language (top 10)
      Post.aggregate([
        { $match: { posted_at: { $gte: since }, is_spam: false } },
        { $group: { _id: "$language", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // Posts per region (top 15)
      Post.aggregate([
        { $match: { posted_at: { $gte: since }, is_spam: false, region: { $ne: null } } },
        { $group: { _id: "$region", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 15 },
      ]),

      // Hourly volume
      Post.aggregate([
        { $match: { posted_at: { $gte: since }, is_spam: false } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%dT%H:00:00Z", date: "$posted_at" },
            },
            count: { $sum: 1 },
            positive: {
              $sum: { $cond: [{ $eq: ["$sentiment.label", "positive"] }, 1, 0] },
            },
            negative: {
              $sum: { $cond: [{ $eq: ["$sentiment.label", "negative"] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Top 5 most engaged posts
      Post.find({ posted_at: { $gte: since }, is_spam: false })
        .select("content summary platform username engagement sentiment posted_at")
        .sort({ "engagement.likes": -1, "engagement.comments": -1 })
        .limit(5)
        .lean(),
    ]);

    // Calculate sentiment scores for summary card
    const sentimentMap = bySentiment.reduce((acc, s) => {
      acc[s._id] = s.count;
      return acc;
    }, {});
    const positiveRate = totalPosts
      ? ((sentimentMap.positive || 0) / totalPosts) * 100
      : 0;

    const payload = {
      success: true,
      data: {
        summary: {
          total_posts: totalPosts,
          positive_rate: Math.round(positiveRate),
          negative_count: sentimentMap.negative || 0,
          neutral_count: sentimentMap.neutral || 0,
        },
        by_platform: byPlatform,
        by_sentiment: bySentiment,
        by_category: byCategory,
        by_language: byLanguage,
        by_region: byRegion,
        hourly_volume: hourlyVolume,
        top_engaged: topEngaged,
      },
    };

    await setCache(cacheKey, payload, CACHE_TTL);
    return res.json(payload);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/analytics/clusters
 * Returns cluster summary (topic groups)
 */
exports.getClusters = async (req, res, next) => {
  try {
    const since = defaultSince();
    const cacheKey = "analytics:clusters";
    const cached = await getCached(cacheKey);
    if (cached) return res.json(cached);

    const clusters = await Post.aggregate([
      {
        $match: {
          posted_at: { $gte: since },
          is_spam: false,
          cluster_id: { $ne: null },
        },
      },
      {
        $group: {
          _id: "$cluster_id",
          count: { $sum: 1 },
          platforms: { $addToSet: "$platform" },
          sentiments: { $push: "$sentiment.label" },
          sample_post: { $first: "$summary" },
          top_category: { $first: "$category" },
          latest: { $max: "$posted_at" },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 20 },
    ]);

    const payload = { success: true, data: clusters };
    await setCache(cacheKey, payload, CACHE_TTL);
    return res.json(payload);
  } catch (err) {
    next(err);
  }
};
