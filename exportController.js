/**
 * Export Controller
 * /api/export/csv  – export posts as CSV
 * /api/export/pdf  – export summary report as PDF
 */

const { createObjectCsvWriter } = require("csv-writer");
const PDFDocument = require("pdfkit");
const path = require("path");
const fs = require("fs");
const os = require("os");
const Post = require("../models/Post");
const { buildPostQuery } = require("../utils/queryBuilder");
const logger = require("../utils/logger");

// ── CSV export ────────────────────────────────────────────────────────────────
exports.exportCSV = async (req, res, next) => {
  try {
    const query = buildPostQuery(req.query);
    const posts = await Post.find(query)
      .select("-embedding -translated_content")
      .sort("-posted_at")
      .limit(5000)
      .lean();

    const tmpFile = path.join(os.tmpdir(), `si_export_${Date.now()}.csv`);

    const writer = createObjectCsvWriter({
      path: tmpFile,
      header: [
        { id: "platform", title: "Platform" },
        { id: "username", title: "Username" },
        { id: "post_url", title: "URL" },
        { id: "content", title: "Content" },
        { id: "summary", title: "Summary" },
        { id: "category", title: "Category" },
        { id: "sentiment_label", title: "Sentiment" },
        { id: "sentiment_score", title: "Sentiment Score" },
        { id: "language", title: "Language" },
        { id: "region", title: "Region" },
        { id: "likes", title: "Likes" },
        { id: "comments", title: "Comments" },
        { id: "shares", title: "Shares" },
        { id: "posted_at", title: "Posted At" },
      ],
    });

    const records = posts.map((p) => ({
      platform: p.platform,
      username: p.username,
      post_url: p.post_url,
      content: (p.content || "").replace(/\n/g, " ").substring(0, 500),
      summary: p.summary || "",
      category: p.category,
      sentiment_label: p.sentiment?.label || "",
      sentiment_score: p.sentiment?.score || 0,
      language: p.language,
      region: p.region || "",
      likes: p.engagement?.likes || 0,
      comments: p.engagement?.comments || 0,
      shares: p.engagement?.shares || 0,
      posted_at: p.posted_at?.toISOString() || "",
    }));

    await writer.writeRecords(records);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="si_export_${Date.now()}.csv"`
    );

    const stream = fs.createReadStream(tmpFile);
    stream.pipe(res);
    stream.on("end", () => fs.unlinkSync(tmpFile));
  } catch (err) {
    next(err);
  }
};

// ── PDF report export ─────────────────────────────────────────────────────────
exports.exportPDF = async (req, res, next) => {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [total, byPlatform, bySentiment, topPosts] = await Promise.all([
      Post.countDocuments({ posted_at: { $gte: since }, is_spam: false }),
      Post.aggregate([
        { $match: { posted_at: { $gte: since }, is_spam: false } },
        { $group: { _id: "$platform", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Post.aggregate([
        { $match: { posted_at: { $gte: since }, is_spam: false } },
        { $group: { _id: "$sentiment.label", count: { $sum: 1 } } },
      ]),
      Post.find({ posted_at: { $gte: since }, is_spam: false })
        .sort("-posted_at")
        .limit(20)
        .lean(),
    ]);

    const doc = new PDFDocument({ margin: 50 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="si_report_${Date.now()}.pdf"`
    );
    doc.pipe(res);

    // ── Cover ────────────────────────────────────────────────────────────────
    doc
      .fontSize(24)
      .fillColor("#1a1a2e")
      .text("Social Media Intelligence Report", { align: "center" });
    doc.moveDown(0.5);
    doc.fontSize(12).fillColor("#666").text(`Generated: ${new Date().toUTCString()}`, { align: "center" });
    doc.moveDown(2);

    // ── Summary ───────────────────────────────────────────────────────────────
    doc.fontSize(16).fillColor("#000").text("24h Summary");
    doc.moveDown(0.5);
    doc.fontSize(11).text(`Total Posts Analysed: ${total}`);
    byPlatform.forEach((p) =>
      doc.text(`  • ${p._id}: ${p.count} posts`)
    );
    doc.moveDown();
    doc.text("Sentiment Breakdown:");
    bySentiment.forEach((s) =>
      doc.text(`  • ${s._id}: ${s.count}`)
    );
    doc.moveDown(2);

    // ── Top Posts ─────────────────────────────────────────────────────────────
    doc.fontSize(16).text("Top Posts (Last 24h)");
    doc.moveDown(0.5);
    topPosts.slice(0, 10).forEach((p, i) => {
      doc
        .fontSize(10)
        .fillColor("#333")
        .text(`${i + 1}. [${p.platform.toUpperCase()}] @${p.username}`, { continued: false });
      doc.fillColor("#555").text(p.summary || p.content.substring(0, 150));
      doc.fillColor("#999").text(`Sentiment: ${p.sentiment?.label}  Category: ${p.category}`);
      doc.moveDown(0.5);
    });

    doc.end();
  } catch (err) {
    next(err);
  }
};
