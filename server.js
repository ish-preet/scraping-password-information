/**
 * Social Media Intelligence Dashboard – Express Server
 * Entry point: initialises DB, Redis, BullMQ, Socket.IO, and HTTP server
 */

require("dotenv").config();
const http = require("http");
const app = require("./app");
const { connectMongo } = require("./config/database");
const { connectRedis } = require("./config/redis");
const { initWorkers } = require("./workers/workerManager");
const { initSocketServer } = require("./services/socketService");
const logger = require("./utils/logger");

const PORT = process.env.PORT || 5000;

async function bootstrap() {
  try {
    // Connect to MongoDB
    await connectMongo();
    logger.info("✅ MongoDB connected");

    // Connect to Redis
    await connectRedis();
    logger.info("✅ Redis connected");

    // Create HTTP server
    const server = http.createServer(app);

    // Attach Socket.IO for real-time updates
    initSocketServer(server);
    logger.info("✅ Socket.IO initialised");

    // Start BullMQ scraper workers
    await initWorkers();
    logger.info("✅ BullMQ workers started");

    server.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
      logger.info(`📡 Environment: ${process.env.NODE_ENV}`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      logger.info(`Received ${signal}. Shutting down…`);
      server.close(() => process.exit(0));
    };
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (err) {
    logger.error("Bootstrap failed:", err);
    process.exit(1);
  }
}

bootstrap();
