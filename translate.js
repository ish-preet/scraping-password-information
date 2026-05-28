const express = require("express");
const router = express.Router();
const { translatePost } = require("../services/nlpService");
const { protect } = require("../middleware/auth");
router.post("/", protect, async (req, res, next) => {
  try {
    const { postId, targetLang } = req.body;
    const translated = await translatePost(postId, targetLang);
    return res.json({ success: true, translated });
  } catch (err) { next(err); }
});
module.exports = router;
