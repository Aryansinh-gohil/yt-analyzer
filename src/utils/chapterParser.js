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
    return {
      chapterNumber: Number.parseInt(leadingMatch[1], 10),
      subtopicNumber: Number.parseInt(leadingMatch[2], 10),
      subtopicRaw: `${leadingMatch[1]}.${leadingMatch[2]}`,
      cleanTitle: (leadingMatch[3] || '').trim() || title.trim(),
      isNumbered: true,
    };
  }

  const trailingMatch = title.match(TRAILING_NUMBER_REGEX);
  if (trailingMatch) {
    const rawClean = (trailingMatch[1] || '')
      .replace(/[\s|\-–—:,#\[(]+$/g, '')
      .trim();

    return {
      chapterNumber: Number.parseInt(trailingMatch[2], 10),
      subtopicNumber: Number.parseInt(trailingMatch[3], 10),
      subtopicRaw: `${trailingMatch[2]}.${trailingMatch[3]}`,
      cleanTitle: rawClean || title.trim(),
      isNumbered: true,
    };
  }

  const anywhereMatch = title.match(ANYWHERE_NUMBER_REGEX);
  if (anywhereMatch) {
    const matchIndex = anywhereMatch.index ?? 0;
    const before = title.slice(0, matchIndex);
    const after = title.slice(matchIndex + anywhereMatch[0].length);

    return {
      chapterNumber: Number.parseInt(anywhereMatch[1], 10),
      subtopicNumber: Number.parseInt(anywhereMatch[2], 10),
      subtopicRaw: `${anywhereMatch[1]}.${anywhereMatch[2]}`,
      cleanTitle: cleanMatchedSegment(before, after, title),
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

export function validateYouTubePlaylistUrl(url) {
  if (!url || typeof url !== 'string' || !url.trim()) {
    return { valid: false, message: 'Please paste a YouTube playlist URL.' };
  }

  const trimmed = url.trim();
  if (/^(PL|UU|LL|FL|RD|OLAK5uy_)[A-Za-z0-9_-]{8,}$/.test(trimmed)) {
    return { valid: true, playlistId: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'].includes(host)) {
      return {
        valid: false,
        message: 'URL must be a YouTube link (youtube.com or youtu.be).',
      };
    }

    const listId = parsed.searchParams.get('list');
    if (!listId || !/^[A-Za-z0-9_-]{10,}$/.test(listId)) {
      return {
        valid: false,
        message: 'This YouTube link does not contain a valid playlist ID (?list=...).',
      };
    }

    return { valid: true, playlistId: listId };
  } catch {
    return {
      valid: false,
      message: 'Please enter a valid URL starting with https://',
    };
  }
}

export function formatChapterHeading(chapterNumber, chapterTitle) {
  if (chapterNumber === -1) {
    return 'Miscellaneous';
  }
  const padded = String(chapterNumber).padStart(2, '0');
  if (
    chapterTitle &&
    chapterTitle.toLowerCase() !== `chapter ${chapterNumber}`
  ) {
    return `CHAPTER ${padded} — ${chapterTitle}`;
  }
  return `CHAPTER ${padded}`;
}
