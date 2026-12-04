import mongoose from 'mongoose';

const videoProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    playlistId: {
      type: String,
      required: true,
    },
    videoId: {
      type: String,
      required: true,
    },
    isCompleted: {
      type: Boolean,
      default: true,
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

videoProgressSchema.index({ userId: 1, playlistId: 1, videoId: 1 }, { unique: true });
videoProgressSchema.index({ userId: 1, playlistId: 1, isCompleted: 1 });

const VideoProgress = mongoose.model('VideoProgress', videoProgressSchema);
export default VideoProgress;
