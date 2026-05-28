// routes/auth.js
const express = require("express");
const router = express.Router();
const { register, login, me } = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const { body } = require("express-validator");
const { validate } = require("../middleware/validate");

router.post("/register", [
  body("name").notEmpty(),
  body("email").isEmail(),
  body("password").isLength({ min: 8 }),
  validate,
], register);
router.post("/login", [
  body("email").isEmail(),
  body("password").notEmpty(),
  validate,
], login);
router.get("/me", protect, me);

module.exports = router;
