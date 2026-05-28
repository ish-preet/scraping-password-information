/**
 * Post Model
 * Stores every scraped social media post with full NLP metadata
 */

const mongoose = require("mongoose");

const engagementSchema = new mongoose.Schema(
  {
    likes: { type: Number, default: 0 },
    comments: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    retweets: { type: Number, default: 0 },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    // ── Source info ───────────────────────────────────────────────────────────
    platform: {
      type: String,
      required: true,
      enum: [
        "reddit",
        "twitter",
        "youtube",
        "linkedin",
        "instagram",
        "facebook",
        "tiktok",
        "news",
      ],
      index: true,
    },
    source_type: {
      type: String,
      enum: ["api", "scrape", "rss"],
      default: "api",
    },
    username: { type: String, required: true },
    profile_url: { type: String },
    post_url: { type: String, required: true, unique: true },

    // ── Content ───────────────────────────────────────────────────────────────
    content: { type: String, required: true },
    translated_content: {
      en: String,
      hi: String,
      pa: String,
      es: String,
      fr: String,
      de: String,
      ar: String,
      zh: String,
      ru: String,
      ja: String,
    },
    summary: { type: String, maxlength: 500 },

    // ── NLP metadata ──────────────────────────────────────────────────────────
    language: { type: String, default: "en", index: true },
    sentiment: {
      label: {
        type: String,
        enum: ["positive", "negative", "neutral"],
        default: "neutral",
        index: true,
      },
      score: { type: Number, min: -1, max: 1, default: 0 },
    },
    category: {
      type: String,
      enum: [
        "application",
        "renewal",
        "appointment",
        "tatkal",
        "visa",
        "travel_issues",
        "government_announcements",
        "scam_fraud",
        "news",
        "personal_experiences",
        "other",
      ],
      default: "other",
      index: true,
    },
    keywords: [{ type: String }],
    cluster_id: { type: String, index: true },
    embedding: { type: [Number], select: false }, // stored but not returned by default

    // ── Engagement ────────────────────────────────────────────────────────────
    engagement: engagementSchema,

    // ── Geo ───────────────────────────────────────────────────────────────────
    region: { type: String, index: true },
    country_code: { type: String },

    // ── Timestamps ────────────────────────────────────────────────────────────
    posted_at: { type: Date, required: true, index: true },
    fetched_at: { type: Date, default: Date.now },

    // ── Quality flags ─────────────────────────────────────────────────────────
    is_spam: { type: Boolean, default: false, index: true },
    is_duplicate: { type: Boolean, default: false },
    quality_score: { type: Number, min: 0, max: 1, default: 1 },

    // ── Search ────────────────────────────────────────────────────────────────
    search_text: { type: String, index: "text" }, // combined searchable field
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
postSchema.index({ posted_at: -1, platform: 1 });
postSchema.index({ posted_at: -1, category: 1 });
postSchema.index({ posted_at: -1, sentiment: 1 });
postSchema.index({ cluster_id: 1, posted_at: -1 });
postSchema.index(
  { search_text: "text", "translated_content.en": "text", summary: "text" },
  { name: "full_text_idx" }
);

// ── Pre-save: build combined search_text field ────────────────────────────────
postSchema.pre("save", function (next) {
  this.search_text = [
    this.content,
    this.summary,
    this.username,
    ...(this.keywords || []),
  ]
    .filter(Boolean)
    .join(" ")
    .substring(0, 5000);
  next();
});

// ── Virtual: engagement_total ─────────────────────────────────────────────────
postSchema.virtual("engagement_total").get(function () {
  if (!this.engagement) return 0;
  return (
    (this.engagement.likes || 0) +
    (this.engagement.comments || 0) +
    (this.engagement.shares || 0) +
    (this.engagement.views || 0) / 100 // views weighted lower
  );
});

module.exports = mongoose.model("Post", postSchema);
