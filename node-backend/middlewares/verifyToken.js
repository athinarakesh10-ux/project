const jwt = require("jsonwebtoken");

const createUnauthorizedError = (message) => {
  const error = new Error(message);
  error.statusCode = 401;
  return error;
};

const normalizeRole = (role) => {
  if (!role) return null;
  const normalized = String(role).toLowerCase().trim();
  return normalized === "student" ? "user" : normalized;
};

const getBearerToken = (req) => {
  const authHeader =
    req.header("authorization") || req.header("Authorization") || "";

  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }

  return authHeader.slice(7).trim();
};

const getVerificationConfig = () => {
  const secret = process.env.JWT_SECRET;
  const publicKey = process.env.JWT_PUBLIC_KEY;
  const issuer = process.env.JWT_ISSUER;
  const audience = process.env.JWT_AUDIENCE;
  const algorithm = process.env.JWT_ALGORITHM;

  if (publicKey) {
    return {
      key: publicKey.replace(/\\n/g, "\n"),
      options: {
        algorithms: algorithm ? [algorithm] : ["RS256"],
        issuer: issuer || undefined,
        audience: audience || undefined,
      },
    };
  }

  if (secret) {
    return {
      key: secret,
      options: {
        algorithms: algorithm ? [algorithm] : ["HS256"],
        issuer: issuer || undefined,
        audience: audience || undefined,
      },
    };
  }

  throw createUnauthorizedError(
    "JWT verification is not configured. Set JWT_SECRET or JWT_PUBLIC_KEY.",
  );
};

const extractUserId = (payload) => {
  const candidates = [
    payload?.sub,
    payload?.user_id,
    payload?.userId,
    payload?.id,
    payload?._id,
  ];

  for (const value of candidates) {
    if (value) return String(value);
  }

  return null;
};

const extractRole = (payload) => {
  const candidates = [
    payload?.role,
    payload?.user_role,
    payload?.userRole,
    payload?.permissions?.role,
  ];

  for (const value of candidates) {
    if (value) return normalizeRole(value);
  }

  return null;
};

const verifyToken = (req, res, next) => {
  try {
    const token = getBearerToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Missing Bearer token.",
      });
    }

    const { key, options } = getVerificationConfig();
    const payload = jwt.verify(token, key, options);

    const userId = extractUserId(payload);
    const role = extractRole(payload);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication failed. Token payload is missing a user id.",
      });
    }

    req.auth = {
      token,
      payload,
      userId,
      role,
    };

    req.user = {
      id: userId,
      _id: userId,
      role,
    };

    return next();
  } catch (error) {
    const isJwtError =
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError";

    if (isJwtError) {
      return res.status(401).json({
        success: false,
        message:
          error.name === "TokenExpiredError"
            ? "Authentication failed. Token expired."
            : "Authentication failed. Invalid token.",
      });
    }

    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || "Authentication failed.",
    });
  }
};

const extractAuthContext = (req) => ({
  token: req.auth?.token || null,
  payload: req.auth?.payload || null,
  userId: req.auth?.userId || req.user?.id || req.user?._id || null,
  role: req.auth?.role || req.user?.role || null,
});

module.exports = {
  verifyToken,
  extractAuthContext,
  getBearerToken,
  normalizeRole,
};
