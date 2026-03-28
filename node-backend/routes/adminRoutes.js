const express = require("express");
const multer = require("multer");
const { body, param } = require("express-validator");

const validate = require("../middlewares/validate");
const verifyAdmin = require("../middlewares/verifyAdmin");
const {
  createCourse,
  getCourses,
  updateCourse,
  deleteCourse,
  createModule,
  getModulesByCourse,
  updateModule,
  deleteModule,
  createLesson,
  getLessonsByModule,
  updateLesson,
  deleteLesson,
  uploadVideo,
  getUsers,
  toggleUserBlock,
  deleteUser,
  getEmotionAnalytics,
  getLearningAnalytics,
  getInsights,
  getOverview,
  updateAdminSettings,
  getAdminSettings,
} = require("../controllers/adminController");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const objectIdParam = (field = "id") =>
  param(field, `Valid ${field} is required`).isMongoId();

const courseValidation = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Course title is required")
    .isLength({ min: 2, max: 150 })
    .withMessage("Course title must be between 2 and 150 characters"),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Course description is required")
    .isLength({ min: 10, max: 2000 })
    .withMessage("Course description must be between 10 and 2000 characters"),
];

const moduleValidation = [
  body("courseId")
    .notEmpty()
    .withMessage("courseId is required")
    .isMongoId()
    .withMessage("Valid courseId is required"),
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Module title is required")
    .isLength({ min: 2, max: 150 })
    .withMessage("Module title must be between 2 and 150 characters"),
];

const moduleUpdateValidation = [
  body("title")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Module title cannot be empty")
    .isLength({ min: 2, max: 150 })
    .withMessage("Module title must be between 2 and 150 characters"),
  body("courseId")
    .optional()
    .isMongoId()
    .withMessage("Valid courseId is required"),
];

const lessonValidation = [
  body("moduleId")
    .notEmpty()
    .withMessage("moduleId is required")
    .isMongoId()
    .withMessage("Valid moduleId is required"),
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Lesson title is required")
    .isLength({ min: 2, max: 200 })
    .withMessage("Lesson title must be between 2 and 200 characters"),
  body("videoUrl")
    .trim()
    .notEmpty()
    .withMessage("videoUrl is required")
    .isURL()
    .withMessage("videoUrl must be a valid URL"),
  body("duration")
    .notEmpty()
    .withMessage("duration is required")
    .isFloat({ min: 0 })
    .withMessage("duration must be a positive number or zero"),
];

const lessonUpdateValidation = [
  body("moduleId")
    .optional()
    .isMongoId()
    .withMessage("Valid moduleId is required"),
  body("title")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Lesson title cannot be empty")
    .isLength({ min: 2, max: 200 })
    .withMessage("Lesson title must be between 2 and 200 characters"),
  body("videoUrl")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("videoUrl cannot be empty")
    .isURL()
    .withMessage("videoUrl must be a valid URL"),
  body("duration")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("duration must be a positive number or zero"),
];

const settingsValidation = [
  body("emotionTrackingEnabled")
    .optional()
    .isBoolean()
    .withMessage("emotionTrackingEnabled must be a boolean"),
  body("captureInterval")
    .optional()
    .isInt({ min: 1, max: 3600 })
    .withMessage("captureInterval must be an integer between 1 and 3600"),
];

router.use(verifyAdmin);

// Overview
router.get("/overview", getOverview);

// Course CRUD
router.post("/courses", courseValidation, validate, createCourse);
router.get("/courses", getCourses);
router.put(
  "/courses/:id",
  objectIdParam("id"),
  courseValidation,
  validate,
  updateCourse,
);
router.delete("/courses/:id", objectIdParam("id"), validate, deleteCourse);

// Module CRUD
router.post("/modules", moduleValidation, validate, createModule);
router.get(
  "/modules/:courseId",
  objectIdParam("courseId"),
  validate,
  getModulesByCourse,
);
router.put(
  "/modules/:id",
  objectIdParam("id"),
  moduleUpdateValidation,
  validate,
  updateModule,
);
router.delete("/modules/:id", objectIdParam("id"), validate, deleteModule);

// Lesson CRUD
router.post("/lessons", lessonValidation, validate, createLesson);
router.get(
  "/lessons/:moduleId",
  objectIdParam("moduleId"),
  validate,
  getLessonsByModule,
);
router.put(
  "/lessons/:id",
  objectIdParam("id"),
  lessonUpdateValidation,
  validate,
  updateLesson,
);
router.delete("/lessons/:id", objectIdParam("id"), validate, deleteLesson);

// Cloudinary upload
router.post(
  "/upload-video",
  upload.single("video"),
  (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Video file is required",
      });
    }
    return next();
  },
  uploadVideo,
);

// User management
router.get("/users", getUsers);
router.patch(
  "/users/:id/block",
  objectIdParam("id"),
  validate,
  toggleUserBlock,
);
router.delete("/users/:id", objectIdParam("id"), validate, deleteUser);

// Analytics
router.get("/analytics/emotions", getEmotionAnalytics);
router.get("/analytics/learning", getLearningAnalytics);

// Insights
router.get("/insights", getInsights);

// Settings
router.get("/settings", getAdminSettings);
router.patch("/settings", settingsValidation, validate, updateAdminSettings);

module.exports = router;
