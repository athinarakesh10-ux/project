const mongoose = require('mongoose');

const adminSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
      trim: true,
    },
    emotionTrackingEnabled: {
      type: Boolean,
      default: true,
    },
    captureInterval: {
      type: Number,
      default: 5,
      min: [1, 'Capture interval must be at least 1 second'],
      max: [3600, 'Capture interval cannot exceed 3600 seconds'],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('AdminSetting', adminSettingSchema);
