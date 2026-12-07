const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    moduleTitle: { type: String, trim: true, maxlength: 100 },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    type: {
      type: String,
      enum: { values: ['file', 'video', 'link', 'private-video'], message: 'Type must be file, video or link' },
      required: [true, 'Type is required'],
    },
    url: { type: String, required() { return this.type !== 'private-video'; } },
    muxUploadId: { type: String, required() { return this.type === 'private-video'; } },
    muxAssetId: String,
    muxPlaybackId: String,
    publicId: { type: String },   // Cloudinary's id, needed to delete the file later
    deliveryType: String,
    fileName: { type: String },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Material', materialSchema);
