import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  ListVideo,
  BookOpen,
  PlayCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { searchService } from '../services/searchService';
import { useDebounce } from '../hooks/useDebounce';
import { formatDuration } from '../utils/durationCalculator';

export default function SearchBar({ className = '' }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({ playlists: [], chapters: [], videos: [] });
  const debouncedQuery = useDebounce(query, 220);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setResults({ playlists: [], chapters: [], videos: [] });
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    searchService
      .globalSearch(trimmed)
      .then((data) => {
        if (!cancelled) {
          setResults({
            playlists: data.playlists || [],
            chapters: data.chapters || [],
            videos: data.videos || [],
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResults({ playlists: [], chapters: [], videos: [] });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const hasResults =
    results.playlists.length > 0 ||
    results.chapters.length > 0 ||
    results.videos.length > 0;

  const handleOpenAnalysis = (historyId, extra = '') => {
    setOpen(false);
    navigate(`/analysis/${historyId}${extra}`);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-[#71767B] absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search playlists, chapters, videos..."
          className="w-full rounded-full border border-[#2F3336] bg-[#16181C] pl-10 pr-9 py-2 text-[14px] text-[#E7E9EA] placeholder:text-[#71767B] focus:outline-none focus:bg-black focus:border-[#1D9BF0] focus:ring-1 focus:ring-[#1D9BF0] transition-colors"
          aria-label="Global search"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults({ playlists: [], chapters: [], videos: [] });
            }}
            className="absolute right-2.5 p-1 rounded-full bg-[#1D9BF0] text-white hover:bg-[#1A8CD8] transition-colors"
            aria-label="Clear search"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 mt-2 rounded-xl border border-[#2F3336] bg-black z-50 max-h-[70vh] overflow-y-auto shadow-[0_0_15px_rgba(255,255,255,0.08)]">
          {loading ? (
            <div className="flex items-center gap-2.5 px-4 py-5 text-[13px] text-[#71767B]">
              <Loader2 className="w-4 h-4 animate-spin text-[#1D9BF0]" />
              <span>Searching your saved library...</span>
            </div>
          ) : !hasResults ? (
            <div className="px-4 py-6 text-center">
              <p className="text-[15px] font-semibold text-[#E7E9EA]">No matches found</p>
              <p className="text-[13px] text-[#71767B] mt-1">
                Try another keyword for a saved playlist, chapter, or video title.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#2F3336]">
              {results.playlists.length > 0 && (
                <div className="py-2">
                  <p className="px-4 py-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#71767B]">
                    Playlists
                  </p>
                  {results.playlists.map((pl) => (
                    <button
                      key={pl.historyId}
                      type="button"
                      onClick={() => handleOpenAnalysis(pl.historyId)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#181818] text-left transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ListVideo className="w-4 h-4 text-[#1D9BF0] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[14px] text-[#E7E9EA] truncate font-semibold">
                            {pl.playlistTitle}
                          </p>
                          <p className="text-[12px] text-[#71767B]">
                            {pl.totalChapters} chapters · {pl.totalVideos} videos
                          </p>
                        </div>
                      </div>
                      <span className="text-[12px] font-mono text-[#71767B] shrink-0 tabular-nums">
                        {formatDuration(pl.totalDuration)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.chapters.length > 0 && (
                <div className="py-2">
                  <p className="px-4 py-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#71767B]">
                    Chapters
                  </p>
                  {results.chapters.map((ch, idx) => (
                    <button
                      key={`${ch.historyId}-${ch.chapterNumber}-${idx}`}
                      type="button"
                      onClick={() =>
                        handleOpenAnalysis(ch.historyId, `?chapter=${ch.chapterNumber}`)
                      }
                      className="w-full flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#181818] text-left transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <BookOpen className="w-4 h-4 text-[#00BA7C] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[14px] text-[#E7E9EA] truncate font-medium">
                            {ch.chapterNumber === -1
                              ? ch.chapterTitle
                              : `Ch ${ch.chapterNumber}: ${ch.chapterTitle}`}
                          </p>
                          <p className="text-[12px] text-[#71767B] truncate">
                            {ch.playlistTitle} · {ch.videoCount} videos
                          </p>
                        </div>
                      </div>
                      <span className="text-[12px] font-mono text-[#71767B] shrink-0 tabular-nums">
                        {formatDuration(ch.totalDuration)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.videos.length > 0 && (
                <div className="py-2">
                  <p className="px-4 py-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#71767B]">
                    Videos
                  </p>
                  {results.videos.map((vid, idx) => (
                    <div
                      key={`${vid.historyId}-${vid.videoId}-${idx}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-[#181818] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenAnalysis(
                            vid.historyId,
                            `?chapter=${vid.chapterNumber}&video=${encodeURIComponent(
                              vid.videoId
                            )}`
                          )
                        }
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        <PlayCircle className="w-4 h-4 text-[#71767B] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[14px] text-[#E7E9EA] truncate">{vid.title}</p>
                          <p className="text-[12px] text-[#71767B] truncate">
                            {vid.playlistTitle}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-[12px] font-mono text-[#71767B] tabular-nums">
                          {formatDuration(vid.duration, { compact: true })}
                        </span>
                        <a
                          href={vid.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 rounded-full text-[#71767B] hover:text-[#1D9BF0]"
                          title="Open on YouTube"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
