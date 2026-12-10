import jwt from "jsonwebtoken";

export const getCookieOptions = (req) => {
  const isHttps =
    Boolean(req?.secure) ||
    req?.headers?.["x-forwarded-proto"] === "https";
  const isLocalHost =
    Boolean(req) &&
    ["localhost", "127.0.0.1", "::1"].includes(req.hostname);

  const isSecure =
    process.env.NODE_ENV !== "development" && (isHttps || !isLocalHost);

  return {
    httpOnly: true, // prevent XSS attacks cross-site scripting attacks
    sameSite: "strict", // CSRF attacks cross-site request forgery attacks
    secure: isSecure,
    path: "/",
  };
};

export const generateToken = (userId, res) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET environment variable is not defined");
  }

  const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.cookie("jwt", token, {
    ...getCookieOptions(res.req),
    maxAge: 7 * 24 * 60 * 60 * 1000, // MS
  });

  return token;
};
