const express = require("express");
const router = express.Router();
const Post = require("../models/Post");
const { protect } = require("../middleware/auth");
const { getCached, setCache } = require("../services/cacheService");

router.get("/", protect, async (req, res, next) => {
  try {
    const cached = await getCached("trending");
    if (cached) return res.json(cached);
    const days = Number(process.env.SCRAPE_LOOKBACK_DAYS || 30);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const trending = await Post.aggregate([
      { $match: { posted_at: { $gte: since }, is_spam: false } },
      { $unwind: "$keywords" },
      { $group: { _id: "$keywords", count: { $sum: 1 }, sentiment_pos: { $sum: { $cond: [{ $eq: ["$sentiment.label", "positive"] }, 1, 0] } } } },
      { $sort: { count: -1 } },
      { $limit: 15 },
    ]);
    const payload = { success: true, data: trending };
    await setCache("trending", payload, 120);
    return res.json(payload);
  } catch (err) { next(err); }
});
module.exports = router;
