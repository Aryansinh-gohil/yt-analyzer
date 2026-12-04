import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { formatDuration } from '../utils/durationCalculator';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-[#2F3336] bg-black p-3 text-[12px]">
      <p className="font-semibold text-[#E7E9EA] mb-1.5">{item.fullName}</p>
      <p className="text-[#00BA7C] tabular-nums">
        Watched: {formatDuration(item.watchedSeconds)}
      </p>
      <p className="text-[#1D9BF0] tabular-nums">
        Remaining: {formatDuration(item.remainingSeconds)}
      </p>
    </div>
  );
}

export default function ChapterDurationChart({ chapterMetrics = [] }) {
  if (!chapterMetrics.length) return null;

  const data = chapterMetrics.map((ch) => ({
    name: ch.chapterNumber === -1 ? 'Misc' : `Ch ${ch.chapterNumber}`,
    fullName:
      ch.chapterNumber === -1
        ? 'Miscellaneous'
        : `Ch ${ch.chapterNumber}: ${ch.chapterTitle}`,
    watchedMinutes: Number((ch.watchedDuration / 60).toFixed(1)),
    remainingMinutes: Number((ch.remainingDuration / 60).toFixed(1)),
    watchedSeconds: ch.watchedDuration,
    remainingSeconds: ch.remainingDuration,
  }));

  return (
    <div className="rounded-xl border border-[#2F3336] bg-[#16181C] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-x-sub text-[#E7E9EA]">
            Chapter Time Distribution
          </h3>
          <p className="text-[13px] text-[#71767B]">
            Watched vs. remaining duration (minutes) across chapters
          </p>
        </div>
        <div className="flex items-center gap-4 text-[12px] text-[#71767B]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#00BA7C]" />
            Watched
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#1D9BF0]" />
            Remaining
          </span>
        </div>
      </div>

      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2F3336" vertical={false} />
            <XAxis
              dataKey="name"
              stroke="#71767B"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: '#2F3336' }}
            />
            <YAxis
              stroke="#71767B"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              unit="m"
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#181818' }} />
            <Bar dataKey="watchedMinutes" stackId="a" fill="#00BA7C" radius={[0, 0, 0, 0]} />
            <Bar dataKey="remainingMinutes" stackId="a" fill="#1D9BF0" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
