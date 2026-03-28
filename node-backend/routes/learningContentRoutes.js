const express = require("express");
const {
  getCourses,
  getModulesByCourse,
  getLessonsByModule,
  getLessonVideo,
} = require("../controllers/learningContentController");

const router = express.Router();

// Public learning content routes backed by admin-managed Mongo content
router.get("/courses", getCourses);
router.get("/modules/:courseId", getModulesByCourse);
router.get("/lessons/:moduleId", getLessonsByModule);
router.get("/videos/:lessonId", getLessonVideo);

module.exports = router;
