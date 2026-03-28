const mongoose = require("mongoose");
const { Readable } = require("stream");

const Course = require("../models/Course");
const Module = require("../models/Module");
const Lesson = require("../models/Lesson");
const User = require("../models/User");
const EmotionData = require("../models/EmotionData");
const Activity = require("../models/Activity");
const EmotionLog = require("../models/EmotionLog");
const UserStat = require("../models/UserStat");
const AdminSetting = require("../models/AdminSetting");
const {
  cloudinary,
  assertCloudinaryConfigured,
} = require("../config/cloudinary");

const ALLOWED_EMOTIONS = ["happy", "confused", "angry"];

const isValidObjectId = (value) => mongoose.Types.ObjectId.isValid(value);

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

const normalizeRole = (role) => {
  if (!role) return "user";
  const normalized = String(role).toLowerCase().trim();
  if (normalized === "student") return "user";
  return normalized;
};

const normalizeEmotion = (emotion) => {
  if (!emotion) return "confused";
  const value = String(emotion).toLowerCase().trim();

  if (ALLOWED_EMOTIONS.includes(value)) return value;
  if (
    ["neutral", "focused", "focus", "calm", "engaged", "good"].includes(value)
  )
    return "happy";
  if (
    [
      "sad",
      "bored",
      "tired",
      "anxious",
      "frustrated",
      "fear",
      "afraid",
    ].includes(value)
  )
    return "angry";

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

const ensureObjectId = (value, fieldName) => {
  if (!isValidObjectId(value)) {
    throw createHttpError(400, `Invalid ${fieldName}`);
  }
};

const parseDuration = (value) => {
  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed < 0) {
    throw createHttpError(400, "Duration must be a non-negative number");
  }
  return parsed;
};

const parseWatchTime = (value) => {
  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed < 0) {
    throw createHttpError(400, "Watch time must be a non-negative number");
  }
  return parsed;
};

const formatPercentages = (counts) => {
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);

  if (!total) {
    return {
      happy: 0,
      confused: 0,
      angry: 0,
    };
  }

  return {
    happy: Number(((counts.happy / total) * 100).toFixed(2)),
    confused: Number(((counts.confused / total) * 100).toFixed(2)),
    angry: Number(((counts.angry / total) * 100).toFixed(2)),
  };
};

const uploadBufferToCloudinary = (buffer, options = {}) =>
  new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "video",
        folder:
          process.env.CLOUDINARY_VIDEO_FOLDER || "emotion-adaptive-lessons",
        ...options,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      },
    );

    Readable.from(buffer).pipe(uploadStream);
  });

const getEmotionSummaryFromLegacyLogs = async () => {
  const logs = await EmotionLog.find({}, "emotion").lean();
  const counts = { happy: 0, confused: 0, angry: 0 };

  logs.forEach((log) => {
    counts[normalizeEmotion(log.emotion)] += 1;
  });

  return formatPercentages(counts);
};

const getEmotionSummary = async () => {
  const emotionDocs = await EmotionData.find({}, "emotion").lean();

  if (!emotionDocs.length) {
    return getEmotionSummaryFromLegacyLogs();
  }

  const counts = { happy: 0, confused: 0, angry: 0 };
  emotionDocs.forEach((item) => {
    counts[normalizeEmotion(item.emotion)] += 1;
  });

  return formatPercentages(counts);
};

const getAverageFocusScore = async () => {
  const emotionDocs = await EmotionData.find({}, "emotion").lean();

  if (emotionDocs.length) {
    const total = emotionDocs.reduce(
      (sum, item) => sum + emotionToFocusScore(item.emotion),
      0,
    );
    return Number((total / emotionDocs.length).toFixed(2));
  }

  const stats = await UserStat.find({}, "focus_score").lean();
  if (stats.length) {
    const total = stats.reduce(
      (sum, item) => sum + (Number(item.focus_score) || 0),
      0,
    );
    return Number((total / stats.length).toFixed(2));
  }

  const logs = await EmotionLog.find({}, "focus").lean();
  if (!logs.length) return 0;

  const total = logs.reduce((sum, item) => sum + (Number(item.focus) || 0), 0);
  return Number((total / logs.length).toFixed(2));
};

