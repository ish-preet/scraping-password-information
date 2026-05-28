/**
 * Socket.IO Service
 * Emits real-time events to connected dashboard clients
 */

const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const logger = require("../utils/logger");

let _io = null;

function initSocketServer(httpServer) {
  _io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // JWT auth middleware for Socket.IO
  _io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication error"));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  _io.on("connection", (socket) => {
    logger.info(`[Socket] Client connected: ${socket.id}`);

    socket.on("subscribe_filters", (filters) => {
      // Join room based on filter combo (allows targeted events)
      const room = `filter:${JSON.stringify(filters)}`;
      socket.join(room);
    });

    socket.on("disconnect", () => {
      logger.info(`[Socket] Client disconnected: ${socket.id}`);
    });
  });

  return _io;
}

function emitUpdate(event, data) {
  if (!_io) return;
  _io.emit(event, { ...data, ts: new Date().toISOString() });
}

function getIO() {
  return _io;
}

module.exports = { initSocketServer, emitUpdate, getIO };
