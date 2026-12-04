import PlaylistHistory from '../models/PlaylistHistory.js';

export async function globalSearch(req, res, next) {
  try {
    const keyword = (req.query.q || '').trim();
    if (!keyword) {
      return res.json({
        success: true,
        query: '',
        playlists: [],
        chapters: [],
        videos: [],
      });
    }

    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');

    const docs = await PlaylistHistory.find({
      userId: req.user._id,
      $or: [
        { playlistTitle: regex },
        { 'chapters.chapterTitle': regex },
        { 'chapters.videos.title': regex },
      ],
    })
      .sort({ analyzedAt: -1 })
      .limit(25)
      .lean();

    const playlists = [];
    const chapters = [];
    const videos = [];

    docs.forEach((doc) => {
      if (regex.test(doc.playlistTitle)) {
        playlists.push({
          historyId: doc._id,
          playlistId: doc.playlistId,
          playlistTitle: doc.playlistTitle,
          playlistThumbnail: doc.playlistThumbnail,
          totalVideos: doc.totalVideos,
          totalChapters: doc.totalChapters,
          totalDuration: doc.totalDuration,
          analyzedAt: doc.analyzedAt,
        });
      }

      (doc.chapters || []).forEach((ch) => {
        if (regex.test(ch.chapterTitle)) {
          chapters.push({
            historyId: doc._id,
            playlistTitle: doc.playlistTitle,
            chapterNumber: ch.chapterNumber,
            chapterTitle: ch.chapterTitle,
            totalDuration: ch.totalDuration,
            videoCount: (ch.videos || []).length,
          });
        }

        (ch.videos || []).forEach((vid) => {
          if (regex.test(vid.title)) {
            videos.push({
              historyId: doc._id,
              playlistTitle: doc.playlistTitle,
              chapterNumber: ch.chapterNumber,
              chapterTitle: ch.chapterTitle,
              videoId: vid.videoId,
              title: vid.title,
              duration: vid.duration,
              thumbnail: vid.thumbnail,
              youtubeUrl: vid.youtubeUrl,
            });
          }
        });
      });
    });

    res.json({
      success: true,
      query: keyword,
      playlists: playlists.slice(0, 8),
      chapters: chapters.slice(0, 10),
      videos: videos.slice(0, 12),
    });
  } catch (error) {
    next(error);
  }
}
