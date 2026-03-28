const mongoose = require("mongoose");
const Course = require("../models/Course");
const Module = require("../models/Module");
const Lesson = require("../models/Lesson");

const asyncHandler = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (error) {
    next(error);
  }
};

exports.getCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find().sort({ createdAt: 1 }).lean();

  const courseIds = courses.map((course) => course._id);

  const moduleCounts = courseIds.length
    ? await Module.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ])
    : [];

  const lessonCounts = courseIds.length
    ? await Lesson.aggregate([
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
      ])
    : [];

  const moduleCountMap = new Map(
    moduleCounts.map((item) => [String(item._id), item.count]),
  );
  const lessonCountMap = new Map(
    lessonCounts.map((item) => [String(item._id), item.count]),
  );

  const formattedCourses = courses.map((course) => ({
    ...course,
    id: course._id,
    moduleCount: moduleCountMap.get(String(course._id)) || 0,
    lessonCount: lessonCountMap.get(String(course._id)) || 0,
    level: "Beginner",
    duration: `${lessonCountMap.get(String(course._id)) || 0} lessons`,
  }));

  res.status(200).json({
    success: true,
    courses: formattedCourses,
  });
});

exports.getModulesByCourse = asyncHandler(async (req, res) => {
  const { courseId } = req.params;

  const modules = await Module.find({ courseId }).sort({ createdAt: 1 }).lean();

  const moduleIds = modules.map((moduleItem) => moduleItem._id);

  const lessonCounts = moduleIds.length
    ? await Lesson.aggregate([
        { $match: { moduleId: { $in: moduleIds } } },
        { $group: { _id: "$moduleId", count: { $sum: 1 } } },
      ])
    : [];

  const lessonCountMap = new Map(
    lessonCounts.map((item) => [String(item._id), item.count]),
  );

  const formattedModules = modules.map((moduleItem) => ({
    ...moduleItem,
    id: moduleItem._id,
    lessonCount: lessonCountMap.get(String(moduleItem._id)) || 0,
  }));

  res.status(200).json({
    success: true,
    modules: formattedModules,
  });
});

exports.getLessonsByModule = asyncHandler(async (req, res) => {
  const { moduleId } = req.params;

  const lessons = await Lesson.find({ moduleId }).sort({ createdAt: 1 }).lean();

  const formattedLessons = lessons.map((lesson) => ({
    ...lesson,
    id: lesson._id,
    status: "current",
  }));

  res.status(200).json({
    success: true,
    lessons: formattedLessons,
  });
});

exports.getLessonVideo = asyncHandler(async (req, res) => {
  const { lessonId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(lessonId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid lesson id",
    });
  }

  const lesson = await Lesson.findById(lessonId).lean();

  if (!lesson) {
    return res.status(404).json({
      success: false,
      message: "Lesson not found",
    });
  }

  res.status(200).json({
    success: true,
    data: {
      ...lesson,
      id: lesson._id,
      video_url: lesson.videoUrl,
    },
  });
});
