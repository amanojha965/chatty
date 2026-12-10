import rateLimit from "express-rate-limit";

// General API limiter
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 300, // max 300 API requests per IP per 15 minutes
    message: {
        success: false,
        message: "Too many requests, please try again later",
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Strict limiter for auth routes (login/signup)
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // max 20 auth attempts per IP per 15 minutes
    message: {
        success: false,
        message: "Too many authentication attempts, try again after 15 minutes",
    },
    standardHeaders: true,
    legacyHeaders: false,
});