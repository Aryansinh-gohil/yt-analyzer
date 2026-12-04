import { CheckCircle2, Timer } from 'lucide-react';
import {
  PLAYBACK_SPEEDS,
  formatDuration,
} from '../utils/durationCalculator';

export default function LearningProgressPanel({ metrics, selectedSpeed, onSelectSpeed }) {
  const pctFormatted = metrics.overallPercentage.toFixed(2);
  const isAllComplete =
    metrics.totalVideos > 0 && metrics.completedVideos === metrics.totalVideos;

  return (
    <section className="rounded-xl border border-[#2F3336] bg-[#16181C] p-4 sm:p-5">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
        <div className="flex-1 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#1D9BF0]">
                Your Learning Progress
              </p>
              <h2 className="text-x-section text-[#E7E9EA] mt-0.5 tabular-nums">
                {pctFormatted}% Complete
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-black border border-[#2F3336] text-[#E7E9EA] tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#00BA7C]" />
              {metrics.completedVideos} / {metrics.totalVideos} Videos
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-black border border-[#2F3336] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                isAllComplete ? 'bg-[#00BA7C]' : 'bg-[#1D9BF0]'
              }`}
              style={{ width: `${Math.min(100, metrics.overallPercentage)}%` }}
            />
          </div>

          {/* Hairline-divided compact 4-column summary strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl border border-[#2F3336] bg-black divide-y sm:divide-y-0 sm:divide-x divide-[#2F3336]">
            <div className="p-3">
              <p className="text-[12px] text-[#71767B]">Total Videos</p>
              <p className="text-[17px] font-bold text-[#E7E9EA] mt-0.5 tabular-nums">
                {metrics.totalVideos}
              </p>
            </div>
            <div className="p-3">
              <p className="text-[12px] text-[#71767B]">Completed</p>
              <p className="text-[17px] font-bold text-[#00BA7C] mt-0.5 tabular-nums">
                {metrics.completedVideos}
              </p>
            </div>
            <div className="p-3">
              <p className="text-[12px] text-[#71767B]">Remaining</p>
              <p className="text-[17px] font-bold text-[#E7E9EA] mt-0.5 tabular-nums">
                {metrics.remainingVideos}
              </p>
            </div>
            <div className="p-3">
              <p className="text-[12px] text-[#71767B]">Watched / Left</p>
              <p className="text-[13px] font-mono font-semibold text-[#E7E9EA] mt-1 tabular-nums">
                <span className="text-[#00BA7C]">
                  {formatDuration(metrics.watchedDuration)}
                </span>{' '}
                / {formatDuration(metrics.remainingDuration)}
              </p>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-72 shrink-0 rounded-xl border border-[#2F3336] bg-black p-3.5">
          <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#71767B] mb-2.5">
            <Timer className="w-3.5 h-3.5 text-[#1D9BF0]" />
            Remaining Watching Time
          </div>

          <div className="overflow-hidden rounded-lg border border-[#2F3336]">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#2F3336] text-[12px] text-[#71767B]">
                  <th className="py-2 px-3 font-medium">Speed</th>
                  <th className="py-2 px-3 font-medium text-right">Remaining</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2F3336]">
                {PLAYBACK_SPEEDS.map((speed) => {
                  const isActive = selectedSpeed === speed;
                  return (
                    <tr
                      key={speed}
                      onClick={() => onSelectSpeed?.(speed)}
                      className={`cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[#1D9BF0]/15 text-[#E7E9EA]'
                          : 'hover:bg-[#181818] text-[#71767B]'
                      }`}
                    >
                      <td className="py-2 px-3 font-mono font-semibold">
                        {speed}x
                        {isActive && (
                          <span className="ml-2 text-[11px] font-sans font-semibold text-[#1D9BF0]">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 font-mono text-right text-[#E7E9EA] tabular-nums">
                        {formatDuration(metrics.remainingSpeedBreakdown[speed])}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[12px] text-[#71767B]">
            Based strictly on {metrics.remainingVideos} unwatched{' '}
            {metrics.remainingVideos === 1 ? 'video' : 'videos'}.
          </p>
        </div>
      </div>
    </section>
  );
}
