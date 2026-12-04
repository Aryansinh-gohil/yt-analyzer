import { env } from '../config/env.js';
import { parseYouTubeDuration } from '../utils/youtubeDurationParser.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Extract and validate YouTube playlist ID from a URL.
 */
export function extractPlaylistId(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') {
    throw new AppError('Please provide a YouTube playlist URL.', 400, 'INVALID_URL');
  }

  const trimmed = rawInput.trim();

  // Allow direct playlist ID if user pastes PL... / UU... / OLAK... etc.
  if (/^(PL|UU|LL|FL|RD|OLAK5uy_)[A-Za-z0-9_-]{8,}$/.test(trimmed)) {
    return trimmed;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw new AppError(
      'Invalid URL format. Please paste a valid YouTube playlist URL (e.g. https://www.youtube.com/playlist?list=...).',
      400,
      'INVALID_URL'
    );
  }

  const hostname = parsedUrl.hostname.toLowerCase().replace(/^www\./, '');
  const allowedHosts = ['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'];
  if (!allowedHosts.includes(hostname)) {
    throw new AppError(
      'Please enter a valid YouTube URL containing a playlist ID.',
      400,
      'INVALID_URL'
    );
  }

  const listId = parsedUrl.searchParams.get('list');
  if (!listId || !/^[A-Za-z0-9_-]{10,}$/.test(listId)) {
    throw new AppError(
      'No valid YouTube playlist ID (?list=...) found in this URL.',
      400,
      'MISSING_PLAYLIST_ID'
    );
  }

  return listId;
}

function pickBestThumbnail(thumbnails = {}) {
  return (
    thumbnails.high?.url ||
    thumbnails.medium?.url ||
    thumbnails.standard?.url ||
    thumbnails.maxres?.url ||
    thumbnails.default?.url ||
    ''
  );
}

async function fetchYouTubeJson(endpoint, params) {
  if (!env.YOUTUBE_API_KEY) {
    throw new AppError(
      'YouTube API key is not configured on the server. Set YOUTUBE_API_KEY in backend/.env.',
      503,
      'YOUTUBE_KEY_MISSING'
    );
  }

  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  Object.entries({ ...params, key: env.YOUTUBE_API_KEY }).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  });

  let response;
  try {
    response = await fetch(url.toString());
  } catch {
    throw new AppError(
      'Unable to reach YouTube Data API. Please check network connectivity and try again.',
      502,
      'YOUTUBE_NETWORK_ERROR'
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const reason = data?.error?.errors?.[0]?.reason || '';
    const message = data?.error?.message || 'YouTube API request failed.';

    if (response.status === 403 && reason.toLowerCase().includes('quota')) {
      throw new AppError(
        'YouTube API daily quota limit exceeded. Please try again later.',
        429,
        'YOUTUBE_QUOTA_EXCEEDED'
      );
    }
    if (reason === 'keyInvalid' || response.status === 400 && message.toLowerCase().includes('api key')) {
      throw new AppError(
        'Configured YouTube API key is invalid. Please check YOUTUBE_API_KEY in backend/.env.',
        502,
        'YOUTUBE_KEY_INVALID'
      );
    }
    if (response.status === 404 || reason === 'playlistNotFound') {
      throw new AppError(
        'Playlist not found. It may have been deleted or made private.',
        404,
        'PLAYLIST_NOT_FOUND'
      );
    }
    if (response.status === 403) {
      throw new AppError(
        'Access to this YouTube playlist is forbidden or private.',
        403,
        'PLAYLIST_FORBIDDEN'
      );
    }

    throw new AppError(`YouTube API error: ${message}`, 502, 'YOUTUBE_API_ERROR');
  }

  return data;
}

/**
 * Fetch playlist metadata, all paginated items, and batched video durations.
 */
export async function fetchYouTubePlaylistData(playlistUrl) {
  const playlistId = extractPlaylistId(playlistUrl);

  // 1. Playlist metadata
  const playlistRes = await fetchYouTubeJson('playlists', {
    part: 'snippet,status',
    id: playlistId,
  });

  if (!playlistRes.items || playlistRes.items.length === 0) {
    throw new AppError(
      'Playlist not found or it is set to private.',
      404,
      'PLAYLIST_NOT_FOUND'
    );
  }

  const playlistMeta = playlistRes.items[0];
  if (playlistMeta.status?.privacyStatus === 'private') {
    throw new AppError(
      'This playlist is private and cannot be analyzed.',
      403,
      'PLAYLIST_PRIVATE'
    );
  }

  const playlistTitle = playlistMeta.snippet?.title || 'Untitled Playlist';
  const channelTitle = playlistMeta.snippet?.channelTitle || '';
  const playlistThumbnail = pickBestThumbnail(playlistMeta.snippet?.thumbnails);

  // 2. Paginate through ALL playlistItems
  const rawItems = [];
  let pageToken = '';

  do {
    const itemsRes = await fetchYouTubeJson('playlistItems', {
      part: 'snippet,contentDetails,status',
      playlistId,
      maxResults: 50,
      pageToken,
    });

    if (Array.isArray(itemsRes.items)) {
      rawItems.push(...itemsRes.items);
    }
    pageToken = itemsRes.nextPageToken || '';
  } while (pageToken);

  if (rawItems.length === 0) {
    throw new AppError(
      'This playlist is empty and contains no videos.',
      400,
      'EMPTY_PLAYLIST'
    );
  }

  // 3. Collect valid video IDs in batches of 50
  const videoIds = [];
  const seenIds = new Set();

  rawItems.forEach((item) => {
    const vid = item.contentDetails?.videoId || item.snippet?.resourceId?.videoId;
    if (vid && !seenIds.has(vid)) {
      seenIds.add(vid);
      videoIds.push(vid);
    }
  });

  const videoDetailsMap = new Map();
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const videosRes = await fetchYouTubeJson('videos', {
      part: 'contentDetails,snippet,status',
      id: chunk.join(','),
    });

    (videosRes.items || []).forEach((v) => {
      videoDetailsMap.set(v.id, v);
    });
  }

  // 4. Normalize playlist videos in original sequence order
  const videos = rawItems.map((item, idx) => {
    const videoId =
      item.contentDetails?.videoId ||
      item.snippet?.resourceId?.videoId ||
      `unavailable_${idx + 1}`;
    const itemTitle = item.snippet?.title || 'Untitled Video';
    const itemStatus = item.status?.privacyStatus;
    const details = videoDetailsMap.get(videoId);

    const isUnavailable =
      !details ||
      itemTitle === 'Deleted video' ||
      itemTitle === 'Private video' ||
      itemStatus === 'private' ||
      details.status?.privacyStatus === 'private';

    const title = details?.snippet?.title || itemTitle;
    const duration = isUnavailable
      ? 0
      : parseYouTubeDuration(details?.contentDetails?.duration);
    const thumbnail =
      pickBestThumbnail(details?.snippet?.thumbnails) ||
      pickBestThumbnail(item.snippet?.thumbnails);

    return {
      videoId,
      title: isUnavailable ? `${title} (Unavailable)` : title,
      sequenceNumber: idx + 1,
      duration,
      thumbnail,
      youtubeUrl: `https://www.youtube.com/watch?v=${videoId}&list=${playlistId}`,
      isUnavailable,
    };
  });

  return {
    playlistId,
    playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
    playlistTitle,
    channelTitle,
    playlistThumbnail,
    videos,
  };
}
