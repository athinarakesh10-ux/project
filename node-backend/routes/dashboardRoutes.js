const express = require("express");
const {
  getDashboardData,
  getUserProfile,
  getEmotionLogs,
  getCurrentEmotion,
  getRecommendedLesson,
  getProgressData,
} = require("../controllers/dashboardController");

const router = express.Router();

// Dashboard overview
router.get("/dashboard/:userId", getDashboardData);

// Student-facing support routes used by the dashboard and progress screens
router.get("/user/:userId", getUserProfile);
router.get("/emotion-logs/:userId", getEmotionLogs);
router.get("/current-emotion/:userId", getCurrentEmotion);
router.get("/recommended/:userId", getRecommendedLesson);
router.get("/progress/:userId", getProgressData);

module.exports = router;
