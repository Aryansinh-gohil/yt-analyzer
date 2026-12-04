import mongoose from 'mongoose';

const videoSchema = new mongoose.Schema(
  {
    videoId: { type: String, required: true },
    title: { type: String, required: true },
    sequenceNumber: { type: Number, required: true },
    chapterNumber: { type: Number, default: -1 },
    subtopicNumber: { type: Number, default: -1 },
    subtopicRaw: { type: String, default: '' },
    duration: { type: Number, default: 0 },
    thumbnail: { type: String, default: '' },
    youtubeUrl: { type: String, required: true },
    isUnavailable: { type: Boolean, default: false },
  },
  { _id: false }
);

const chapterSchema = new mongoose.Schema(
  {
    chapterNumber: { type: Number, required: true },
    chapterTitle: { type: String, required: true },
    totalDuration: { type: Number, default: 0 },
    videos: { type: [videoSchema], default: [] },
  },
  { _id: false }
);

const playlistHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  playlistId: {
    type: String,
    required: true,
    index: true,
  },
  playlistUrl: {
    type: String,
    required: true,
  },
  playlistTitle: {
    type: String,
    required: true,
    trim: true,
  },
  channelTitle: {
    type: String,
    default: '',
  },
  playlistThumbnail: {
    type: String,
    default: '',
  },
  totalVideos: {
    type: Number,
    default: 0,
  },
  totalChapters: {
    type: Number,
    default: 0,
  },
  totalDuration: {
    type: Number,
    default: 0,
  },
  chapters: {
    type: [chapterSchema],
    default: [],
  },
  analyzedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

playlistHistorySchema.index({ userId: 1, analyzedAt: -1 });
playlistHistorySchema.index({ userId: 1, playlistId: 1 });
playlistHistorySchema.index({
  userId: 1,
  playlistTitle: 'text',
  'chapters.chapterTitle': 'text',
  'chapters.videos.title': 'text',
});

const PlaylistHistory = mongoose.model('PlaylistHistory', playlistHistorySchema);
export default PlaylistHistory;
