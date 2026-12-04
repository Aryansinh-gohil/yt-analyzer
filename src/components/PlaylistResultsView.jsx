import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Film,
  Layers,
  RefreshCw,
  ChevronsDownUp,
  ChevronsUpDown,
  Youtube,
} from 'lucide-react';
import { playlistService } from '../services/playlistService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  PLAYBACK_SPEEDS,
  computePlaylistProgressMetrics,
  formatDuration,
} from '../utils/durationCalculator';
import StatsCard from './StatsCard';
import SpeedSelector from './SpeedSelector';
import LearningProgressPanel from './LearningProgressPanel';
import ChapterDurationChart from './ChapterDurationChart';
import ChapterStatsTable from './ChapterStatsTable';
import ChapterCard from './ChapterCard';

export default function PlaylistResultsView({
  analysis: initialAnalysis,
  initialCompletedIds = [],
  initialChapterFilter,
  highlightedVideoId,
  embeddedInPostFrame = false,
  onAnalysisReplaced,
}) {
  const { showToast } = useToast();
  const { refreshUser } = useAuth();

  const [analysis, setAnalysis] = useState(initialAnalysis);
  const [completedIds, setCompletedIds] = useState(
    () => new Set(initialCompletedIds)
  );
  const [selectedSpeed, setSelectedSpeed] = useState(1);
  const [chapterFilter, setChapterFilter] = useState('all');
  const [videoFilter, setVideoFilter] = useState('all');
  const [expandedMap, setExpandedMap] = useState(() => {
    const map = {};
    (initialAnalysis?.chapters || []).forEach((ch, idx) => {
      const targetMatch =
        initialChapterFilter !== undefined &&
        String(ch.chapterNumber) === String(initialChapterFilter);
      map[ch.chapterNumber] = targetMatch || idx === 0;
    });
    return map;
  });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setAnalysis(initialAnalysis);
    setCompletedIds(new Set(initialCompletedIds));
    const map = {};
    (initialAnalysis?.chapters || []).forEach((ch, idx) => {
      const targetMatch =
        initialChapterFilter !== undefined &&
        String(ch.chapterNumber) === String(initialChapterFilter);
      map[ch.chapterNumber] = targetMatch || idx === 0;
    });
    setExpandedMap(map);
  }, [initialAnalysis, initialCompletedIds, initialChapterFilter]);

  useEffect(() => {
    if (highlightedVideoId) {
      const el = document.getElementById(`video-${highlightedVideoId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [highlightedVideoId, expandedMap]);

  const metrics = useMemo(
    () =>
      computePlaylistProgressMetrics(
        analysis?.chapters || [],
        completedIds,
        selectedSpeed
      ),
    [analysis?.chapters, completedIds, selectedSpeed]
  );

  const availableChapters = useMemo(
    () => (analysis?.chapters || []).map((c) => c.chapterNumber),
    [analysis?.chapters]
  );

  const filteredChapters = useMemo(() => {
    return (analysis?.chapters || []).filter((ch, idx) => {
      const m = metrics.chapterMetrics[idx];
      if (!m) return true;
      if (chapterFilter === 'completed') return m.status === 'completed';
      if (chapterFilter === 'in_progress') return m.status === 'in_progress';
      if (chapterFilter === 'not_started') return m.status === 'not_started';
      return true;
    });
  }, [analysis?.chapters, metrics.chapterMetrics, chapterFilter]);

  const handleToggleVideoComplete = async (videoId, nextState) => {
    const prevSet = new Set(completedIds);
    const optimisticSet = new Set(completedIds);
    if (nextState) {
      optimisticSet.add(videoId);
    } else {
      optimisticSet.delete(videoId);
    }
    setCompletedIds(optimisticSet);

    try {
      await playlistService.toggleVideoProgress(
        analysis.playlistId,
        videoId,
        nextState
      );
      refreshUser();
    } catch (err) {
      setCompletedIds(prevSet);
      showToast(err.message || 'Could not save watch progress.', 'error');
    }
  };

  const handleReassignChapter = async (videoId, targetChapterNumber) => {
    try {
      const data = await playlistService.updateChapterAssignment(analysis._id, {
        videoId,
        targetChapterNumber,
      });
      setAnalysis(data.analysis);
      setExpandedMap((prev) => ({ ...prev, [targetChapterNumber]: true }));
      showToast('Chapter assignment updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update chapter assignment.', 'error');
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(analysis.playlistUrl);
      showToast('Playlist URL copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy URL.', 'error');
    }
  };

  const handleRefreshAnalysis = async () => {
    setRefreshing(true);
    try {
      const data = await playlistService.analyzePlaylist(analysis.playlistUrl);
      setAnalysis(data.analysis);
      setCompletedIds(new Set(data.completedVideoIds || []));
      onAnalysisReplaced?.(data.analysis, data.completedVideoIds || []);
      refreshUser();
      showToast('Playlist refreshed from YouTube.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to refresh playlist.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const allExpanded =
    filteredChapters.length > 0 &&
    filteredChapters.every((ch) => Boolean(expandedMap[ch.chapterNumber]));

  const toggleAllExpand = () => {
    const nextVal = !allExpanded;
    const nextMap = {};
    (analysis?.chapters || []).forEach((ch) => {
      nextMap[ch.chapterNumber] = nextVal;
    });
    setExpandedMap(nextMap);
  };

  if (!analysis) return null;

  const analyzedDate = new Date(analysis.analyzedAt);
  const formattedPostDate = `${analyzedDate.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })} · ${analyzedDate.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })}`;

  const channelLabel = analysis.channelTitle || 'YouTube Educational Playlist';
  const channelHandle = `@${channelLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 24) || 'youtube'}`;

  return (
    <div
      className={
        embeddedInPostFrame
          ? 'divide-y divide-[#2F3336] bg-black'
          : 'rounded-xl border border-[#2F3336] divide-y divide-[#2F3336] bg-black overflow-hidden'
      }
    >
      {/* 1. X-Style Focal Post (Playlist Header, Media Card, Timestamp, Speed & Engagement Stats) */}
      <article className="px-4 sm:px-5 pt-4 pb-3">
        {/* Post Author Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#1D9BF0]/15 border border-[#1D9BF0]/30 flex items-center justify-center shrink-0">
              <Youtube className="w-5 h-5 text-[#1D9BF0]" />
            </div>
            <div className="min-w-0 leading-snug">
              <p className="text-[15px] font-bold text-[#E7E9EA] truncate">
                {channelLabel}
              </p>
              <p className="text-[14px] text-[#71767B] truncate">
                {channelHandle}
              </p>
            </div>
          </div>

          <a
            href={analysis.playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="x-btn-primary py-1.5 px-4 text-[13px] shrink-0"
          >
            Open Playlist
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Post Title & Summary Copy */}
        <div className="mt-3.5 space-y-2">
          <h2 className="text-[20px] sm:text-[22px] leading-snug font-bold text-[#E7E9EA] break-words">
            {analysis.playlistTitle}
          </h2>
          <p className="text-[15px] text-[#E7E9EA]/90 leading-relaxed">
            Organized into{' '}
            <span className="font-semibold text-[#1D9BF0] tabular-nums">
              {metrics.totalChapters} chapters
            </span>{' '}
            and{' '}
            <span className="font-semibold text-[#E7E9EA] tabular-nums">
              {metrics.totalVideos} videos
            </span>
            . Total runtime{' '}
            <span className="font-mono font-semibold text-[#E7E9EA] tabular-nums">
              {formatDuration(metrics.totalDuration, { verbose: true })}
            </span>
            {metrics.watchedDuration > 0 && (
              <>
                {' '}
                —{' '}
                <span className="font-semibold text-[#00BA7C] tabular-nums">
                  {formatDuration(metrics.watchedDuration)} watched
                </span>
                ,{' '}
                <span className="font-semibold text-[#E7E9EA] tabular-nums">
                  {formatDuration(metrics.selectedSpeedRemaining)} remaining
                </span>{' '}
                at {selectedSpeed}x.
              </>
            )}
          </p>
        </div>

        {/* X-style Embedded Media Card */}
        {analysis.playlistThumbnail && (
          <a
            href={analysis.playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 block rounded-xl overflow-hidden border border-[#2F3336] bg-[#16181C] hover:border-[#536471] transition-colors"
          >
            <img
              src={analysis.playlistThumbnail}
              alt={analysis.playlistTitle}
              className="w-full h-44 sm:h-56 object-cover"
            />
            <div className="px-3.5 py-2.5 border-t border-[#2F3336] flex items-center justify-between gap-3 bg-black">
              <div className="min-w-0">
                <p className="text-[12px] text-[#71767B] truncate">
                  youtube.com · {analysis.playlistId}
                </p>
                <p className="text-[14px] font-semibold text-[#E7E9EA] truncate mt-0.5">
                  {analysis.playlistTitle}
                </p>
              </div>
              <ExternalLink className="w-4 h-4 text-[#71767B] shrink-0" />
            </div>
          </a>
        )}

        {/* Timestamp & Playback Speed Selector Row */}
        <div className="mt-3.5 pb-3 border-b border-[#2F3336] flex flex-wrap items-center justify-between gap-3">
          <span className="text-[14px] text-[#71767B] tabular-nums">
            {formattedPostDate} ·{' '}
            <strong className="text-[#E7E9EA] font-semibold">
              {metrics.overallPercentage.toFixed(1)}%
            </strong>{' '}
            Completed
          </span>

          <SpeedSelector
            selectedSpeed={selectedSpeed}
            onChange={setSelectedSpeed}
          />
        </div>

        {/* X-style Inline Metrics Line */}
        <div className="py-3 border-b border-[#2F3336] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[14px] tabular-nums">
          <span>
            <strong className="font-bold text-[#E7E9EA]">
              {metrics.totalChapters}
            </strong>{' '}
            <span className="text-[#71767B]">Chapters</span>
          </span>
          <span>
            <strong className="font-bold text-[#E7E9EA]">
              {metrics.totalVideos}
            </strong>{' '}
            <span className="text-[#71767B]">Videos</span>
          </span>
          <span>
            <strong className="font-bold text-[#1D9BF0] font-mono">
              {formatDuration(metrics.selectedSpeedTotal)}
            </strong>{' '}
            <span className="text-[#71767B]">at {selectedSpeed}x</span>
          </span>
          <span>
            <strong className="font-bold text-[#00BA7C]">
              {metrics.completedVideos}
            </strong>{' '}
            <span className="text-[#71767B]">Watched</span>
          </span>
          <span>
            <strong className="font-bold text-[#E7E9EA]">
              {metrics.remainingVideos}
            </strong>{' '}
            <span className="text-[#71767B]">Remaining</span>
          </span>
        </div>

        {/* X-style Post Action Bar */}
        <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium text-[#71767B] hover:text-[#1D9BF0] hover:bg-[#1D9BF0]/10 transition-colors"
            >
              <Copy className="w-4 h-4" />
              Copy URL
            </button>
            <button
              type="button"
              onClick={handleRefreshAnalysis}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium text-[#71767B] hover:text-[#00BA7C] hover:bg-[#00BA7C]/10 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
              />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={toggleAllExpand}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium text-[#71767B] hover:text-[#E7E9EA] hover:bg-[#181818] transition-colors"
            >
              {allExpanded ? (
                <>
                  <ChevronsDownUp className="w-4 h-4" />
                  Collapse Chapters
                </>
              ) : (
                <>
                  <ChevronsUpDown className="w-4 h-4" />
                  Expand Chapters
                </>
              )}
            </button>
          </div>

          <span className="text-[12px] font-mono text-[#71767B] tabular-nums px-2">
            Active: {selectedSpeed}x
          </span>
        </div>
      </article>

      {/* 2. Detailed 6-Metric Grid */}
      <section className="px-4 sm:px-5 py-4 bg-black">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <StatsCard
            label="Total Chapters"
            value={metrics.totalChapters}
            subtext={
              (analysis.chapters || []).some((c) => c.chapterNumber === -1)
                ? '+ Miscellaneous'
                : 'Auto-detected'
            }
            icon={Layers}
          />
          <StatsCard
            label="Total Videos"
            value={metrics.totalVideos}
            subtext={`${metrics.completedVideos} watched · ${metrics.remainingVideos} left`}
            icon={Film}
          />
          <StatsCard
            label="Original Duration"
            value={formatDuration(metrics.totalDuration)}
            subtext={formatDuration(metrics.totalDuration, { verbose: true })}
            icon={Clock}
          />
          <StatsCard
            label={`At ${selectedSpeed}x Speed`}
            value={formatDuration(metrics.selectedSpeedTotal)}
            subtext={`Full playlist @ ${selectedSpeed}x`}
            icon={BookOpen}
            accent="blue"
          />
          <StatsCard
            label="Watched Duration"
            value={formatDuration(metrics.watchedDuration)}
            subtext={`${metrics.overallPercentage.toFixed(1)}% completed`}
            icon={CheckCircle2}
            accent="emerald"
          />
          <StatsCard
            label={`Remaining (${selectedSpeed}x)`}
            value={formatDuration(metrics.selectedSpeedRemaining)}
            subtext={`Original left: ${formatDuration(metrics.remainingDuration)}`}
            icon={Clock}
          />
        </div>
      </section>

      {/* 3. Learning Progress & Remaining Watching Time */}
      <section className="px-4 sm:px-5 py-4 bg-black">
        <LearningProgressPanel
          metrics={metrics}
          selectedSpeed={selectedSpeed}
          onSelectSpeed={setSelectedSpeed}
        />
      </section>

      {/* 4. Chapter Time Distribution Chart & Chapter Statistics Table */}
      <section className="px-4 sm:px-5 py-4 bg-black space-y-4">
        <ChapterDurationChart chapterMetrics={metrics.chapterMetrics} />
        <ChapterStatsTable
          chapterMetrics={metrics.chapterMetrics}
          selectedSpeed={selectedSpeed}
          onSelectChapter={(chapterNum) => {
            setChapterFilter('all');
            setExpandedMap((prev) => ({ ...prev, [chapterNum]: true }));
            requestAnimationFrame(() => {
              document
                .getElementById(`chapter-${chapterNum}`)
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
          }}
        />
      </section>

      {/* 5. X-Style Chapter & Video Filter Tabs */}
      <section className="bg-black">
        <div className="grid grid-cols-4 border-b border-[#2F3336]">
          {[
            { id: 'all', label: 'All Chapters' },
            { id: 'completed', label: 'Completed' },
            { id: 'in_progress', label: 'In Progress' },
            { id: 'not_started', label: 'Not Started' },
          ].map((opt) => {
            const active = chapterFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChapterFilter(opt.id)}
                className="relative flex items-center justify-center py-3 px-2 text-[13px] font-semibold hover:bg-[#181818] transition-colors"
              >
                <span
                  className={`truncate ${
                    active ? 'text-[#E7E9EA]' : 'text-[#71767B]'
                  }`}
                >
                  {opt.label}
                </span>
                {active && (
                  <span className="absolute bottom-0 h-[3px] w-14 rounded-full bg-[#1D9BF0]" />
                )}
              </button>
            );
          })}
        </div>

        <div className="px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#16181C]/50">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[12px] font-semibold text-[#71767B] mr-1">
              Videos:
            </span>
            {[
              { id: 'all', label: 'All' },
              { id: 'completed', label: 'Watched' },
              { id: 'not_completed', label: 'Remaining' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setVideoFilter(opt.id)}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors ${
                  videoFilter === opt.id
                    ? 'bg-[#E7E9EA] text-black'
                    : 'bg-black text-[#71767B] hover:text-[#E7E9EA] border border-[#2F3336]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="text-[12px] text-[#71767B] tabular-nums">
            Showing {filteredChapters.length} of {(analysis?.chapters || []).length} chapters
          </span>
        </div>
      </section>

      {/* 6. Thread of Chapters & Video Replies */}
      <div className="divide-y divide-[#2F3336]">
        {filteredChapters.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-[15px] font-semibold text-[#E7E9EA]">
              No chapters match the selected filter
            </p>
            <p className="text-[13px] text-[#71767B] mt-1">
              Switch back to &quot;All Chapters&quot; to view every chapter in this playlist.
            </p>
          </div>
        ) : (
          filteredChapters.map((chapter) => {
            const metricIndex = (analysis?.chapters || []).findIndex(
              (c) => c.chapterNumber === chapter.chapterNumber
            );
            const chMetrics = metrics.chapterMetrics[metricIndex];

            return (
              <ChapterCard
                key={chapter.chapterNumber}
                chapter={chapter}
                metrics={chMetrics}
                selectedSpeed={selectedSpeed}
                completedSet={completedIds}
                videoFilter={videoFilter}
                isExpanded={Boolean(expandedMap[chapter.chapterNumber])}
                onToggleExpand={() =>
                  setExpandedMap((prev) => ({
                    ...prev,
                    [chapter.chapterNumber]: !prev[chapter.chapterNumber],
                  }))
                }
                onToggleVideoComplete={handleToggleVideoComplete}
                onReassignChapter={handleReassignChapter}
                availableChapters={availableChapters}
                highlightedVideoId={highlightedVideoId}
                threadMode
              />
            );
          })
        )}
      </div>

      {/* 7. Total Playlist Summary Footer */}
      <section className="px-4 sm:px-5 py-4 bg-[#16181C]/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#1D9BF0]">
              Total Playlist
            </p>
            <h3 className="text-x-sub text-[#E7E9EA] mt-0.5">
              Complete Playback Speed Summary
            </h3>
          </div>
          <span className="text-[13px] text-[#71767B] tabular-nums">
            {metrics.totalChapters} Chapters · {metrics.totalVideos} Videos
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 rounded-xl border border-[#2F3336] bg-black divide-y md:divide-y-0 md:divide-x divide-[#2F3336]">
          {PLAYBACK_SPEEDS.map((speed) => (
            <div
              key={speed}
              className={`p-3.5 transition-colors ${
                selectedSpeed === speed ? 'bg-[#1D9BF0]/10' : ''
              }`}
            >
              <p className="text-[12px] text-[#71767B]">
                {speed === 1 ? 'Original Duration (1x)' : `Completion at ${speed}x`}
              </p>
              <p className="text-[18px] font-mono font-bold text-[#E7E9EA] mt-1 tabular-nums">
                {formatDuration(metrics.totalSpeedBreakdown[speed])}
              </p>
              <p className="text-[12px] font-mono text-[#71767B] mt-1 tabular-nums">
                Remaining: {formatDuration(metrics.remainingSpeedBreakdown[speed])}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
