const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema(
  {
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Module',
      required: [true, 'Module ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true,
      minlength: [2, 'Lesson title must be at least 2 characters long'],
      maxlength: [200, 'Lesson title cannot exceed 200 characters'],
    },
    videoUrl: {
      type: String,
      required: [true, 'Video URL is required'],
      trim: true,
    },
    duration: {
      type: Number,
      required: [true, 'Lesson duration is required'],
      min: [0, 'Lesson duration cannot be negative'],
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

lessonSchema.index({ moduleId: 1, title: 1 });

module.exports = mongoose.model('Lesson', lessonSchema);