const buildDifficultTopics = async () => {
  const pipeline = [
    {
      $lookup: {
        from: "lessons",
        localField: "lessonId",
        foreignField: "_id",
        as: "lesson",
      },
    },
    { $unwind: "$lesson" },
    {
      $lookup: {
        from: "modules",
        localField: "lesson.moduleId",
        foreignField: "_id",
        as: "module",
      },
    },
    { $unwind: "$module" },
    {
      $match: {
        emotion: { $in: ["confused", "angry"] },
      },
    },
    {
      $group: {
        _id: "$module._id",
        moduleTitle: { $first: "$module.title" },
        courseId: { $first: "$module.courseId" },
        issueCount: { $sum: 1 },
        confusedCount: {
          $sum: {
            $cond: [{ $eq: ["$emotion", "confused"] }, 1, 0],
          },
        },
        angryCount: {
          $sum: {
            $cond: [{ $eq: ["$emotion", "angry"] }, 1, 0],
          },
        },
      },
    },
    {
      $sort: {
        issueCount: -1,
      },
    },
    {
      $limit: 5,
    },
  ];

  const results = await EmotionData.aggregate(pipeline);

  return results.map((item) => ({
    moduleId: item._id,
    courseId: item.courseId,
    title: item.moduleTitle,
    issueCount: item.issueCount,
    confusionRate: item.issueCount
      ? Number(((item.confusedCount / item.issueCount) * 100).toFixed(2))
      : 0,
    frustrationRate: item.issueCount
      ? Number(((item.angryCount / item.issueCount) * 100).toFixed(2))
      : 0,
  }));
};

const buildDropOffPoints = async () => {
  const pipeline = [
    {
      $lookup: {
        from: "lessons",
        localField: "lessonId",
        foreignField: "_id",
        as: "lesson",
      },
    },
    { $unwind: "$lesson" },
    {
      $lookup: {
        from: "modules",
        localField: "lesson.moduleId",
        foreignField: "_id",
        as: "module",
      },
    },
    { $unwind: "$module" },
    {
      $group: {
        _id: "$lesson._id",
        lessonTitle: { $first: "$lesson.title" },
        moduleTitle: { $first: "$module.title" },
        duration: { $first: "$lesson.duration" },
        totalViews: { $sum: 1 },
        totalCompleted: {
          $sum: {
            $cond: ["$completed", 1, 0],
          },
        },
        avgWatchTime: { $avg: "$watchTime" },
      },
    },
    {
      $project: {
        lessonTitle: 1,
        moduleTitle: 1,
        duration: 1,
        totalViews: 1,
        totalCompleted: 1,
        avgWatchTime: { $round: ["$avgWatchTime", 2] },
        completionRate: {
          $cond: [
            { $eq: ["$totalViews", 0] },
            0,
            {
              $multiply: [{ $divide: ["$totalCompleted", "$totalViews"] }, 100],
            },
          ],
        },
      },
    },
    {
      $addFields: {
        dropOffMinute: {
          $round: ["$avgWatchTime", 0],
        },
      },
    },
    {
      $sort: {
        completionRate: 1,
        avgWatchTime: 1,
      },
    },
    {
      $limit: 5,
    },
  ];

  const results = await Activity.aggregate(pipeline);

  return results.map((item) => ({
    lessonId: item._id,
    lessonTitle: item.lessonTitle,
    moduleTitle: item.moduleTitle,
    duration: item.duration || 0,
    avgWatchTime: Number(item.avgWatchTime || 0),
    completionRate: Number((item.completionRate || 0).toFixed(2)),
    dropOffMinute: Number(item.dropOffMinute || 0),
    summary: `High drop-off in ${item.lessonTitle} around minute ${Number(item.dropOffMinute || 0)}`,
  }));
};

const getLearningInsightsData = async () => {
  const [avgFocusScore, difficultTopics, dropOffPoints] = await Promise.all([
    getAverageFocusScore(),
    buildDifficultTopics(),
    buildDropOffPoints(),
  ]);

  return {
    avgFocusScore,
    difficultTopics,
    dropOffPoints,
  };
};

