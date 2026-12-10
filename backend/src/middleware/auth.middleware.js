import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import { getCookieOptions } from "../lib/utils.js";

/**
 * Verifies the HttpOnly JWT cookie and attaches the authenticated user to req.user.
 * Clears stale auth cookies automatically when tokens are invalid or expired.
 */
export const protectRoute = async (req, res, next) => {
  try {
    const token = typeof req.cookies?.jwt === "string" ? req.cookies.jwt.trim() : "";

    if (!token) {
      return res.status(401).json({ message: "Unauthorized - No Token Provided" });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET environment variable is not defined");
      return res.status(500).json({ message: "Internal server error" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded?.userId || !mongoose.Types.ObjectId.isValid(decoded.userId)) {
      res.clearCookie("jwt", getCookieOptions(req));
      return res.status(401).json({ message: "Unauthorized - Invalid Token" });
    }

    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      res.clearCookie("jwt", getCookieOptions(req));
      return res.status(401).json({ message: "Unauthorized - User not found" });
    }

    req.user = user;

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      res.clearCookie("jwt", getCookieOptions(req));
      return res.status(401).json({ message: "Unauthorized - Token Expired" });
    }
    if (error.name === "JsonWebTokenError" || error.name === "NotBeforeError") {
      res.clearCookie("jwt", getCookieOptions(req));
      return res.status(401).json({ message: "Unauthorized - Invalid Token" });
    }
    console.error("Error in protectRoute middleware:", error.message);
    res.status(500).json({ message: "Internal server error" });
  }
};
