const express = require("express");
const router = express.Router();
const { triggerScrape, getQueueStatus } = require("../controllers/scrapeController");
const { protect, restrict } = require("../middleware/auth");
router.post("/", protect, restrict("admin", "analyst"), triggerScrape);
router.get("/status", protect, getQueueStatus);
module.exports = router;
