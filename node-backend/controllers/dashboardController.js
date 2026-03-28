const mongoose = require("mongoose");

const User = require("../models/User");
const Course = require("../models/Course");
const Module = require("../models/Module");
const Lesson = require("../models/Lesson");
const EmotionData = require("../models/EmotionData");
const Activity = require("../models/Activity");
const EmotionLog = require("../models/EmotionLog");
const UserStat = require("../models/UserStat");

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

  if (["happy", "confused", "angry"].includes(value)) return value;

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

const emotionToFocusScore = (emotion) => {
  switch (normalizeEmotion(emotion)) {
    case "happy":
      return 85;
    case "confused":
      return 45;
    case "angry":
      return 25;
    default:
      return 50;
  }
};

const startOfDay = (date) => {
  const clone = new Date(date);
  clone.setHours(0, 0, 0, 0);
  return clone;
};

const formatTimeLabel = (date) =>
  new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

const formatDayLabel = (date) =>
  new Date(date).toLocaleDateString([], {
    weekday: "short",
  });

const getUserOrThrow = async (userId) => {
  ensureObjectId(userId, "user id");

  const user = await User.findById(userId).select(
    "name email role isBlocked createdAt",
  );

  if (!user) {
    throw createHttpError(404, "User not found");
  }

  if (user.isBlocked) {
    throw createHttpError(403, "Access denied. User account is blocked.");
  }

  return user;
};

const buildEmotionEntries = async (userId) => {
  const emotionDocs = await EmotionData.find({ userId })
    .sort({ timestamp: 1 })
    .lean();

  if (emotionDocs.length) {
    return emotionDocs.map((item) => ({
      emotion: normalizeEmotion(item.emotion),
      focus: emotionToFocusScore(item.emotion),
      timestamp: item.timestamp,
      source: "emotion-data",
      lessonId: item.lessonId,
    }));
  }

  const legacyLogs = await EmotionLog.find({ userId })
    .sort({ timestamp: 1 })
    .lean();

  return legacyLogs.map((item) => ({
    emotion: normalizeEmotion(item.emotion),
    focus: Number(item.focus) || emotionToFocusScore(item.emotion),
    timestamp: item.timestamp,
    source: "emotion-log",
    lessonId: null,
  }));
};

