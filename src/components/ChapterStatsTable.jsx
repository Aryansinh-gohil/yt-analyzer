import { BarChart3, CheckCircle2 } from 'lucide-react';
import { formatDuration } from '../utils/durationCalculator';

export default function ChapterStatsTable({
  chapterMetrics = [],
  selectedSpeed = 1,
  onSelectChapter,
}) {
  if (!chapterMetrics.length) return null;

  const numberedChapters = chapterMetrics.filter((c) => c.chapterNumber !== -1);
  const baseForSummary = numberedChapters.length ? numberedChapters : chapterMetrics;

  const avgChapterDuration =
    baseForSummary.reduce((sum, ch) => sum + ch.totalDuration, 0) /
    baseForSummary.length;

  const longestChapter = baseForSummary.reduce((max, ch) =>
    ch.totalDuration > max.totalDuration ? ch : max
  );

  const shortestChapter = baseForSummary.reduce((min, ch) =>
    ch.totalDuration < min.totalDuration ? ch : min
  );

  return (
    <div className="rounded-xl border border-[#2F3336] bg-[#16181C] overflow-hidden">
      <div className="p-4 border-b border-[#2F3336] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#1D9BF0]" />
            <h3 className="text-x-sub text-[#E7E9EA]">Chapter Statistics</h3>
          </div>
          <p className="text-[13px] text-[#71767B] mt-0.5">
            Click any chapter row to jump directly to its videos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#71767B] tabular-nums">
          <span>
            Avg Chapter:{' '}
            <strong className="text-[#E7E9EA] font-mono">
              {formatDuration(avgChapterDuration)}
            </strong>
          </span>
          <span>·</span>
          <span>
            Longest:{' '}
            <strong className="text-[#1D9BF0] font-mono">
              {longestChapter.chapterNumber === -1
                ? 'Misc'
                : `Ch ${longestChapter.chapterNumber}`}{' '}
              ({formatDuration(longestChapter.totalDuration)})
            </strong>
          </span>
          <span>·</span>
          <span>
            Shortest:{' '}
            <strong className="text-[#E7E9EA] font-mono">
              {shortestChapter.chapterNumber === -1
                ? 'Misc'
                : `Ch ${shortestChapter.chapterNumber}`}{' '}
              ({formatDuration(shortestChapter.totalDuration)})
            </strong>
          </span>
        </div>
      </div>

      <div className="overflow-x-auto bg-black">
        <table className="w-full text-left border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-[#2F3336] text-[12px] text-[#71767B]">
              <th className="py-2.5 px-4 font-semibold">Chapter</th>
              <th className="py-2.5 px-3 font-semibold">Topics</th>
              <th className="py-2.5 px-3 font-semibold text-right">Videos</th>
              <th className="py-2.5 px-3 font-semibold text-right">Progress</th>
              <th className="py-2.5 px-3 font-semibold text-right">Original</th>
              <th className="py-2.5 px-3 font-semibold text-right">Avg Video</th>
              <th className="py-2.5 px-3 font-semibold text-right">
                At {selectedSpeed}x
              </th>
              <th className="py-2.5 px-3 font-semibold text-right">
                Left ({selectedSpeed}x)
              </th>
              <th className="py-2.5 px-4 font-semibold text-right">Share</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2F3336]">
            {chapterMetrics.map((ch) => {
              const pct = Math.round(ch.percentage);
              const label =
                ch.chapterNumber === -1
                  ? 'Miscellaneous'
                  : ch.chapterTitle &&
                    ch.chapterTitle.toLowerCase() !== `chapter ${ch.chapterNumber}`
                  ? `Ch ${String(ch.chapterNumber).padStart(2, '0')} — ${ch.chapterTitle}`
                  : `Chapter ${String(ch.chapterNumber).padStart(2, '0')}`;

              return (
                <tr
                  key={ch.chapterNumber}
                  onClick={() => onSelectChapter?.(ch.chapterNumber)}
                  className="hover:bg-[#181818] cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-4 font-medium text-[#E7E9EA] max-w-[230px]">
                    <div className="flex items-center gap-2 min-w-0">
                      {ch.status === 'completed' && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#00BA7C] shrink-0" />
                      )}
                      <span className="truncate">{label}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[12px] text-[#71767B] tabular-nums whitespace-nowrap">
                    {ch.subtopicRange || '—'}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-right text-[#E7E9EA] tabular-nums whitespace-nowrap">
                    {ch.completedVideos}/{ch.totalVideos}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                    <span
                      className={`font-mono font-semibold ${
                        ch.status === 'completed'
                          ? 'text-[#00BA7C]'
                          : ch.status === 'in_progress'
                          ? 'text-[#1D9BF0]'
                          : 'text-[#71767B]'
                      }`}
                    >
                      {pct}%
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-right text-[#E7E9EA] tabular-nums whitespace-nowrap">
                    {formatDuration(ch.totalDuration)}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-right text-[#71767B] tabular-nums whitespace-nowrap">
                    {formatDuration(ch.averageVideoDuration)}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-right text-[#1D9BF0] tabular-nums whitespace-nowrap">
                    {formatDuration(ch.selectedSpeedTotal)}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-right text-[#E7E9EA] tabular-nums whitespace-nowrap">
                    {formatDuration(ch.selectedSpeedRemaining)}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-right text-[#71767B] tabular-nums whitespace-nowrap">
                    {ch.playlistSharePercent.toFixed(1)}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
