exports.buildPostQuery = ({ platform, sentiment, category, language, region, search, startDate, endDate, username, cluster_id }) => {
  const q = { is_spam: false };
  if (platform) q.platform = platform;
  if (sentiment) q["sentiment.label"] = sentiment;
  if (category) q.category = category;
  if (language) q.language = language;
  if (region) q.region = new RegExp(region, "i");
  if (username) q.username = new RegExp(username, "i");
  if (cluster_id) q.cluster_id = cluster_id;
  if (startDate || endDate) {
    q.posted_at = {};
    if (startDate) q.posted_at.$gte = new Date(startDate);
    if (endDate) q.posted_at.$lte = new Date(endDate);
    if (!startDate) q.posted_at.$gte = defaultSince();
  } else {
    q.posted_at = { $gte: defaultSince() };
  }
  if (search) q.$text = { $search: search };
  return q;
};
function defaultSince() {
  const days = Number(process.env.SCRAPE_LOOKBACK_DAYS || 30);
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}
exports.buildSortOptions = (sort = "-posted_at") => {
  const field = sort.startsWith("-") ? sort.slice(1) : sort;
  const dir = sort.startsWith("-") ? -1 : 1;
  return { [field]: dir };
};