const buildAiInsights = async () => {
  const [emotionSummary, learningInsights, usersCount, blockedUsers] =
    await Promise.all([
      getEmotionSummary(),
      getLearningInsightsData(),
      User.countDocuments({ role: { $in: ["user", "student", "admin"] } }),
      User.countDocuments({ isBlocked: true }),
    ]);

  const insights = [];

  const topTopic = learningInsights.difficultTopics[0];
  if (topTopic) {
    const severity =
      topTopic.confusionRate >= 60 || topTopic.frustrationRate >= 35
        ? "high"
        : "medium";

    insights.push({
      type: "difficult-topic",
      severity,
      title: `Most students struggle in ${topTopic.title}`,
      message: `Learners show the highest confusion/frustration in ${topTopic.title}. Consider adding recap content or slower explanations.`,
    });
  }

  const topDropOff = learningInsights.dropOffPoints[0];
  if (topDropOff) {
    const severity = topDropOff.completionRate < 35 ? "high" : "medium";
    insights.push({
      type: "drop-off",
      severity,
      title: `High drop-off in ${topDropOff.lessonTitle}`,
      message: `Students leave ${topDropOff.lessonTitle} around minute ${topDropOff.dropOffMinute}. Try shortening the intro or adding checkpoints.`,
    });
  }

  if (emotionSummary.confused >= 40) {
    insights.push({
      type: "emotion-trend",
      severity: "high",
      title: "Confusion levels are elevated",
      message: `${emotionSummary.confused}% of tracked emotions are confused. Review lesson pacing and reinforce difficult modules.`,
    });
  } else if (emotionSummary.angry >= 20) {
    insights.push({
      type: "emotion-trend",
      severity: "medium",
      title: "Frustration is rising",
      message: `${emotionSummary.angry}% of tracked emotions are angry. Add hints, practice support, and shorter lesson segments.`,
    });
  } else if (emotionSummary.happy >= 60) {
    insights.push({
      type: "emotion-trend",
      severity: "low",
      title: "Engagement trend looks healthy",
      message: `${emotionSummary.happy}% of tracked emotions are happy. Current learning flow appears effective.`,
    });
  }

  if (blockedUsers > 0) {
    insights.push({
      type: "user-management",
      severity: blockedUsers >= 5 ? "medium" : "low",
      title: "Blocked users require review",
      message: `${blockedUsers} user account(s) are currently blocked. Review abuse or access issues from the admin panel.`,
    });
  }

  if (!insights.length) {
    insights.push({
      type: "general",
      severity: "low",
      title: "Not enough analytics data yet",
      message: usersCount
        ? "As more students watch lessons and emotion/activity data accumulates, stronger AI insights will appear here."
        : "Create users, courses, and lesson activity to unlock analytics and AI insights.",
    });
  }

  return insights;
};

exports.createCourse = asyncHandler(async (req, res) => {
  const { title, description } = req.body;

  if (!title || !description) {
    throw createHttpError(400, "Title and description are required");
  }

  const course = await Course.create({
    title: String(title).trim(),
    description: String(description).trim(),
  });

  res.status(201).json({
    success: true,
    message: "Course created successfully",
    data: course,
  });
});

exports.getCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find().sort({ createdAt: -1 }).lean();

  const courseIds = courses.map((course) => course._id);

  const [moduleCounts, lessonCounts] = await Promise.all([
    Module.aggregate([
      { $match: { courseId: { $in: courseIds } } },
      { $group: { _id: "$courseId", count: { $sum: 1 } } },
    ]),
    Lesson.aggregate([
      {
        $lookup: {
          from: "modules",
          localField: "moduleId",
          foreignField: "_id",
          as: "module",
        },
      },
      { $unwind: "$module" },
      { $match: { "module.courseId": { $in: courseIds } } },
      { $group: { _id: "$module.courseId", count: { $sum: 1 } } },
    ]),
  ]);

  const moduleMap = new Map(
    moduleCounts.map((item) => [String(item._id), item.count]),
  );
  const lessonMap = new Map(
    lessonCounts.map((item) => [String(item._id), item.count]),
  );

  const data = courses.map((course) => ({
    ...course,
    moduleCount: moduleMap.get(String(course._id)) || 0,
    lessonCount: lessonMap.get(String(course._id)) || 0,
  }));

  res.status(200).json({
    success: true,
    data,
  });
});

exports.updateCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  ensureObjectId(id, "course id");

  const updates = {};
  if (req.body.title !== undefined)
    updates.title = String(req.body.title).trim();
  if (req.body.description !== undefined)
    updates.description = String(req.body.description).trim();

  const course = await Course.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!course) {
    throw createHttpError(404, "Course not found");
  }

  res.status(200).json({
    success: true,
    message: "Course updated successfully",
    data: course,
  });
});

