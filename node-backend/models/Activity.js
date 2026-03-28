const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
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
    watchTime: {
      type: Number,
      required: [true, 'Watch time is required'],
      min: [0, 'Watch time cannot be negative'],
      default: 0,
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

activitySchema.index({ userId: 1, lessonId: 1 }, { unique: true });

module.exports = mongoose.model('Activity', activitySchema);
