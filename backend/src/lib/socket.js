import { Server } from "socket.io";
import http from "http";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import Message from "../models/message.model.js";

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  process.env.FRONTEND_URL,
].filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

// Track active socket IDs per userId to support multiple tabs/devices cleanly
const userSocketMap = new Map(); // Map<string, Set<string>>

/**
 * Parses a raw Cookie request header into a decoded key-value map.
 * @param {string} [cookieHeader] Raw Cookie header string.
 * @returns {Record<string, string>} Parsed cookie map.
 */
function parseCookies(cookieHeader = "") {
  if (typeof cookieHeader !== "string" || !cookieHeader) return {};
  return cookieHeader.split(";").reduce((acc, part) => {
    const idx = part.indexOf("=");
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (key) {
        try {
          acc[key] = decodeURIComponent(val);
        } catch {
          acc[key] = val;
        }
      }
    }
    return acc;
  }, {});
}

/**
 * Returns the Socket.IO room ID (userId) when the user has at least one active socket.
 * @param {string | import("mongoose").Types.ObjectId} userId Target user ID.
 * @returns {string | undefined} Room identifier if online, otherwise undefined.
 */
export function getReceiverSocketId(userId) {
  const key = userId ? String(userId) : "";
  const sockets = userSocketMap.get(key);
  return sockets && sockets.size > 0 ? key : undefined;
}

/**
 * Returns the list of currently online user IDs with active socket connections.
 * @returns {string[]} Array of online user IDs.
 */
export function getOnlineUserIds() {
  return Array.from(userSocketMap.keys());
}

io.use(async (socket, next) => {
  try {
    const cookies = parseCookies(socket.handshake.headers?.cookie || "");
    const token = cookies.jwt || socket.handshake.auth?.token;

    if (!token || !process.env.JWT_SECRET) {
      return next(new Error("Unauthorized"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.userId || !mongoose.Types.ObjectId.isValid(decoded.userId)) {
      return next(new Error("Unauthorized"));
    }

    const user = await User.findById(decoded.userId).select("_id").lean();
    if (!user) {
      return next(new Error("Unauthorized"));
    }

    socket.userId = user._id.toString();
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.userId;

  // Join personal room so events reach all active sessions/tabs of this user
  socket.join(userId);

  if (!userSocketMap.has(userId)) {
    userSocketMap.set(userId, new Set());
  }
  userSocketMap.get(userId).add(socket.id);

  io.emit("getOnlineUsers", getOnlineUserIds());

  socket.on("typing", ({ receiverId } = {}) => {
    if (!receiverId || !mongoose.Types.ObjectId.isValid(receiverId)) return;
    const targetId = String(receiverId);
    if (targetId === userId) return;
    io.to(targetId).emit("userTyping", { senderId: userId });
  });

  socket.on("stopTyping", ({ receiverId } = {}) => {
    if (!receiverId || !mongoose.Types.ObjectId.isValid(receiverId)) return;
    const targetId = String(receiverId);
    if (targetId === userId) return;
    io.to(targetId).emit("userStopTyping", { senderId: userId });
  });

  socket.on("markMessagesAsSeen", async ({ senderId } = {}) => {
    try {
      if (!senderId || !mongoose.Types.ObjectId.isValid(senderId)) return;
      if (String(senderId) === userId) return;
      const seenAt = new Date();
      const result = await Message.updateMany(
        { senderId, receiverId: userId, seen: { $ne: true } },
        { $set: { seen: true, seenAt } }
      );

      if (result.modifiedCount > 0) {
        io.to(String(senderId)).emit("messagesSeen", {
          receiverId: userId,
          seenAt,
        });
      }
    } catch (error) {
      console.error("Error in markMessagesAsSeen socket event:", error.message);
    }
  });

  socket.on("disconnect", () => {
    const sockets = userSocketMap.get(userId);
    if (sockets) {
      sockets.delete(socket.id);
      if (sockets.size === 0) {
        userSocketMap.delete(userId);
      }
    }
    io.emit("getOnlineUsers", getOnlineUserIds());
  });

  socket.on("error", (error) => {
    console.error("Socket client error:", error?.message || "Unknown error");
  });
});

export { io, app, server };
