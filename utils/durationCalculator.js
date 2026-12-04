export const PLAYBACK_SPEEDS = [1, 1.5, 2, 2.5];

/**
 * Calculate exact unrounded watching seconds for a given duration and speed.
 */
export function calculateRawPlaybackSeconds(originalSeconds, speed = 1) {
  const safeSeconds = Number(originalSeconds) || 0;
  const safeSpeed = Number(speed) > 0 ? Number(speed) : 1;
  return safeSeconds / safeSpeed;
}

/**
 * Round ONLY at the final display step to the nearest second.
 */
export function roundDisplaySeconds(rawSeconds) {
  return Math.max(0, Math.round(Number(rawSeconds) || 0));
}

/**
 * Calculate speed breakdown for all supported playback speeds from raw seconds.
 */
export function getSpeedBreakdown(originalSeconds) {
  const breakdown = {};
  for (const speed of PLAYBACK_SPEEDS) {
    breakdown[speed] = roundDisplaySeconds(
      calculateRawPlaybackSeconds(originalSeconds, speed)
    );
  }
  return breakdown;
}

/**
 * Format seconds into a readable string, e.g. "1h 10m", "46m 40s", "25:40".
 */
export function formatDuration(rawSeconds, { compact = false, includeHoursVerbose = false } = {}) {
  const totalSeconds = roundDisplaySeconds(rawSeconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (compact) {
    const mm = String(minutes).padStart(hours > 0 ? 2 : 1, '0');
    const ss = String(seconds).padStart(2, '0');
    if (hours > 0) {
      return `${hours}:${mm}:${ss}`;
    }
    return `${mm}:${ss}`;
  }

  if (includeHoursVerbose) {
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
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);
  return parts.join(' ');
}
