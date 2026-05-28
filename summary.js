const express = require("express");
const router = express.Router();
const axios = require("axios");
const { protect } = require("../middleware/auth");
router.post("/", protect, async (req, res, next) => {
  try {
    const { text } = req.body;
    const resp = await axios.post(`${process.env.NLP_SERVICE_URL || "http://nlp:8000"}/summarise`, { text });
    return res.json({ success: true, summary: resp.data.summary });
  } catch (err) { next(err); }
});
module.exports = router;
