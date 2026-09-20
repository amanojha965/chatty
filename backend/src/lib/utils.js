import jwt from "jsonwebtoken";

const JWT_EXPIRES_IN = "7d";
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Builds HttpOnly cookie options adapted for local HTTP vs production HTTPS requests.
 * @param {import("express").Request | undefined} req Incoming Express request.
 * @returns {import("express").CookieOptions} Cookie configuration object.
 */
export const getCookieOptions = (req) => {
  const forwardedProtoHeader = req?.headers?.["x-forwarded-proto"];
  const primaryProto =
    typeof forwardedProtoHeader === "string"
      ? forwardedProtoHeader.split(",")[0].trim().toLowerCase()
      : "";
  const isHttps = Boolean(req?.secure) || primaryProto === "https";
  const hostname = typeof req?.hostname === "string" ? req.hostname.toLowerCase() : "";
  const isLocalHost =
    Boolean(hostname) &&
    ["localhost", "127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(hostname);

  const isSecure =
    process.env.NODE_ENV !== "development" && (isHttps || !isLocalHost);

  return {
    httpOnly: true, // prevent XSS attacks cross-site scripting attacks
    sameSite: "strict", // CSRF attacks cross-site request forgery attacks
    secure: isSecure,
    path: "/",
  };
};

/**
 * Signs a JWT for the given user ID and attaches it as an HttpOnly cookie on the response.
 * @param {string | import("mongoose").Types.ObjectId} userId Authenticated user identifier.
 * @param {import("express").Response} res Express response object.
 * @returns {string} Signed JWT string.
 */
export const generateToken = (userId, res) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET environment variable is not defined");
  }

  const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });

  res.cookie("jwt", token, {
    ...getCookieOptions(res.req),
    maxAge: COOKIE_MAX_AGE_MS,
  });

  return token;
};
