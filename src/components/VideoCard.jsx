import { useState } from 'react';
import {
  Check,
  ExternalLink,
  FolderEdit,
  PlaySquare,
  AlertCircle,
} from 'lucide-react';
import {
  calculateRawPlaybackSeconds,
  formatDuration,
} from '../utils/durationCalculator';

export default function VideoCard({
  video,
  isCompleted,
  selectedSpeed,
  availableChapters = [],
  onToggleComplete,
  onReassignChapter,
  highlighted = false,
}) {
  const [editingChapter, setEditingChapter] = useState(false);
  const [targetChapter, setTargetChapter] = useState(String(video.chapterNumber));
  const [savingChapter, setSavingChapter] = useState(false);

  const originalDuration = Number(video.duration) || 0;
  const speedSeconds = calculateRawPlaybackSeconds(originalDuration, selectedSpeed);

  const handleSaveChapter = async () => {
    const parsed = Number.parseInt(targetChapter, 10);
    if (Number.isNaN(parsed) || parsed === video.chapterNumber) {
      setEditingChapter(false);
      return;
    }
    setSavingChapter(true);
    try {
      await onReassignChapter(video.videoId, parsed);
      setEditingChapter(false);
    } finally {
      setSavingChapter(false);
    }
  };

  return (
    <div
      id={`video-${video.videoId}`}
      className={`px-4 py-3 transition-colors ${
        highlighted
          ? 'bg-[#1D9BF0]/10'
          : isCompleted
          ? 'bg-[#00BA7C]/[0.05] hover:bg-[#00BA7C]/[0.08]'
          : 'hover:bg-[#181818]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => onToggleComplete(video.videoId, !isCompleted)}
            aria-label={
              isCompleted
                ? `Mark "${video.title}" as unwatched`
                : `Mark "${video.title}" as watched`
            }
            aria-pressed={isCompleted}
            className={`mt-0.5 sm:mt-0 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D9BF0] ${
              isCompleted
                ? 'bg-[#00BA7C] border-[#00BA7C] text-black'
                : 'border-[#536471] bg-black hover:border-[#1D9BF0]'
            }`}
          >
            {isCompleted && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </button>

          <a
            href={video.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="relative w-24 h-[54px] rounded-lg overflow-hidden bg-[#16181C] border border-[#2F3336] shrink-0 hidden sm:block"
          >
            {video.thumbnail ? (
              <img
                src={video.thumbnail}
                alt={video.title}
                loading="lazy"
                className={`w-full h-full object-cover transition-opacity ${
                  isCompleted ? 'opacity-70' : 'opacity-95 hover:opacity-100'
                }`}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#536471]">
                <PlaySquare className="w-5 h-5" />
              </div>
            )}
          </a>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              {video.subtopicRaw ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-mono font-medium bg-[#16181C] border border-[#2F3336] text-[#E7E9EA] tabular-nums">
                  {video.subtopicRaw}
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-medium bg-[#16181C] border border-[#2F3336] text-[#71767B]">
                  #{video.sequenceNumber}
                </span>
              )}

              {video.isUnavailable && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-medium bg-[#F4212E]/10 border border-[#F4212E]/30 text-[#F4212E]">
                  <AlertCircle className="w-3 h-3" />
                  Unavailable
                </span>
              )}

              {isCompleted && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-medium bg-[#00BA7C]/15 text-[#00BA7C]">
                  Watched
                </span>
              )}
            </div>

            <p
              className={`text-[15px] leading-[20px] break-words ${
                isCompleted ? 'text-[#71767B]' : 'text-[#E7E9EA] font-medium'
              }`}
            >
              {video.title}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 pl-8 sm:pl-0 shrink-0">
          <div className="text-left sm:text-right">
            <p className="text-[13px] font-mono font-semibold text-[#E7E9EA] tabular-nums">
              {formatDuration(originalDuration, { compact: true })}
            </p>
            {selectedSpeed !== 1 && (
              <p className="text-[12px] font-mono text-[#1D9BF0] tabular-nums">
                @{selectedSpeed}x: {formatDuration(speedSeconds, { compact: true })}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {onReassignChapter && (
              <button
                type="button"
                onClick={() => {
                  setTargetChapter(String(video.chapterNumber));
                  setEditingChapter((v) => !v);
                }}
                title="Reassign chapter"
                className="p-2 rounded-full border border-[#2F3336] bg-transparent text-[#71767B] hover:text-[#E7E9EA] hover:bg-[#181818] transition-colors"
                aria-label="Reassign video chapter"
              >
                <FolderEdit className="w-3.5 h-3.5" />
              </button>
            )}

            <a
              href={video.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open video on YouTube"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#2F3336] bg-transparent text-[13px] font-semibold text-[#E7E9EA] hover:bg-[#181818] transition-colors"
            >
              <span className="hidden md:inline">Watch</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#71767B]" />
            </a>
          </div>
        </div>
      </div>

      {editingChapter && onReassignChapter && (
        <div className="mt-3 pt-3 border-t border-[#2F3336] flex flex-wrap items-center gap-2 pl-8">
          <span className="text-[13px] text-[#71767B]">Move to chapter:</span>
          <select
            value={targetChapter}
            onChange={(e) => setTargetChapter(e.target.value)}
            className="rounded-lg border border-[#2F3336] bg-black px-3 py-1.5 text-[13px] text-[#E7E9EA] focus:outline-none focus:border-[#1D9BF0]"
          >
            {availableChapters.map((chNum) => (
              <option key={chNum} value={chNum}>
                {chNum === -1 ? 'Miscellaneous' : `Chapter ${chNum}`}
              </option>
            ))}
            <option
              value={
                Math.max(
                  0,
                  ...availableChapters.filter((n) => n >= 0)
                ) + 1
              }
            >
              + New Chapter (
              {Math.max(0, ...availableChapters.filter((n) => n >= 0)) + 1})
            </option>
          </select>
          <button
            type="button"
            disabled={savingChapter}
            onClick={handleSaveChapter}
            className="px-3.5 py-1.5 rounded-full bg-[#1D9BF0] hover:bg-[#1A8CD8] text-[13px] font-semibold text-white disabled:opacity-50"
          >
            {savingChapter ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => setEditingChapter(false)}
            className="px-3.5 py-1.5 rounded-full border border-[#2F3336] text-[13px] font-semibold text-[#E7E9EA] hover:bg-[#181818]"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
