import PlaylistHistory from '../models/PlaylistHistory.js';
import VideoProgress from '../models/VideoProgress.js';
import { AppError, fetchYouTubePlaylistData } from '../services/youtubeService.js';
import {
  groupVideosIntoChapters,
  regroupExistingChapters,
} from '../utils/chapterParser.js';

async function getCompletedVideoSet(userId, playlistId) {
  const records = await VideoProgress.find({
    userId,
    playlistId,
    isCompleted: true,
  })
    .select('videoId -_id')
    .lean();

  return records.map((r) => r.videoId);
}

export async function analyzePlaylist(req, res, next) {
  try {
    const { playlistUrl } = req.body;
    if (!playlistUrl || typeof playlistUrl !== 'string') {
      throw new AppError('Please provide a YouTube playlist URL.', 400, 'INVALID_URL');
    }

    const ytData = await fetchYouTubePlaylistData(playlistUrl);
    const grouped = groupVideosIntoChapters(ytData.videos);

    const historyDoc = await PlaylistHistory.create({
      userId: req.user._id,
      playlistId: ytData.playlistId,
      playlistUrl: ytData.playlistUrl,
      playlistTitle: ytData.playlistTitle,
      channelTitle: ytData.channelTitle,
      playlistThumbnail: ytData.playlistThumbnail,
      totalVideos: grouped.totalVideos,
      totalChapters: grouped.totalChapters,
      totalDuration: grouped.totalDuration,
      chapters: grouped.chapters,
      analyzedAt: new Date(),
    });

    const completedVideoIds = await getCompletedVideoSet(
      req.user._id,
      ytData.playlistId
    );

    res.status(201).json({
      success: true,
      message: 'Playlist analyzed successfully.',
      analysis: historyDoc,
      completedVideoIds,
    });
  } catch (error) {
    next(error);
  }
}

export async function getHistory(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page || '1', 10));
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit || '10', 10)));
    const sortOrder = req.query.sort === 'oldest' ? 1 : -1;
    const search = (req.query.q || '').trim();

    const filter = { userId: req.user._id };
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = { $regex: escaped, $options: 'i' };
      filter.$or = [
        { playlistTitle: regex },
        { 'chapters.chapterTitle': regex },
        { 'chapters.videos.title': regex },
      ];
    }

    const [total, items] = await Promise.all([
      PlaylistHistory.countDocuments(filter),
      PlaylistHistory.find(filter)
        .sort({ analyzedAt: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    const playlistIds = [...new Set(items.map((item) => item.playlistId))];
    const progressRecords = playlistIds.length
      ? await VideoProgress.find({
          userId: req.user._id,
          playlistId: { $in: playlistIds },
          isCompleted: true,
        })
          .select('playlistId videoId -_id')
          .lean()
      : [];

    const completedByPlaylist = new Map();
    progressRecords.forEach((rec) => {
      if (!completedByPlaylist.has(rec.playlistId)) {
        completedByPlaylist.set(rec.playlistId, new Set());
      }
      completedByPlaylist.get(rec.playlistId).add(rec.videoId);
    });

    const enrichedItems = items.map((item) => {
      const completedSet = completedByPlaylist.get(item.playlistId) || new Set();
      let completedCount = 0;
      let watchedDuration = 0;

      (item.chapters || []).forEach((ch) => {
        (ch.videos || []).forEach((vid) => {
          if (completedSet.has(vid.videoId)) {
            completedCount += 1;
            watchedDuration += Number(vid.duration) || 0;
          }
        });
      });

      const { chapters: _omitChapters, ...summary } = item;
      return {
        ...summary,
        completedVideos: completedCount,
        watchedDuration,
      };
    });

    res.json({
      success: true,
      items: enrichedItems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getHistoryById(req, res, next) {
  try {
    const historyDoc = await PlaylistHistory.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).lean();

    if (!historyDoc) {
      throw new AppError('Playlist analysis not found.', 404, 'HISTORY_NOT_FOUND');
    }

    const completedVideoIds = await getCompletedVideoSet(
      req.user._id,
      historyDoc.playlistId
    );

    res.json({
      success: true,
      analysis: historyDoc,
      completedVideoIds,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateChapterAssignments(req, res, next) {
  try {
    const { videoId, targetChapterNumber, chapterTitle } = req.body;

    const historyDoc = await PlaylistHistory.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!historyDoc) {
      throw new AppError('Playlist analysis not found.', 404, 'HISTORY_NOT_FOUND');
    }

    const nextChapterNum = Number.parseInt(targetChapterNumber, 10);
    if (Number.isNaN(nextChapterNum) || nextChapterNum < -1) {
      throw new AppError('Invalid target chapter number.', 400, 'VALIDATION_ERROR');
    }

    let foundVideo = false;
    const plainChapters = historyDoc.chapters.map((ch) => ({
      chapterNumber: ch.chapterNumber,
      chapterTitle: ch.chapterTitle,
      totalDuration: ch.totalDuration,
      videos: ch.videos.map((v) => {
        const plain = v.toObject ? v.toObject() : { ...v };
        if (plain.videoId === videoId) {
          foundVideo = true;
          plain.chapterNumber = nextChapterNum;
          if (nextChapterNum === -1) {
            plain.subtopicNumber = -1;
            plain.subtopicRaw = '';
          }
        }
        return plain;
      }),
    }));

    if (!foundVideo && videoId) {
      throw new AppError('Video not found in this playlist.', 404, 'VIDEO_NOT_FOUND');
    }

    const customTitles = {};
    if (chapterTitle && typeof chapterTitle === 'string' && nextChapterNum >= 0) {
      customTitles[nextChapterNum] = chapterTitle.trim();
    }

    const regrouped = regroupExistingChapters(plainChapters, customTitles);

    historyDoc.chapters = regrouped.chapters;
    historyDoc.totalChapters = regrouped.totalChapters;
    historyDoc.totalVideos = regrouped.totalVideos;
    historyDoc.totalDuration = regrouped.totalDuration;
    await historyDoc.save();

    const completedVideoIds = await getCompletedVideoSet(
      req.user._id,
      historyDoc.playlistId
    );

    res.json({
      success: true,
      message: 'Chapter assignment updated.',
      analysis: historyDoc,
      completedVideoIds,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteHistoryById(req, res, next) {
  try {
    const deleted = await PlaylistHistory.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!deleted) {
      throw new AppError('History record not found.', 404, 'HISTORY_NOT_FOUND');
    }

    res.json({
      success: true,
      message: 'Analysis removed from history.',
    });
  } catch (error) {
    next(error);
  }
}

export async function clearHistory(req, res, next) {
  try {
    const result = await PlaylistHistory.deleteMany({ userId: req.user._id });

    res.json({
      success: true,
      message: `Cleared ${result.deletedCount} saved playlist ${
        result.deletedCount === 1 ? 'analysis' : 'analyses'
      }.`,
    });
  } catch (error) {
    next(error);
  }
}
