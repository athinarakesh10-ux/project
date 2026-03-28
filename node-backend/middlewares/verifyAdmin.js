const mongoose = require("mongoose");
const User = require("../models/User");
const { verifyToken, extractAuthContext } = require("./verifyToken");

const normalizeRole = (role) => {
  if (!role) return null;
  const normalized = String(role).toLowerCase().trim();
  return normalized === "student" ? "user" : normalized;
};

const createAuthError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getRequestUserId = (req) => {
  const authContext = extractAuthContext(req);
  return authContext.userId || null;
};

const verifyAdmin = async (req, res, next) => {
  try {
    verifyToken(req, res, async (tokenError) => {
      if (tokenError) {
        return next(tokenError);
      }

      try {
        const userId = getRequestUserId(req);

        if (!userId) {
          return res.status(401).json({
            success: false,
            message: "Admin access denied. Missing verified user identity.",
          });
        }

        if (!mongoose.Types.ObjectId.isValid(userId)) {
          return res.status(401).json({
            success: false,
            message: "Admin access denied. Invalid authenticated user id.",
          });
        }

        const user = await User.findById(userId).select(
          "name email role isBlocked",
        );

        if (!user) {
          return res.status(401).json({
            success: false,
            message: "Admin access denied. User not found.",
          });
        }

        if (user.isBlocked) {
          return res.status(403).json({
            success: false,
            message: "Access denied. Your account is blocked.",
          });
        }

        const databaseRole = normalizeRole(user.role);
        const tokenRole = normalizeRole(req.auth?.role);

        if (tokenRole && tokenRole !== databaseRole) {
          return next(
            createAuthError(
              403,
              "Access denied. Authenticated role does not match database role.",
            ),
          );
        }

        if (databaseRole !== "admin") {
          return res.status(403).json({
            success: false,
            message: "Access denied. Admins only.",
          });
        }

        req.admin = {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        };

        return next();
      } catch (error) {
        return next(error);
      }
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = verifyAdmin;