exports.deleteCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  ensureObjectId(id, "course id");

  const course = await Course.findById(id);
  if (!course) {
    throw createHttpError(404, "Course not found");
  }

  const modules = await Module.find({ courseId: id }).select("_id").lean();
  const moduleIds = modules.map((item) => item._id);

  const lessons = moduleIds.length
    ? await Lesson.find({ moduleId: { $in: moduleIds } })
        .select("_id")
        .lean()
    : [];

  const lessonIds = lessons.map((item) => item._id);

  await Promise.all([
    lessonIds.length
      ? EmotionData.deleteMany({ lessonId: { $in: lessonIds } })
      : Promise.resolve(),
    lessonIds.length
      ? Activity.deleteMany({ lessonId: { $in: lessonIds } })
      : Promise.resolve(),
    moduleIds.length
      ? Lesson.deleteMany({ moduleId: { $in: moduleIds } })
      : Promise.resolve(),
    moduleIds.length ? Module.deleteMany({ courseId: id }) : Promise.resolve(),
    Course.findByIdAndDelete(id),
  ]);

  res.status(200).json({
    success: true,
    message: "Course and related content deleted successfully",
  });
});

exports.createModule = asyncHandler(async (req, res) => {
  const { courseId, title } = req.body;

  ensureObjectId(courseId, "course id");

  if (!title) {
    throw createHttpError(400, "Module title is required");
  }

  const course = await Course.findById(courseId);
  if (!course) {
    throw createHttpError(404, "Course not found");
  }

  const moduleDoc = await Module.create({
    courseId,
    title: String(title).trim(),
  });

  res.status(201).json({
    success: true,
    message: "Module created successfully",
    data: moduleDoc,
  });
});

exports.getModulesByCourse = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  ensureObjectId(courseId, "course id");

  const modules = await Module.find({ courseId }).sort({ createdAt: 1 }).lean();
  const moduleIds = modules.map((item) => item._id);

  const lessonCounts = await Lesson.aggregate([
    { $match: { moduleId: { $in: moduleIds } } },
    { $group: { _id: "$moduleId", count: { $sum: 1 } } },
  ]);

  const countMap = new Map(
    lessonCounts.map((item) => [String(item._id), item.count]),
  );

  const data = modules.map((item) => ({
    ...item,
    lessonCount: countMap.get(String(item._id)) || 0,
  }));

  res.status(200).json({
    success: true,
    data,
  });
});

exports.updateModule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  ensureObjectId(id, "module id");

  const updates = {};
  if (req.body.title !== undefined)
    updates.title = String(req.body.title).trim();

  if (req.body.courseId !== undefined) {
    ensureObjectId(req.body.courseId, "course id");
    const course = await Course.findById(req.body.courseId);
    if (!course) {
      throw createHttpError(404, "Course not found");
    }
    updates.courseId = req.body.courseId;
  }

  const moduleDoc = await Module.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!moduleDoc) {
    throw createHttpError(404, "Module not found");
  }

  res.status(200).json({
    success: true,
    message: "Module updated successfully",
    data: moduleDoc,
  });
});

exports.deleteModule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  ensureObjectId(id, "module id");

  const moduleDoc = await Module.findById(id);
  if (!moduleDoc) {
    throw createHttpError(404, "Module not found");
  }

  const lessons = await Lesson.find({ moduleId: id }).select("_id").lean();
  const lessonIds = lessons.map((item) => item._id);

  await Promise.all([
    lessonIds.length
      ? EmotionData.deleteMany({ lessonId: { $in: lessonIds } })
      : Promise.resolve(),
    lessonIds.length
      ? Activity.deleteMany({ lessonId: { $in: lessonIds } })
      : Promise.resolve(),
    Lesson.deleteMany({ moduleId: id }),
    Module.findByIdAndDelete(id),
  ]);

  res.status(200).json({
    success: true,
    message: "Module and related lessons deleted successfully",
  });
});

exports.createLesson = asyncHandler(async (req, res) => {
  const { moduleId, title, videoUrl, duration } = req.body;

  ensureObjectId(moduleId, "module id");

  if (!title || !videoUrl) {
    throw createHttpError(400, "Title, moduleId and videoUrl are required");
  }

  const moduleDoc = await Module.findById(moduleId);
  if (!moduleDoc) {
    throw createHttpError(404, "Module not found");
  }

  const lesson = await Lesson.create({
    moduleId,
    title: String(title).trim(),
    videoUrl: String(videoUrl).trim(),
    duration: parseDuration(duration),
  });

  res.status(201).json({
    success: true,
    message: "Lesson created successfully",
    data: lesson,
  });
});

