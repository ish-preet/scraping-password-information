const logger = require("../utils/logger");
exports.errorHandler = (err, _req, res, _next) => {
  logger.error(err.stack || err.message);
  res.status(err.statusCode || 500).json({ error: err.message || "Internal server error" });
};
