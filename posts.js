// routes/posts.js
const express = require("express");
const router = express.Router();
const { getPosts, getPost, deletePost } = require("../controllers/postsController");
const { protect, restrict } = require("../middleware/auth");
router.get("/", protect, getPosts);
router.get("/:id", protect, getPost);
router.delete("/:id", protect, restrict("admin"), deletePost);
module.exports = router;