exports.getLessonsByModule = asyncHandler(async (req, res) => {
  const { moduleId } = req.params;
  ensureObjectId(moduleId, "module id");

  const lessons = await Lesson.find({ moduleId }).sort({ createdAt: 1 }).lean();

  res.status(200).json({
    success: true,
    data: lessons,
  });
});

exports.updateLesson = asyncHandler(async (req, res) => {
  const { id } = req.params;
  ensureObjectId(id, "lesson id");

  const updates = {};

  if (req.body.title !== undefined)
    updates.title = String(req.body.title).trim();
  if (req.body.videoUrl !== undefined)
    updates.videoUrl = String(req.body.videoUrl).trim();
  if (req.body.duration !== undefined)
    updates.duration = parseDuration(req.body.duration);

  if (req.body.moduleId !== undefined) {
    ensureObjectId(req.body.moduleId, "module id");
    const moduleDoc = await Module.findById(req.body.moduleId);
    if (!moduleDoc) {
      throw createHttpError(404, "Module not found");
    }
    updates.moduleId = req.body.moduleId;
  }

  const lesson = await Lesson.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!lesson) {
    throw createHttpError(404, "Lesson not found");
  }

  res.status(200).json({
    success: true,
    message: "Lesson updated successfully",
    data: lesson,
  });
});

exports.deleteLesson = asyncHandler(async (req, res) => {
  const { id } = req.params;
  ensureObjectId(id, "lesson id");

  const lesson = await Lesson.findById(id);
  if (!lesson) {
    throw createHttpError(404, "Lesson not found");
  }

  await Promise.all([
    EmotionData.deleteMany({ lessonId: id }),
    Activity.deleteMany({ lessonId: id }),
    Lesson.findByIdAndDelete(id),
  ]);

  res.status(200).json({
    success: true,
    message: "Lesson deleted successfully",
  });
});

exports.uploadVideo = asyncHandler(async (req, res) => {
  assertCloudinaryConfigured();

  if (!req.file) {
    throw createHttpError(400, "Video file is required");
  }

  const result = await uploadBufferToCloudinary(req.file.buffer, {
    public_id:
      `${Date.now()}-${req.file.originalname.replace(/\.[^/.]+$/, "")}`.replace(
        /\s+/g,
        "-",
      ),
  });

  res.status(200).json({
    success: true,
    message: "Video uploaded successfully",
    data: {
      secure_url: result.secure_url,
      public_id: result.public_id,
      duration: result.duration || null,
      format: result.format || null,
      bytes: result.bytes || null,
    },
  });
});

exports.getUsers = asyncHandler(async (req, res) => {
  const { search = "" } = req.query;

  const searchQuery = String(search).trim();
  const filter = {};

  if (searchQuery) {
    filter.$or = [
      { name: { $regex: searchQuery, $options: "i" } },
      { email: { $regex: searchQuery, $options: "i" } },
    ];
  }

  const users = await User.find(filter)
    .sort({ createdAt: -1 })
    .select("name email role isBlocked createdAt updatedAt")
    .lean();

  const data = users.map((user) => ({
    ...user,
    role: normalizeRole(user.role),
  }));

  res.status(200).json({
    success: true,
    data,
  });
});

exports.toggleUserBlock = asyncHandler(async (req, res) => {
  const { id } = req.params;
  ensureObjectId(id, "user id");

  const user = await User.findById(id);
  if (!user) {
    throw createHttpError(404, "User not found");
  }

  user.isBlocked = !Boolean(user.isBlocked);
  await user.save();

  res.status(200).json({
    success: true,
    message: user.isBlocked
      ? "User blocked successfully"
      : "User unblocked successfully",
    data: {
      _id: user._id,
      isBlocked: user.isBlocked,
    },
  });
});

exports.deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  ensureObjectId(id, "user id");

  const user = await User.findById(id);
  if (!user) {
    throw createHttpError(404, "User not found");
  }

  await Promise.all([
    EmotionData.deleteMany({ userId: id }),
    Activity.deleteMany({ userId: id }),
    EmotionLog.deleteMany({ userId: id }),
    UserStat.deleteMany({ userId: id }),
    User.findByIdAndDelete(id),
  ]);

  res.status(200).json({
    success: true,
    message: "User deleted successfully",
  });
});