const getDashboardMetrics = async (userId) => {
  const [activities, emotionEntries, legacyStats] = await Promise.all([
    Activity.find({ userId }).sort({ updatedAt: 1, createdAt: 1 }).lean(),
    buildEmotionEntries(userId),
    UserStat.findOne({ userId }).lean(),
  ]);

  const timeSpent = Number(
    activities
      .reduce((sum, item) => sum + (Number(item.watchTime) || 0), 0)
      .toFixed(2),
  );

  const topicsMastered = activities.filter((item) => item.completed).length;

  const focusScores = emotionEntries.map((item) => Number(item.focus) || 0);
  const focusScore = focusScores.length
    ? Number(
        (
          focusScores.reduce((sum, value) => sum + value, 0) /
          focusScores.length
        ).toFixed(2),
      )
    : Number(legacyStats?.focus_score || 0);

  const latestEmotion = emotionEntries.length
    ? emotionEntries[emotionEntries.length - 1]
    : null;

  const focusScoreLive = latestEmotion
    ? Number(latestEmotion.focus || 0)
    : Number(legacyStats?.focus_score || 0);

  const currentEmotion = latestEmotion ? latestEmotion.emotion : "neutral";

  const uniqueDays = new Set(
    activities.map((item) =>
      startOfDay(item.updatedAt || item.createdAt).toISOString(),
    ),
  );

  let streak = 0;
  if (uniqueDays.size) {
    let cursor = startOfDay(new Date());
    while (uniqueDays.has(cursor.toISOString())) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  if (!streak && legacyStats?.streak) {
    streak = Number(legacyStats.streak) || 0;
  }

  const graphData = emotionEntries.slice(-6).map((item) => ({
    time: formatTimeLabel(item.timestamp),
    focus: Number(item.focus) || 0,
    emotion: item.emotion,
    focusLevel: Number(item.focus) || 0,
  }));

  return {
    activities,
    emotionEntries,
    metrics: {
      focusScore,
      timeSpent,
      streak,
      topicsMastered,
      currentEmotion,
      focusScoreLive,
      graphData,
    },
  };
};

const getOrderedLessons = async () => {
  const courses = await Course.find().sort({ createdAt: 1 }).lean();
  const courseIds = courses.map((item) => item._id);

  const modules = courseIds.length
    ? await Module.find({ courseId: { $in: courseIds } })
        .sort({ createdAt: 1 })
        .lean()
    : [];

  const moduleIds = modules.map((item) => item._id);

  const lessons = moduleIds.length
    ? await Lesson.find({ moduleId: { $in: moduleIds } })
        .sort({ createdAt: 1 })
        .lean()
    : [];

  const moduleMap = new Map(modules.map((item) => [String(item._id), item]));
  const courseMap = new Map(courses.map((item) => [String(item._id), item]));
  const moduleIndexMap = new Map(
    modules.map((item, index) => [String(item._id), index]),
  );
  const lessonIndexMap = new Map(
    lessons.map((item, index) => [String(item._id), index]),
  );

  const orderedLessons = lessons.map((lesson, index) => {
    const moduleDoc = moduleMap.get(String(lesson.moduleId)) || null;
    const courseDoc = moduleDoc
      ? courseMap.get(String(moduleDoc.courseId)) || null
      : null;

    return {
      ...lesson,
      sequence: index,
      module: moduleDoc,
      course: courseDoc,
      moduleSequence: moduleDoc
        ? moduleIndexMap.get(String(moduleDoc._id)) || 0
        : 0,
      lessonSequence: lessonIndexMap.get(String(lesson._id)) || index,
    };
  });

  return {
    courses,
    modules,
    lessons: orderedLessons,
  };
};

const buildRecommendation = async (userId) => {
  const [{ activities, emotionEntries }, orderedContent] = await Promise.all([
    getDashboardMetrics(userId),
    getOrderedLessons(),
  ]);

  const lessonMap = new Map(
    orderedContent.lessons.map((lesson) => [String(lesson._id), lesson]),
  );

  const latestActivity = activities.length
    ? [...activities].sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt).getTime() -
          new Date(a.updatedAt || a.createdAt).getTime(),
      )[0]
    : null;

  const latestEmotion = emotionEntries.length
    ? emotionEntries[emotionEntries.length - 1]
    : null;

  if (!orderedContent.lessons.length) {
    return {
      suggestion:
        "No lessons are available yet. Ask your admin to publish course content.",
      action: "wait_for_content",
      lesson: null,
    };
  }

  if (latestActivity) {
    const currentLesson =
      lessonMap.get(String(latestActivity.lessonId)) || null;

    if (currentLesson && !latestActivity.completed) {
      if (
        latestEmotion &&
        ["confused", "angry"].includes(latestEmotion.emotion)
      ) {
        return {
          suggestion: `You seemed ${latestEmotion.emotion} during ${currentLesson.title}. Rewatch this lesson slowly before moving on.`,
          action: "review_current_lesson",
          lesson: {
            id: currentLesson._id,
            title: currentLesson.title,
            moduleTitle: currentLesson.module?.title || null,
            courseTitle: currentLesson.course?.title || null,
          },
        };
      }

      return {
        suggestion: `Continue ${currentLesson.title} to finish the lesson before moving ahead.`,
        action: "continue_current_lesson",
        lesson: {
          id: currentLesson._id,
          title: currentLesson.title,
          moduleTitle: currentLesson.module?.title || null,
          courseTitle: currentLesson.course?.title || null,
        },
      };
    }

    if (currentLesson) {
      const nextLesson = orderedContent.lessons.find(
        (lesson) => lesson.sequence > currentLesson.sequence,
      );

      if (nextLesson) {
        return {
          suggestion: `Great job finishing ${currentLesson.title}. Your next recommended lesson is ${nextLesson.title}.`,
          action: "next_lesson",
          lesson: {
            id: nextLesson._id,
            title: nextLesson.title,
            moduleTitle: nextLesson.module?.title || null,
            courseTitle: nextLesson.course?.title || null,
          },
        };
      }
    }
  }

  const firstLesson = orderedContent.lessons[0];

  return {
    suggestion: `Start with ${firstLesson.title} to build momentum in ${firstLesson.course?.title || "your course"}.`,
    action: "start_first_lesson",
    lesson: {
      id: firstLesson._id,
      title: firstLesson.title,
      moduleTitle: firstLesson.module?.title || null,
      courseTitle: firstLesson.course?.title || null,
    },
  };
};

