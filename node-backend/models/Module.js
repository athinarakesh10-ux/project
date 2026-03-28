const mongoose = require('mongoose');

const moduleSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Module title is required'],
      trim: true,
      maxlength: [150, 'Module title cannot exceed 150 characters'],
    },
  },
  {
    timestamps: true,
  }
);

moduleSchema.index({ courseId: 1, title: 1 }, { unique: true });

module.exports = mongoose.model('Module', moduleSchema);
