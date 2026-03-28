const express = require("express");
const { body } = require("express-validator");

const validate = require("../middlewares/validate");
const { verifyToken } = require("../middlewares/verifyToken");
const {
  logEmotionData,
  logActivity,
  getMyTrackingSummary,
} = require("../controllers/trackingController");

const router = express.Router();

router.use(verifyToken);

router.post(
  "/emotion",
  [
    body("lessonId")
      .notEmpty()
      .withMessage("lessonId is required")
      .isMongoId()
      .withMessage("Valid lessonId is required"),
    body("emotion")
      .trim()
      .notEmpty()
      .withMessage("emotion is required")
      .isString()
      .withMessage("emotion must be a string"),
    body("timestamp")
      .optional()
      .isISO8601()
      .withMessage("timestamp must be a valid ISO date"),
  ],
  validate,
  logEmotionData,
);

router.post(
  "/activity",
  [
    body("lessonId")
      .notEmpty()
      .withMessage("lessonId is required")
      .isMongoId()
      .withMessage("Valid lessonId is required"),
    body("watchTime")
      .notEmpty()
      .withMessage("watchTime is required")
      .isFloat({ min: 0 })
      .withMessage("watchTime must be a non-negative number"),
    body("completed")
      .optional()
      .isBoolean()
      .withMessage("completed must be a boolean"),
  ],
  validate,
  logActivity,
);

router.get("/summary", getMyTrackingSummary);

module.exports = router;
