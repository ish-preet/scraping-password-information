const express = require("express");
const router = express.Router();
const { getAnalytics, getClusters } = require("../controllers/analyticsController");
const { protect } = require("../middleware/auth");
router.get("/", protect, getAnalytics);
router.get("/clusters", protect, getClusters);
module.exports = router;
