/**
 * Posts Controller
 * GET /api/posts  – paginated, filtered list
 */

const Post = require("../models/Post");
const { getCached, setCache } = require("../services/cacheService");
const { emitUpdate } = require("../services/socketService");
const logger = require("../utils/logger");
const { buildPostQuery, buildSortOptions } = require("../utils/queryBuilder");

const PAGE_SIZE = 20;

/**
 * GET /api/posts
 * Query params: platform, sentiment, category, language, region,
 *               search, startDate, endDate, page, limit, sort,
 *               minEngagement, username
 */
exports.getPosts = async (req, res, next) => {
  try {
    const {
      platform,
      sentiment,
      category,
      language,
      region,
      search,
      startDate,
      endDate,
      page = 1,
      limit = PAGE_SIZE,
      sort = "-posted_at",
      minEngagement,
      username,
      cluster_id,
    } = req.query;

    const cacheKey = `posts:${JSON.stringify(req.query)}`;
    const cached = await getCached(cacheKey);
    if (cached) return res.json(cached);

    const query = buildPostQuery({
      platform, sentiment, category, language, region,
      search, startDate, endDate, minEngagement, username, cluster_id,
    });

    const skip = (Number(page) - 1) * Number(limit);
    const sortOpts = buildSortOptions(sort);

    const [posts, total] = await Promise.all([
      Post.find(query)
        .select("-embedding")
        .sort(sortOpts)
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Post.countDocuments(query),
    ]);

    const payload = {
      success: true,
      data: posts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    };

    await setCache(cacheKey, payload, 60); // 60s TTL
    return res.json(payload);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/posts/:id
 */
exports.getPost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id).select("-embedding");
    if (!post) return res.status(404).json({ error: "Post not found" });
    return res.json({ success: true, data: post });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/posts/:id  (admin only)
 */
exports.deletePost = async (req, res, next) => {
  try {
    await Post.findByIdAndDelete(req.params.id);
    emitUpdate("post_deleted", { id: req.params.id });
    return res.json({ success: true, message: "Post deleted" });
  } catch (err) {
    next(err);
  }
};
