/**
 * NLP Service Client
 * Calls the FastAPI NLP microservice to enrich a post with:
 * - language detection
 * - sentiment analysis
 * - category classification
 * - summarisation
 * - spam/gibberish detection
 * - embeddings (for clustering)
 */

const axios = require("axios");
const Post = require("../models/Post");
const { emitUpdate } = require("./socketService");
const logger = require("../utils/logger");

const NLP_BASE = process.env.NLP_SERVICE_URL || "http://nlp:8000";

async function runNLP(postId) {
  const post = await Post.findById(postId);
  if (!post) return;

  try {
    const resp = await axios.post(`${NLP_BASE}/analyse`, {
      id: postId,
      content: post.content,
    }, { timeout: 30000 });

    const r = resp.data;

    // Apply enrichment
    post.language = r.language || post.language;
    post.sentiment = {
      label: r.sentiment?.label || "neutral",
      score: r.sentiment?.score || 0,
    };
    post.category = r.category || post.category;
    post.summary = r.summary || post.summary;
    post.is_spam = r.is_spam || false;
    post.quality_score = r.quality_score || 1;

    if (r.embedding) post.embedding = r.embedding;
    if (r.cluster_id) post.cluster_id = r.cluster_id;
    if (r.keywords) post.keywords = r.keywords;

    await post.save();

    emitUpdate("post_enriched", {
      id: postId,
      sentiment: post.sentiment,
      category: post.category,
    });
  } catch (err) {
    logger.error(`[NLP] Post ${postId}: ${err.message}`);
  }
}

/**
 * Translate a post's content into target language
 */
async function translatePost(postId, targetLang) {
  const post = await Post.findById(postId);
  if (!post) throw new Error("Post not found");

  const resp = await axios.post(`${NLP_BASE}/translate`, {
    text: post.content,
    target_lang: targetLang,
  }, { timeout: 15000 });

  const translated = resp.data.translated;
  post.translated_content = post.translated_content || {};
  post.translated_content[targetLang] = translated;
  await post.save();

  return translated;
}

module.exports = { runNLP, translatePost };
