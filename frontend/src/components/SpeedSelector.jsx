import { Gauge } from 'lucide-react';
import { PLAYBACK_SPEEDS } from '../utils/durationCalculator';

export default function SpeedSelector({ selectedSpeed, onChange }) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#2F3336] bg-black p-1">
      <div className="flex items-center gap-1.5 pl-3 pr-2 text-[13px] font-medium text-[#71767B]">
        <Gauge className="w-4 h-4 text-[#1D9BF0]" />
        <span>Speed</span>
      </div>
      <div
        className="flex items-center gap-1"
        role="group"
        aria-label="Playback speed selector"
      >
        {PLAYBACK_SPEEDS.map((speed) => {
          const active = selectedSpeed === speed;
          return (
            <button
              key={speed}
              type="button"
              onClick={() => onChange(speed)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-mono font-semibold transition-colors tabular-nums ${
                active
                  ? 'bg-[#1D9BF0] text-white'
                  : 'text-[#71767B] hover:text-[#E7E9EA] hover:bg-[#181818]'
              }`}
              aria-pressed={active}
            >
              {speed}x
            </button>
          );
        })}
      </div>
    </div>
  );
}
