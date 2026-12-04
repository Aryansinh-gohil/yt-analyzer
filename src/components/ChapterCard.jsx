import { ChevronDown, ChevronRight, CheckCircle2, Clock, Film } from 'lucide-react';
import { formatChapterHeading } from '../utils/chapterParser';
import { formatDuration } from '../utils/durationCalculator';
import VideoCard from './VideoCard';

export default function ChapterCard({
  chapter,
  metrics,
  selectedSpeed,
  completedSet,
  videoFilter = 'all',
  isExpanded,
  onToggleExpand,
  onToggleVideoComplete,
  onReassignChapter,
  availableChapters,
  highlightedVideoId,
  threadMode = false,
}) {
  const videos = chapter.videos || [];
  const filteredVideos = videos.filter((v) => {
    const done = completedSet.has(v.videoId);
    if (videoFilter === 'completed') return done;
    if (videoFilter === 'not_completed') return !done;
    return true;
  });

  const heading = formatChapterHeading(chapter.chapterNumber, chapter.chapterTitle);
  const pct = Math.round(metrics.percentage);

  const statusBadge =
    metrics.status === 'completed' ? (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-semibold bg-[#00BA7C]/15 text-[#00BA7C]">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Completed
      </span>
    ) : metrics.status === 'in_progress' ? (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold bg-[#1D9BF0]/15 text-[#1D9BF0] tabular-nums">
        In Progress · {pct}%
      </span>
    ) : (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-medium border border-[#2F3336] text-[#71767B]">
        Not Started
      </span>
    );

  const chapterCode =
    chapter.chapterNumber === -1
      ? 'MISC'
      : String(chapter.chapterNumber).padStart(2, '0');

  const containerClass = threadMode
    ? 'bg-black'
    : `rounded-xl border overflow-hidden transition-colors ${
        metrics.status === 'completed'
          ? 'border-[#00BA7C]/40 bg-[#16181C]'
          : 'border-[#2F3336] bg-[#16181C]'
      }`;

  return (
    <section id={`chapter-${chapter.chapterNumber}`} className={containerClass}>
      <button
        type="button"
        onClick={onToggleExpand}
        className="w-full text-left px-4 sm:px-5 py-4 hover:bg-[#181818] transition-colors flex gap-3"
        aria-expanded={isExpanded}
      >
        {/* Left Thread Avatar & Connector Column (X Reply Style) */}
        <div className="flex flex-col items-center shrink-0">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-[12px] font-mono font-bold border tabular-nums ${
              metrics.status === 'completed'
                ? 'bg-[#00BA7C]/15 border-[#00BA7C]/40 text-[#00BA7C]'
                : metrics.status === 'in_progress'
                ? 'bg-[#1D9BF0]/15 border-[#1D9BF0]/40 text-[#1D9BF0]'
                : 'bg-[#16181C] border-[#2F3336] text-[#E7E9EA]'
            }`}
          >
            {chapterCode}
          </div>
          {isExpanded && <div className="w-0.5 flex-1 bg-[#2F3336] mt-2 rounded-full" />}
        </div>

        {/* Right Chapter Content */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2 min-w-0">
              <h3 className="text-[16px] leading-snug font-bold text-[#E7E9EA] break-words">
                {heading}
              </h3>
              <span className="mt-0.5 sm:mt-0 text-[#71767B] shrink-0">
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">{statusBadge}</div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#71767B]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Film className="w-3.5 h-3.5 text-[#536471]" />
              {metrics.totalVideos} {metrics.totalVideos === 1 ? 'Video' : 'Videos'}
              {metrics.subtopicRange && (
                <span className="font-mono text-[12px] text-[#71767B]">
                  ({metrics.subtopicRange})
                </span>
              )}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#536471]" />
              Original:{' '}
              <strong className="text-[#E7E9EA] font-semibold">
                {formatDuration(metrics.totalDuration, { verbose: true })}
              </strong>
            </span>
            <span className="tabular-nums">
              Avg/video:{' '}
              <strong className="text-[#E7E9EA] font-mono font-semibold">
                {formatDuration(metrics.averageVideoDuration)}
              </strong>
            </span>
            <span className="tabular-nums">
              Share:{' '}
              <strong className="text-[#E7E9EA] font-mono font-semibold">
                {metrics.playlistSharePercent.toFixed(1)}%
              </strong>
            </span>
            <span className="tabular-nums">
              At {selectedSpeed}x:{' '}
              <strong className="text-[#1D9BF0] font-mono font-semibold">
                {formatDuration(metrics.selectedSpeedTotal)}
              </strong>
            </span>
            <span className="tabular-nums">
              Watched:{' '}
              <strong className="text-[#00BA7C] font-semibold">
                {formatDuration(metrics.watchedDuration)}
              </strong>
            </span>
            <span className="tabular-nums">
              Remaining ({selectedSpeed}x):{' '}
              <strong className="text-[#E7E9EA] font-mono font-semibold">
                {formatDuration(metrics.selectedSpeedRemaining)}
              </strong>
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#71767B] tabular-nums">
                Progress: {metrics.completedVideos}/{metrics.totalVideos} Videos Completed
                {metrics.remainingVideos > 0 && (
                  <span> ({metrics.remainingVideos} remaining)</span>
                )}
              </span>
              <span className="font-mono font-semibold text-[#E7E9EA] tabular-nums">
                {pct}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#16181C] border border-[#2F3336] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  metrics.status === 'completed' ? 'bg-[#00BA7C]' : 'bg-[#1D9BF0]'
                }`}
                style={{ width: `${Math.min(100, metrics.percentage)}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-[12px] font-mono text-[#71767B] tabular-nums">
            <span>1x: {formatDuration(metrics.totalSpeedBreakdown[1])}</span>
            <span>·</span>
            <span>1.5x: {formatDuration(metrics.totalSpeedBreakdown[1.5])}</span>
            <span>·</span>
            <span>2x: {formatDuration(metrics.totalSpeedBreakdown[2])}</span>
            <span>·</span>
            <span>2.5x: {formatDuration(metrics.totalSpeedBreakdown[2.5])}</span>
          </div>
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-[#2F3336] bg-black pl-0 sm:pl-6 divide-y divide-[#2F3336]">
          {filteredVideos.length === 0 ? (
            <p className="text-[13px] text-[#71767B] py-5 text-center">
              No videos match the active filter in this chapter.
            </p>
          ) : (
            filteredVideos.map((video) => (
              <VideoCard
                key={video.videoId}
                video={video}
                isCompleted={completedSet.has(video.videoId)}
                selectedSpeed={selectedSpeed}
                availableChapters={availableChapters}
                onToggleComplete={onToggleVideoComplete}
                onReassignChapter={onReassignChapter}
                highlighted={highlightedVideoId === video.videoId}
              />
            ))
          )}
        </div>
      )}
    </section>
  );
}