exports.getEmotionAnalytics = asyncHandler(async (req, res) => {
  const data = await getEmotionSummary();

  res.status(200).json(data);
});

exports.getLearningAnalytics = asyncHandler(async (req, res) => {
  const data = await getLearningInsightsData();

  res.status(200).json(data);
});

exports.getInsights = asyncHandler(async (req, res) => {
  const insights = await buildAiInsights();

  res.status(200).json({
    success: true,
    data: insights,
  });
});

exports.getOverview = asyncHandler(async (req, res) => {
  const [
    totalCourses,
    totalModules,
    totalLessons,
    totalUsers,
    blockedUsers,
    emotionSummary,
    learningInsights,
    insights,
  ] = await Promise.all([
    Course.countDocuments(),
    Module.countDocuments(),
    Lesson.countDocuments(),
    User.countDocuments(),
    User.countDocuments({ isBlocked: true }),
    getEmotionSummary(),
    getLearningInsightsData(),
    buildAiInsights(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      totals: {
        courses: totalCourses,
        modules: totalModules,
        lessons: totalLessons,
        users: totalUsers,
        blockedUsers,
      },
      emotions: emotionSummary,
      learning: learningInsights,
      insights,
    },
  });
});

exports.getAdminSettings = asyncHandler(async (req, res) => {
  const settings = await AdminSetting.findOneAndUpdate(
    { key: "global" },
    { $setOnInsert: { key: "global" } },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    },
  );

  res.status(200).json({
    success: true,
    data: settings,
  });
});

exports.updateAdminSettings = asyncHandler(async (req, res) => {
  const updates = {};

  if (req.body.emotionTrackingEnabled !== undefined) {
    updates.emotionTrackingEnabled = Boolean(req.body.emotionTrackingEnabled);
  }

  if (req.body.captureInterval !== undefined) {
    const captureInterval = Number(req.body.captureInterval);
    if (
      Number.isNaN(captureInterval) ||
      captureInterval < 1 ||
      captureInterval > 3600
    ) {
      throw createHttpError(
        400,
        "Capture interval must be between 1 and 3600 seconds",
      );
    }
    updates.captureInterval = captureInterval;
  }

  const settings = await AdminSetting.findOneAndUpdate(
    { key: "global" },
    {
      $setOnInsert: { key: "global" },
      $set: updates,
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
    message: "Admin settings updated successfully",
    data: settings,
  });
});

exports.logEmotionData = asyncHandler(async (req, res) => {
  const { userId, lessonId, emotion, timestamp } = req.body;

  ensureObjectId(userId, "user id");
  ensureObjectId(lessonId, "lesson id");

  const normalizedEmotion = normalizeEmotion(emotion);

  const [user, lesson] = await Promise.all([
    User.findById(userId),
    Lesson.findById(lessonId),
  ]);

  if (!user) {
    throw createHttpError(404, "User not found");
  }

  if (!lesson) {
    throw createHttpError(404, "Lesson not found");
  }

  const doc = await EmotionData.create({
    userId,
    lessonId,
    emotion: normalizedEmotion,
    timestamp: timestamp ? new Date(timestamp) : new Date(),
  });

  res.status(201).json({
    success: true,
    message: "Emotion data logged successfully",
    data: doc,
  });
});

exports.logActivity = asyncHandler(async (req, res) => {
  const { userId, lessonId, watchTime, completed } = req.body;

  ensureObjectId(userId, "user id");
  ensureObjectId(lessonId, "lesson id");

  const [user, lesson] = await Promise.all([
    User.findById(userId),
    Lesson.findById(lessonId),
  ]);

  if (!user) {
    throw createHttpError(404, "User not found");
  }

  if (!lesson) {
    throw createHttpError(404, "Lesson not found");
  }

  const data = await Activity.findOneAndUpdate(
    { userId, lessonId },
    {
      userId,
      lessonId,
      watchTime: parseWatchTime(watchTime),
      completed: Boolean(completed),
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  res.status(200).json({
    success: true,
    message: "Activity saved successfully",
    data,
  });
});

exports.getAdminInsights = exports.getInsights;
exports.getAdminOverview = exports.getOverview;
