import VideoProgress from '../models/VideoProgress.js';
import { AppError } from '../services/youtubeService.js';

export async function getPlaylistProgress(req, res, next) {
  try {
    const { playlistId } = req.params;
    if (!playlistId) {
      throw new AppError('Playlist ID is required.', 400, 'VALIDATION_ERROR');
    }

    const records = await VideoProgress.find({
      userId: req.user._id,
      playlistId,
      isCompleted: true,
    })
      .select('videoId isCompleted completedAt updatedAt -_id')
      .lean();

    res.json({
      success: true,
      completedVideoIds: records.map((r) => r.videoId),
      records,
    });
  } catch (error) {
    next(error);
  }
}

export async function toggleVideoProgress(req, res, next) {
  try {
    const { playlistId, videoId } = req.params;
    const { isCompleted } = req.body;

    if (!playlistId || !videoId) {
      throw new AppError(
        'Playlist ID and Video ID are required.',
        400,
        'VALIDATION_ERROR'
      );
    }

    if (typeof isCompleted !== 'boolean') {
      throw new AppError(
        'isCompleted must be a boolean.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const now = new Date();
    const record = await VideoProgress.findOneAndUpdate(
      {
        userId: req.user._id,
        playlistId,
        videoId,
      },
      {
        $set: {
          isCompleted,
          completedAt: isCompleted ? now : null,
          updatedAt: now,
        },
        $setOnInsert: {
          userId: req.user._id,
          playlistId,
          videoId,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    ).lean();

    res.json({
      success: true,
      progress: {
        videoId: record.videoId,
        isCompleted: record.isCompleted,
        completedAt: record.completedAt,
        updatedAt: record.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
}
