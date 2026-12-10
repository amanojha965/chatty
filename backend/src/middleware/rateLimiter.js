import rateLimit from "express-rate-limit";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

/** General rate limiter for API routes (300 requests per 15 minutes per IP). */
export const apiLimiter = rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: 300,
    skip: (req) => req.path === "/health",
    message: {
        success: false,
        message: "Too many requests, please try again later",
    },
    standardHeaders: true,
    legacyHeaders: false,
});

/** Strict rate limiter for login and signup endpoints (20 attempts per 15 minutes per IP). */
export const authLimiter = rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max: 20,
    message: {
        success: false,
        message: "Too many authentication attempts, try again after 15 minutes",
    },
    standardHeaders: true,
    legacyHeaders: false,
});