const buildProgressPayload = async (userId) => {
  const [{ activities, emotionEntries, metrics }, orderedContent] =
    await Promise.all([getDashboardMetrics(userId), getOrderedLessons()]);

  const totalCompleted = activities.filter((item) => item.completed).length;
  const streak = Number(metrics.streak || 0);
  const points = totalCompleted * 50 + streak * 10;

  const today = startOfDay(new Date());
  const dayLabels = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    dayLabels.push(date);
  }

  const performanceData = dayLabels.map((date) => {
    const start = startOfDay(date);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const dayActivities = activities.filter((item) => {
      const timestamp = new Date(item.updatedAt || item.createdAt);
      return timestamp >= start && timestamp < end;
    });

    const dayEmotionEntries = emotionEntries.filter((item) => {
      const timestamp = new Date(item.timestamp);
      return timestamp >= start && timestamp < end;
    });

    const focus =
      dayEmotionEntries.length > 0
        ? Number(
            (
              dayEmotionEntries.reduce(
                (sum, item) => sum + (Number(item.focus) || 0),
                0,
              ) / dayEmotionEntries.length
            ).toFixed(2),
          )
        : 0;

    return {
      day: formatDayLabel(date),
      focus,
      completed: dayActivities.filter((item) => item.completed).length,
    };
  });

  const emotionBuckets = [
    { emotion: "Happy", key: "happy" },
    { emotion: "Confused", key: "confused" },
    { emotion: "Angry", key: "angry" },
  ];

  const emotionImpactData = emotionBuckets.map(({ emotion, key }) => {
    const entries = emotionEntries.filter((item) => item.emotion === key);
    const performance =
      entries.length > 0
        ? Number(
            (
              entries.reduce(
                (sum, item) => sum + (Number(item.focus) || 0),
                0,
              ) / entries.length
            ).toFixed(2),
          )
        : 0;

    return {
      emotion,
      performance,
    };
  });

  const emotionTimeline = emotionEntries.slice(-20).map((item) => ({
    time: formatTimeLabel(item.timestamp),
    score: Number(item.focus) || 0,
    emotion: item.emotion.charAt(0).toUpperCase() + item.emotion.slice(1),
  }));

  return {
    gamification: {
      points,
      streak,
    },
    performanceData,
    emotionImpactData,
    emotionTimeline,
    totals: {
      totalLessons: orderedContent.lessons.length,
      completedLessons: totalCompleted,
      timeSpent: metrics.timeSpent,
      focusScore: metrics.focusScore,
    },
  };
};

exports.getDashboardData = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  await getUserOrThrow(userId);
  const { metrics } = await getDashboardMetrics(userId);

  res.status(200).json({
    focusScore: metrics.focusScore,
    timeSpent: metrics.timeSpent,
    streak: metrics.streak,
    topicsMastered: metrics.topicsMastered,
    currentEmotion: metrics.currentEmotion,
    focusScoreLive: metrics.focusScoreLive,
    graphData: metrics.graphData,

    // backward-compatible legacy keys
    focus_score: metrics.focusScore,
    time_spent: metrics.timeSpent,
    topics_mastered: metrics.topicsMastered,
    current_emotion: metrics.currentEmotion,
    focus_score_live: metrics.focusScoreLive,
    graph_data: metrics.graphData.map((item) => ({
      time: item.time,
      focus: item.focus,
    })),
  });
});

exports.getUserProfile = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const user = await getUserOrThrow(userId);

  res.status(200).json({
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    role: normalizeRole(user.role),
    createdAt: user.createdAt,
  });
});

exports.getEmotionLogs = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  await getUserOrThrow(userId);
  const { emotionEntries } = await getDashboardMetrics(userId);

  const logs = emotionEntries.slice(-12).map((item) => ({
    time: formatTimeLabel(item.timestamp),
    emotion: item.emotion,
    focus: Number(item.focus) || 0,
    focusLevel: Number(item.focus) || 0,
    timestamp: item.timestamp,
    lessonId: item.lessonId || null,
  }));

  res.status(200).json({
    success: true,
    logs,
  });
});

exports.getCurrentEmotion = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  await getUserOrThrow(userId);
  const { emotionEntries, metrics } = await getDashboardMetrics(userId);

  const latestEmotion = emotionEntries.length
    ? emotionEntries[emotionEntries.length - 1]
    : null;

  res.status(200).json({
    emotion: latestEmotion ? latestEmotion.emotion : "neutral",
    focusLevel: latestEmotion
      ? Number(latestEmotion.focus) || 0
      : Number(metrics.focusScoreLive || 0),
    timestamp: latestEmotion ? latestEmotion.timestamp : null,
  });
});

exports.getRecommendedLesson = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  await getUserOrThrow(userId);
  const recommendation = await buildRecommendation(userId);

  res.status(200).json(recommendation);
});

exports.getProgressData = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  await getUserOrThrow(userId);
  const progress = await buildProgressPayload(userId);

  res.status(200).json(progress);
});
