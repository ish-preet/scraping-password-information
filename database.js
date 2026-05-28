const mongoose = require("mongoose");
const logger = require("../utils/logger");
exports.connectMongo = async () => {
  const uri = process.env.MONGODB_URI || "mongodb://admin:secret@mongo:27017/social_intel?authSource=admin";
  await mongoose.connect(uri, { maxPoolSize: 20, serverSelectionTimeoutMS: 5000 });
  logger.info("MongoDB connected: " + mongoose.connection.host);
};
