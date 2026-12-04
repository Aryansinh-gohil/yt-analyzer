export const PLAYBACK_SPEEDS = [1, 1.5, 2, 2.5];

/**
 * Unrounded division so intermediate sums never accumulate rounding error.
 */
export function calculateRawPlaybackSeconds(originalSeconds, speed = 1) {
  const safeSeconds = Number(originalSeconds) || 0;
  const safeSpeed = Number(speed) > 0 ? Number(speed) : 1;
  return safeSeconds / safeSpeed;
}

/**
 * Round only the final displayed duration to the nearest second.
 */
export function roundDisplaySeconds(rawSeconds) {
  return Math.max(0, Math.round(Number(rawSeconds) || 0));
}

export function getSpeedBreakdown(originalSeconds) {
  const result = {};
  for (const speed of PLAYBACK_SPEEDS) {
    result[speed] = roundDisplaySeconds(
      calculateRawPlaybackSeconds(originalSeconds, speed)
    );
  }
  return result;
}

/**
 * Format duration for display.
 * - compact: "1:10:00" or "25:40"
 * - verbose: "1 Hour 10 Minutes"
 * - default: "1h 10m" or "46m 40s"
 */
export function formatDuration(
  rawSeconds,
  { compact = false, verbose = false, showZeroSeconds = false } = {}
) {
  const totalSeconds = roundDisplaySeconds(rawSeconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (compact) {
    const mm = String(minutes).padStart(hours > 0 ? 2 : 1, '0');
    const ss = String(seconds).padStart(2, '0');
    return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  if (verbose) {
    const parts = [];
    if (hours > 0) parts.push(`${hours} ${hours === 1 ? 'Hour' : 'Hours'}`);
    if (minutes > 0) parts.push(`${minutes} ${minutes === 1 ? 'Minute' : 'Minutes'}`);
    if (hours === 0 && minutes === 0) {
      parts.push(`${seconds} ${seconds === 1 ? 'Second' : 'Seconds'}`);
    } else if (seconds > 0 && hours === 0) {
      parts.push(`${seconds} ${seconds === 1 ? 'Second' : 'Seconds'}`);
    }
    return parts.join(' ');
  }

  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0 || (parts.length === 0 && showZeroSeconds) || parts.length === 0) {
    if (seconds > 0 || parts.length === 0) {
      parts.push(`${seconds}s`);
    }
  }
  return parts.join(' ');
}

/**
 * Compute comprehensive chapter-level and playlist-level study & completion metrics
 * without intermediate rounding.
 */
export function computePlaylistProgressMetrics(
  chapters = [],
  completedVideoIds = new Set(),
  selectedSpeed = 1
) {
  let totalVideos = 0;
  let completedVideos = 0;
  let totalDuration = 0;
  let watchedDuration = 0;

  const chapterMetrics = chapters.map((chapter) => {
    const videos = chapter.videos || [];
    let chTotalDuration = 0;
    let chWatchedDuration = 0;
    let chCompletedCount = 0;

    videos.forEach((video) => {
      const dur = Number(video.duration) || 0;
      chTotalDuration += dur;
      if (completedVideoIds.has(video.videoId)) {
        chCompletedCount += 1;
        chWatchedDuration += dur;
      }
    });

    const chRemainingDuration = Math.max(0, chTotalDuration - chWatchedDuration);
    const chTotalCount = videos.length;
    const chRemainingCount = Math.max(0, chTotalCount - chCompletedCount);
    const percentage =
      chTotalCount > 0 ? (chCompletedCount / chTotalCount) * 100 : 0;

    let status = 'not_started';
    if (chTotalCount > 0 && chCompletedCount === chTotalCount) {
      status = 'completed';
    } else if (chCompletedCount > 0) {
      status = 'in_progress';
    }

    totalVideos += chTotalCount;
    completedVideos += chCompletedCount;
    totalDuration += chTotalDuration;
    watchedDuration += chWatchedDuration;

    const numberedSubs = videos
      .map((v) => v.subtopicRaw)
      .filter(Boolean);
    const subtopicRange =
      numberedSubs.length > 1
        ? `${numberedSubs[0]}–${numberedSubs[numberedSubs.length - 1]}`
        : numberedSubs[0] || '';

    return {
      chapterNumber: chapter.chapterNumber,
      chapterTitle: chapter.chapterTitle,
      totalVideos: chTotalCount,
      completedVideos: chCompletedCount,
      remainingVideos: chRemainingCount,
      percentage,
      status,
      totalDuration: chTotalDuration,
      averageVideoDuration: chTotalCount > 0 ? chTotalDuration / chTotalCount : 0,
      watchedDuration: chWatchedDuration,
      remainingDuration: chRemainingDuration,
      subtopicRange,
      selectedSpeedTotal: calculateRawPlaybackSeconds(
        chTotalDuration,
        selectedSpeed
      ),
      selectedSpeedRemaining: calculateRawPlaybackSeconds(
        chRemainingDuration,
        selectedSpeed
      ),
      totalSpeedBreakdown: getSpeedBreakdown(chTotalDuration),
      remainingSpeedBreakdown: getSpeedBreakdown(chRemainingDuration),
    };
  });

  const enrichedChapterMetrics = chapterMetrics.map((ch) => ({
    ...ch,
    playlistSharePercent:
      totalDuration > 0 ? (ch.totalDuration / totalDuration) * 100 : 0,
  }));

  const remainingVideos = Math.max(0, totalVideos - completedVideos);
  const remainingDuration = Math.max(0, totalDuration - watchedDuration);
  const overallPercentage =
    totalVideos > 0 ? (completedVideos / totalVideos) * 100 : 0;

  return {
    totalChapters: chapters.filter((c) => c.chapterNumber !== -1).length,
    totalVideos,
    completedVideos,
    remainingVideos,
    overallPercentage,
    totalDuration,
    watchedDuration,
    remainingDuration,
    selectedSpeedTotal: calculateRawPlaybackSeconds(totalDuration, selectedSpeed),
    selectedSpeedRemaining: calculateRawPlaybackSeconds(
      remainingDuration,
      selectedSpeed
    ),
    totalSpeedBreakdown: getSpeedBreakdown(totalDuration),
    remainingSpeedBreakdown: getSpeedBreakdown(remainingDuration),
    chapterMetrics: enrichedChapterMetrics,
  };
}
