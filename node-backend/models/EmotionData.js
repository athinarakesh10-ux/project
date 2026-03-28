const mongoose = require('mongoose');

const ALLOWED_EMOTIONS = ['happy', 'confused', 'angry'];

const emotionDataSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      required: [true, 'Lesson ID is required'],
      index: true,
    },
    emotion: {
      type: String,
      required: [true, 'Emotion is required'],
      enum: {
        values: ALLOWED_EMOTIONS,
        message: 'Emotion must be one of: happy, confused, angry',
      },
      lowercase: true,
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

emotionDataSchema.index({ userId: 1, lessonId: 1, timestamp: -1 });
emotionDataSchema.index({ emotion: 1, timestamp: -1 });

module.exports = mongoose.model('EmotionData', emotionDataSchema);
