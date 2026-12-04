/**
 * Converts a YouTube ISO 8601 duration string (e.g. "PT1H23M45S", "PT10M30S", "PT45S", "P1DT2H")
 * into an exact integer count of seconds.
 */
export function parseYouTubeDuration(isoDuration) {
  if (!isoDuration || typeof isoDuration !== 'string') {
    return 0;
  }

  const trimmed = isoDuration.trim();
  const match = trimmed.match(
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i
  );

  if (!match) {
    return 0;
  }

  const days = Number.parseInt(match[1] || '0', 10);
  const hours = Number.parseInt(match[2] || '0', 10);
  const minutes = Number.parseInt(match[3] || '0', 10);
  const seconds = Number.parseInt(match[4] || '0', 10);

  return days * 86400 + hours * 3600 + minutes * 60 + seconds;
}
