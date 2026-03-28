const mongoose = require("mongoose");

const EmotionData = require("../models/EmotionData");
const Activity = require("../models/Activity");
const Lesson = require("../models/Lesson");
const User = require("../models/User");

const ALLOWED_EMOTIONS = ["happy", "confused", "angry"];

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const asyncHandler = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (error) {
    if (error.statusCode && res.statusCode === 200) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

const ensureObjectId = (value, fieldName) => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw createHttpError(400, `Invalid ${fieldName}`);
  }
};

const normalizeRole = (role) => {
  if (!role) return "user";
  const normalized = String(role).toLowerCase().trim();
  return normalized === "student" ? "user" : normalized;
};

const normalizeEmotion = (emotion) => {
  if (!emotion) return "confused";

  const value = String(emotion).toLowerCase().trim();

  if (ALLOWED_EMOTIONS.includes(value)) return value;

  if (
    [
      "focused",
      "focus",
      "calm",
      "engaged",
      "good",
      "neutral",
      "surprise",
    ].includes(value)
  ) {
    return "happy";
  }

  if (
    [
      "fear",
      "sad",
      "bored",
      "tired",
      "frustrated",
      "stress",
      "stressed",
      "disgust",
      "angry",
    ].includes(value)
  ) {
    return "angry";
  }

  return "confused";
};

const parseWatchTime = (value) => {
  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed < 0) {
    throw createHttpError(400, "Watch time must be a non-negative number");
  }
  return parsed;
};

const getAuthenticatedUserId = (req) => {
  return (
    req.user?.id ||
    req.user?._id ||
    req.auth?.userId ||
    req.auth?.id ||
    req.auth?.sub ||
    null
  );
};

const ensureAuthenticatedUser = async (req) => {
  const authenticatedUserId = getAuthenticatedUserId(req);

  if (!authenticatedUserId) {
    throw createHttpError(401, "Authentication required");
  }

  ensureObjectId(authenticatedUserId, "authenticated user id");

  const user = await User.findById(authenticatedUserId).select(
    "name email role isBlocked",
  );

  if (!user) {
    throw createHttpError(401, "Authenticated user not found");
  }

  if (user.isBlocked) {
    throw createHttpError(403, "Access denied. Your account is blocked.");
  }

  return user;
};

const validateLessonAccess = async (lessonId) => {
  ensureObjectId(lessonId, "lesson id");

  const lesson = await Lesson.findById(lessonId).select(
    "_id moduleId title duration",
  );
  if (!lesson) {
    throw createHttpError(404, "Lesson not found");
  }

  return lesson;
};

const ensureStudentLikeAccess = (user) => {
  const role = normalizeRole(user.role);
  if (!["user", "admin"].includes(role)) {
    throw createHttpError(403, "You are not allowed to log tracking data.");
  }
};

exports.logEmotionData = asyncHandler(async (req, res) => {
  const user = await ensureAuthenticatedUser(req);
  ensureStudentLikeAccess(user);

  const { lessonId, emotion, timestamp } = req.body;

  if (!lessonId) {
    throw createHttpError(400, "lessonId is required");
  }

  await validateLessonAccess(lessonId);

  const normalizedEmotion = normalizeEmotion(emotion);

  const emotionEntry = await EmotionData.create({
    userId: user._id,
    lessonId,
    emotion: normalizedEmotion,
    timestamp: timestamp ? new Date(timestamp) : new Date(),
  });

  res.status(201).json({
    success: true,
    message: "Emotion tracking data logged successfully",
    data: emotionEntry,
  });
});

exports.logActivity = asyncHandler(async (req, res) => {
  const user = await ensureAuthenticatedUser(req);
  ensureStudentLikeAccess(user);

  const { lessonId, watchTime, completed } = req.body;

  if (!lessonId) {
    throw createHttpError(400, "lessonId is required");
  }

  const lesson = await validateLessonAccess(lessonId);
  const normalizedWatchTime = parseWatchTime(watchTime);

  const cappedWatchTime =
    typeof lesson.duration === "number" && lesson.duration > 0
      ? Math.min(normalizedWatchTime, lesson.duration)
      : normalizedWatchTime;

  const activity = await Activity.findOneAndUpdate(
    {
      userId: user._id,
      lessonId: lesson._id,
    },
    {
      $set: {
        userId: user._id,
        lessonId: lesson._id,
        watchTime: cappedWatchTime,
        completed:
          Boolean(completed) || cappedWatchTime >= Number(lesson.duration || 0),
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  res.status(200).json({
    success: true,
    message: "Activity tracking data saved successfully",
    data: activity,
  });
});

exports.getMyTrackingSummary = asyncHandler(async (req, res) => {
  const user = await ensureAuthenticatedUser(req);
  ensureStudentLikeAccess(user);

  const [emotionCount, activityCount, completedLessons] = await Promise.all([
    EmotionData.countDocuments({ userId: user._id }),
    Activity.countDocuments({ userId: user._id }),
    Activity.countDocuments({ userId: user._id, completed: true }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      userId: user._id,
      emotionLogs: emotionCount,
      activityLogs: activityCount,
      completedLessons,
    },
  });
});
