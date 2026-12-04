export default function StatsCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'default',
}) {
  const iconColor =
    accent === 'blue' || accent === 'violet'
      ? 'text-[#1D9BF0]'
      : accent === 'emerald'
      ? 'text-[#00BA7C]'
      : 'text-[#71767B]';

  return (
    <div className="rounded-xl border border-[#2F3336] bg-[#16181C] p-3.5 transition-colors hover:bg-[#181818]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-[#71767B] truncate">
          {label}
        </span>
        {Icon && <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />}
      </div>
      <div className="mt-2 text-[20px] leading-tight font-bold text-[#E7E9EA] tabular-nums">
        {value}
      </div>
      {subtext && (
        <p className="mt-1 text-[12px] text-[#71767B] tabular-nums truncate">
          {subtext}
        </p>
      )}
    </div>
  );
}
