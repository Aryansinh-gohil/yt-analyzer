/**
 * Extracts chapter & subtopic numbering (X.Y) from anywhere in a video title.
 * X = chapter number, Y = subtopic number.
 *
 * Supported formats:
 *   Leading:  "1.0 - Introduction", "1.10 - Advanced", "10.1: Title", "[1.2] Title", "Lec 1.2 - Title"
 *   Trailing: "Introduction 1.0", "Phases of Compiler - 1.2", "Lexical Analysis | 2.0", "Parsing (1.10)"
 *   Anywhere: "Compiler Design | 1.2 | Phases", "OS Lec 3.4 - Deadlock", "DBMS (2.1) Normalization"
 */
const LEADING_NUMBER_REGEX =
  /^\s*(?:(?:lec(?:ture)?|ch(?:apter)?|part|unit|module|video|ep(?:isode)?)\s*[#:\-.]?\s*)?[\[(#]?\s*(\d+)\.(\d+)(?!\d)(?!\.\d)(?=\s|$|[\]):\-–—.])\s*[\]):\-–—.]*\s*(.*)$/i;

const TRAILING_NUMBER_REGEX =
  /^(.*?)(?:[\s|\-–—:,]+(?:(?:lec(?:ture)?|ch(?:apter)?|part|unit|module|video|ep(?:isode)?)\s*[#:\-.]?\s*)?|[\s\[(]+)(?<![a-zA-Z\d.])(\d+)\.(\d+)(?!\d)(?!\.\d)\.?\s*[\])]*\s*$/i;

const ANYWHERE_NUMBER_REGEX =
  /(?:^|[\s|\-–—:,\/(\[#])(?:(?:lec(?:ture)?|ch(?:apter)?|part|unit|module|video|ep(?:isode)?)\s*[#:\-.]?\s*)?(?<![a-zA-Z\d.])(\d+)\.(\d+)(?!\d)(?!\.\d)(?=$|[\s|\-–—:,\/)\].])/i;

function cleanMatchedSegment(before, after, fallbackTitle) {
  const left = (before || '').replace(/[\s|\-–—:,#\[(]+$/g, '').trim();
  const right = (after || '').replace(/^[\s|\-–—:,.\])]+/g, '').trim();

  if (left && right) {
    return `${left} | ${right}`;
  }
  return left || right || fallbackTitle.trim();
}

/**
 * Parse a single video title for chapter and subtopic numbers.
 * @param {string} title
 * @returns {{ chapterNumber: number, subtopicNumber: number, subtopicRaw: string, cleanTitle: string, isNumbered: boolean }}
 */
export function parseVideoNumbering(title) {
  if (!title || typeof title !== 'string') {
    return {
      chapterNumber: -1,
      subtopicNumber: -1,
      subtopicRaw: '',
      cleanTitle: 'Untitled Video',
      isNumbered: false,
    };
  }

  const leadingMatch = title.match(LEADING_NUMBER_REGEX);
  if (leadingMatch) {
    const chapterNumber = Number.parseInt(leadingMatch[1], 10);
    const subtopicNumber = Number.parseInt(leadingMatch[2], 10);
    const subtopicRaw = `${leadingMatch[1]}.${leadingMatch[2]}`;
    const cleanTitle = (leadingMatch[3] || '').trim() || title.trim();

    return {
      chapterNumber,
      subtopicNumber,
      subtopicRaw,
      cleanTitle,
      isNumbered: true,
    };
  }

  const trailingMatch = title.match(TRAILING_NUMBER_REGEX);
  if (trailingMatch) {
    const chapterNumber = Number.parseInt(trailingMatch[2], 10);
    const subtopicNumber = Number.parseInt(trailingMatch[3], 10);
    const subtopicRaw = `${trailingMatch[2]}.${trailingMatch[3]}`;
    const rawClean = (trailingMatch[1] || '')
      .replace(/[\s|\-–—:,#\[(]+$/g, '')
      .trim();
    const cleanTitle = rawClean || title.trim();

    return {
      chapterNumber,
      subtopicNumber,
      subtopicRaw,
      cleanTitle,
      isNumbered: true,
    };
  }

  const anywhereMatch = title.match(ANYWHERE_NUMBER_REGEX);
  if (anywhereMatch) {
    const chapterNumber = Number.parseInt(anywhereMatch[1], 10);
    const subtopicNumber = Number.parseInt(anywhereMatch[2], 10);
    const subtopicRaw = `${anywhereMatch[1]}.${anywhereMatch[2]}`;
    const matchIndex = anywhereMatch.index ?? 0;
    const before = title.slice(0, matchIndex);
    const after = title.slice(matchIndex + anywhereMatch[0].length);
    const cleanTitle = cleanMatchedSegment(before, after, title);

    return {
      chapterNumber,
      subtopicNumber,
      subtopicRaw,
      cleanTitle,
      isNumbered: true,
    };
  }

  return {
    chapterNumber: -1,
    subtopicNumber: -1,
    subtopicRaw: '',
    cleanTitle: title.trim(),
    isNumbered: false,
  };
}

/**
 * Derive a descriptive chapter title from anywhere across the chapter's videos.
 */
function deriveChapterTitle(chapterNumber, sortedVideos) {
  if (chapterNumber === -1) {
    return 'Miscellaneous';
  }

  // 1. Prefer descriptive X.0 intro video title
  const introVideo = sortedVideos.find((v) => v.subtopicNumber === 0);
  if (introVideo) {
    const parsed = parseVideoNumbering(introVideo.title);
    const lower = (parsed.cleanTitle || '').toLowerCase();
    if (
      parsed.cleanTitle &&
      lower !== 'introduction' &&
      lower !== 'intro' &&
      parsed.cleanTitle !== parsed.subtopicRaw
    ) {
      return parsed.cleanTitle;
    }
  }

  // 2. Look for explicit "Chapter X: <Title>" / "Unit X - <Title>" anywhere in videos
  const explicitChapterRegex = new RegExp(
    `(?:chapter|ch|unit|module|part)\\s*0?${chapterNumber}\\s*[:\\-–—]+\\s*([^|\\[\\]()]+)`,
    'i'
  );
  for (const video of sortedVideos) {
    const match = (video.title || '').match(explicitChapterRegex);
    if (match && match[1] && match[1].trim().length >= 3) {
      return match[1].trim();
    }
  }

  // 3. Look for a shared topic segment (split by |, —, –, :, -) across 2+ videos in this chapter
  if (sortedVideos.length >= 2) {
    const segmentCounts = new Map();
    const segmentOriginal = new Map();

    sortedVideos.forEach((video) => {
      const parsed = parseVideoNumbering(video.title);
      const parts = parsed.cleanTitle
        .split(/\s*(?:\||—|–|:|\s-\s)\s*/)
        .map((p) => p.trim())
        .filter((p) => p.length >= 3);

      const uniqueInVideo = new Set();
      parts.forEach((part) => {
        const key = part.toLowerCase();
        if (!uniqueInVideo.has(key)) {
          uniqueInVideo.add(key);
          segmentCounts.set(key, (segmentCounts.get(key) || 0) + 1);
          if (!segmentOriginal.has(key)) {
            segmentOriginal.set(key, part);
          }
        }
      });
    });

    let bestKey = '';
    let bestCount = 1;
    for (const [key, count] of segmentCounts.entries()) {
      if (count > bestCount) {
        bestCount = count;
        bestKey = key;
      }
    }

    if (bestKey) {
      return segmentOriginal.get(bestKey);
    }
  }

  // 4. Fallback: intro video label or first video's primary clean segment
  if (introVideo) {
    return `Chapter ${chapterNumber} — Introduction`;
  }

  if (sortedVideos.length > 0) {
    const firstParsed = parseVideoNumbering(sortedVideos[0].title);
    const primarySegment = firstParsed.cleanTitle
      .split(/\s*(?:\||—|–)\s*/)[0]
      ?.trim();
    if (primarySegment && primarySegment !== firstParsed.subtopicRaw) {
      return primarySegment;
    }
  }

  return `Chapter ${chapterNumber}`;
}

/**
 * Group playlist videos into chapters, preserving original order as tie-breaker,
 * sorting subtopics numerically (so 1.10 comes after 1.9, not after 1.1),
 * and placing unnumbered videos in Miscellaneous.
 *
 * @param {Array<{videoId: string, title: string, sequenceNumber?: number, duration?: number, thumbnail?: string, youtubeUrl?: string, isUnavailable?: boolean}>} videos
 * @returns {{ chapters: Array, totalChapters: number, totalVideos: number, totalDuration: number }}
 */
export function groupVideosIntoChapters(videos = []) {
  const chapterMap = new Map();

  videos.forEach((video, index) => {
    const sequenceNumber =
      typeof video.sequenceNumber === 'number' ? video.sequenceNumber : index + 1;
    const parsed = parseVideoNumbering(video.title);

    const normalizedVideo = {
      videoId: video.videoId,
      title: video.title,
      sequenceNumber,
      chapterNumber: parsed.chapterNumber,
      subtopicNumber: parsed.subtopicNumber,
      subtopicRaw: parsed.subtopicRaw,
      duration: Number(video.duration) || 0,
      thumbnail: video.thumbnail || '',
      youtubeUrl:
        video.youtubeUrl || `https://www.youtube.com/watch?v=${video.videoId}`,
      isUnavailable: Boolean(video.isUnavailable),
    };

    const key = normalizedVideo.chapterNumber;
    if (!chapterMap.has(key)) {
      chapterMap.set(key, []);
    }
    chapterMap.get(key).push(normalizedVideo);
  });

  const sortedChapterKeys = Array.from(chapterMap.keys()).sort((a, b) => {
    if (a === -1) return 1;
    if (b === -1) return -1;
    return a - b;
  });

  const chapters = sortedChapterKeys.map((chapterNumber) => {
    const group = chapterMap.get(chapterNumber);

    const sortedVideos = [...group].sort((a, b) => {
      if (chapterNumber === -1) {
        return a.sequenceNumber - b.sequenceNumber;
      }
      if (a.subtopicNumber !== b.subtopicNumber) {
        return a.subtopicNumber - b.subtopicNumber;
      }
      return a.sequenceNumber - b.sequenceNumber;
    });

    const totalDuration = sortedVideos.reduce(
      (sum, item) => sum + (Number(item.duration) || 0),
      0
    );

    return {
      chapterNumber,
      chapterTitle: deriveChapterTitle(chapterNumber, sortedVideos),
      totalDuration,
      videos: sortedVideos,
    };
  });

  const totalVideos = videos.length;
  const totalChapters = chapters.filter((c) => c.chapterNumber !== -1).length;
  const totalDuration = chapters.reduce((sum, ch) => sum + ch.totalDuration, 0);

  return {
    chapters,
    totalChapters,
    totalVideos,
    totalDuration,
  };
}

/**
 * Recalculate chapter groupings and durations after manual video reassignment.
 * Preserves user-customized chapter titles where available.
 */
export function regroupExistingChapters(chapters = [], customTitles = {}) {
  const allVideos = [];
  const existingTitles = { ...customTitles };

  chapters.forEach((ch) => {
    if (ch.chapterNumber !== undefined && ch.chapterTitle && !existingTitles[ch.chapterNumber]) {
      existingTitles[ch.chapterNumber] = ch.chapterTitle;
    }
    (ch.videos || []).forEach((video) => {
      allVideos.push(video);
    });
  });

  const chapterMap = new Map();
  allVideos.forEach((video) => {
    const key = typeof video.chapterNumber === 'number' ? video.chapterNumber : -1;
    if (!chapterMap.has(key)) {
      chapterMap.set(key, []);
    }
    chapterMap.get(key).push(video);
  });

  const sortedKeys = Array.from(chapterMap.keys()).sort((a, b) => {
    if (a === -1) return 1;
    if (b === -1) return -1;
    return a - b;
  });

  const nextChapters = sortedKeys.map((chapterNumber) => {
    const group = chapterMap.get(chapterNumber);
    const sortedVideos = [...group].sort((a, b) => {
      if (chapterNumber === -1) {
        return a.sequenceNumber - b.sequenceNumber;
      }
      const subA = typeof a.subtopicNumber === 'number' ? a.subtopicNumber : -1;
      const subB = typeof b.subtopicNumber === 'number' ? b.subtopicNumber : -1;
      if (subA !== subB) {
        return subA - subB;
      }
      return a.sequenceNumber - b.sequenceNumber;
    });

    const totalDuration = sortedVideos.reduce(
      (sum, item) => sum + (Number(item.duration) || 0),
      0
    );

    const fallbackTitle =
      chapterNumber === -1
        ? 'Miscellaneous'
        : existingTitles[chapterNumber] || deriveChapterTitle(chapterNumber, sortedVideos);

    return {
      chapterNumber,
      chapterTitle: fallbackTitle,
      totalDuration,
      videos: sortedVideos,
    };
  });

  return {
    chapters: nextChapters,
    totalChapters: nextChapters.filter((c) => c.chapterNumber !== -1).length,
    totalVideos: allVideos.length,
    totalDuration: nextChapters.reduce((sum, ch) => sum + ch.totalDuration, 0),
  };
}
