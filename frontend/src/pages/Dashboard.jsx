import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Loader2,
  Clock,
  Layers,
  Film,
  History,
  CheckCircle2,
  AlertCircle,
  Link2,
  X,
  Gauge,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { playlistService } from '../services/playlistService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateYouTubePlaylistUrl } from '../utils/chapterParser';
import { formatDuration } from '../utils/durationCalculator';
import PlaylistResultsView from '../components/PlaylistResultsView';
import SearchBar from '../components/SearchBar';
import UserAvatar from '../components/UserAvatar';
import VerifiedBadge from '../components/VerifiedBadge';

export default function Dashboard() {
  const { user, stats, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const inputRef = useRef(null);

  const [playlistUrl, setPlaylistUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [activeAnalysis, setActiveAnalysis] = useState(null);
  const [activeCompletedIds, setActiveCompletedIds] = useState([]);
  const [recentHistory, setRecentHistory] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  useEffect(() => {
    if (searchParams.get('focus') === 'search') {
      inputRef.current?.focus();
    }
  }, [searchParams]);

  const loadRecent = async () => {
    setLoadingRecent(true);
    try {
      const data = await playlistService.getHistory({
        page: 1,
        limit: 6,
        sort: 'newest',
      });
      setRecentHistory(data.items || []);
    } catch {
      setRecentHistory([]);
    } finally {
      setLoadingRecent(false);
    }
  };

  useEffect(() => {
    loadRecent();
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');

    const validation = validateYouTubePlaylistUrl(playlistUrl);
    if (!validation.valid) {
      setError(validation.message);
      return;
    }

    setAnalyzing(true);
    try {
      const data = await playlistService.analyzePlaylist(playlistUrl.trim());
      setActiveAnalysis(data.analysis);
      setActiveCompletedIds(data.completedVideoIds || []);
      showToast('Playlist analyzed and saved to your history.', 'success');
      refreshUser();
      loadRecent();
    } catch (err) {
      setError(
        err.message ||
          'Failed to analyze playlist. Please check the URL and try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="flex align-center lg:px-20 gap-5 items-start">
      {/* Center Twitter/X Timeline Column */}
      <div className="min-w-0 w-full border border-[#2F3336] rounded-xl bg-black overflow-x-clip divide-y divide-[#2F3336]">
        {/* Sticky X-Style Page Header */}
        <div className="md:sticky md:top-14 z-20 bg-black/85 backdrop-blur-md px-4 sm:px-5 py-3 flex items-center justify-between gap-3 rounded-t-xl">
          <div className="min-w-0">
            <h1 className="text-[19px] leading-tight font-bold text-[#E7E9EA]">
              Search Playlist
            </h1>
            <p className="text-[13px] text-[#71767B] mt-0.5 truncate">
              Analyze YouTube playlists &amp; search your saved study library
            </p>
          </div>
          <Link
            to="/history"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#2F3336] px-3.5 py-1.5 text-[13px] font-semibold text-[#E7E9EA] hover:bg-[#181818] transition-colors shrink-0"
          >
            <History className="w-3.5 h-3.5 text-[#1D9BF0]" />
            History ({stats?.totalAnalyses ?? 0})
          </Link>
        </div>

        {/* X-Style Playlist Composer Box */}
        <section className="p-4 sm:p-5 bg-[#16181C]/45">
          <div className="flex items-start gap-3.5">
            <UserAvatar
              name={user?.name}
              imageUrl={user?.imageUrl}
              className="w-10 h-10 sm:w-11 sm:h-11 text-[16px] mt-0.5"
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[17px] leading-snug font-bold text-[#E7E9EA]">
                    YouTube Playlist Study Time Planner
                  </h2>
                  <p className="text-[13px] text-[#71767B] mt-0.5">
                    Detect chapters automatically and calculate playback time across speeds.
                  </p>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#1D9BF0]/15 text-[12px] text-[#1D9BF0] font-semibold shrink-0">
                  Auto Chapter Detection
                </span>
              </div>

              <form onSubmit={handleAnalyze} className="mt-3.5" noValidate>
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-[#71767B] absolute left-3.5 pointer-events-none" />
                  <input
                    ref={inputRef}
                    type="url"
                    value={playlistUrl}
                    onChange={(e) => {
                      setPlaylistUrl(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Paste your YouTube playlist URL here..."
                    className="w-full rounded-xl border border-[#2F3336] bg-black pl-10 pr-10 py-3 text-[15px] text-[#E7E9EA] placeholder:text-[#71767B] focus:outline-none focus:border-[#1D9BF0] focus:ring-1 focus:ring-[#1D9BF0] transition-colors"
                    aria-label="YouTube playlist URL"
                  />
                  {playlistUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setPlaylistUrl('');
                        setError('');
                      }}
                      className="absolute right-2.5 p-1 rounded-full text-[#71767B] hover:text-[#E7E9EA] hover:bg-[#181818] transition-colors"
                      aria-label="Clear playlist URL"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {error && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#F4212E]/40 bg-[#F4212E]/10 px-3.5 py-2.5 text-[13px] text-[#F4212E]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {/* X-Style Composer Action Toolbar */}
                <div className="mt-3 pt-3 border-t border-[#2F3336] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-1.5 text-[12px] text-[#71767B]">
                    <Link2 className="w-3.5 h-3.5 text-[#1D9BF0] shrink-0" />
                    <span className="truncate text-[#1D9BF0]">
                      https://www.youtube.com/playlist?list=PLAYLIST_ID
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={analyzing}
                    className="x-btn-primary px-5 py-2 text-[14px] shrink-0 self-end sm:self-auto"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      'Analyze Playlist'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* Inline Saved Library Search Bar (visible on < xl where right rail hides, or always accessible) */}
        <section className="px-4 py-3 bg-[#16181C]/40 xl:hidden">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[#71767B]">
              Search Saved Library
            </span>
            <span className="text-[12px] text-[#71767B]">
              Playlists · Chapters · Videos
            </span>
          </div>
          <SearchBar />
        </section>

        {/* Loading Skeleton while Analyzing */}
        {analyzing && (
          <div className="p-4 space-y-4 animate-pulse bg-black">
            <div className="h-28 rounded-xl border border-[#2F3336] bg-[#16181C]" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 rounded-xl border border-[#2F3336] bg-[#16181C]"
                />
              ))}
            </div>
            <div className="h-44 rounded-xl border border-[#2F3336] bg-[#16181C]" />
          </div>
        )}

        {/* Active Analysis Results Thread */}
        {!analyzing && activeAnalysis && (
          <PlaylistResultsView
            analysis={activeAnalysis}
            initialCompletedIds={activeCompletedIds}
            embeddedInPostFrame
            onAnalysisReplaced={(nextAnalysis, nextIds) => {
              setActiveAnalysis(nextAnalysis);
              setActiveCompletedIds(nextIds);
              loadRecent();
            }}
          />
        )}

        {/* Recent Playlist Analyses Feed (X Timeline Posts) */}
        <section className="divide-y divide-[#2F3336]">
          <div className="px-4 py-3 flex items-center justify-between bg-[#16181C]/35">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#1D9BF0]" />
              <h2 className="text-[15px] font-bold text-[#E7E9EA]">
                Recent Playlist Analyses
              </h2>
            </div>
            <Link
              to="/history"
              className="text-[13px] font-semibold text-[#1D9BF0] hover:underline"
            >
              Show all
            </Link>
          </div>

          {loadingRecent ? (
            <div className="divide-y divide-[#2F3336] animate-pulse">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 p-4" />
              ))}
            </div>
          ) : recentHistory.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-[16px] font-bold text-[#E7E9EA]">
                No playlists analyzed yet
              </p>
              <p className="text-[13px] text-[#71767B] mt-1 max-w-sm mx-auto">
                Paste a YouTube playlist URL in the composer above to detect
                chapters and calculate your study schedule.
              </p>
            </div>
          ) : (
            recentHistory.map((item) => {
              const pct =
                item.totalVideos > 0
                  ? Math.round((item.completedVideos / item.totalVideos) * 100)
                  : 0;

              return (
                <Link
                  key={item._id}
                  to={`/analysis/${item._id}`}
                  className="group flex items-start gap-3 px-4 py-3.5 hover:bg-[#181818] transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-[#16181C] border border-[#2F3336] flex items-center justify-center shrink-0 mt-0.5">
                    {pct === 100 ? (
                      <CheckCircle2 className="w-4 h-4 text-[#00BA7C]" />
                    ) : (
                      <Layers className="w-4 h-4 text-[#1D9BF0]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[13px] text-[#71767B]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-bold text-[#E7E9EA] truncate">
                          {user?.name}
                        </span>
                        {user?.isEmailVerified && (
                          <VerifiedBadge className="w-3.5 h-3.5" />
                        )}
                        <span>·</span>
                        <span className="shrink-0">
                          {new Date(item.analyzedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span
                        className={`text-[12px] font-mono font-semibold tabular-nums shrink-0 ${
                          pct === 100 ? 'text-[#00BA7C]' : 'text-[#1D9BF0]'
                        }`}
                      >
                        {pct}%
                      </span>
                    </div>

                    <h3 className="text-[15px] font-semibold text-[#E7E9EA] group-hover:text-[#1D9BF0] transition-colors mt-0.5 break-words">
                      {item.playlistTitle}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      {item.playlistThumbnail && (
                        <img
                          src={item.playlistThumbnail}
                          alt={item.playlistTitle}
                          loading="lazy"
                          className="w-28 h-16 rounded-lg object-cover border border-[#2F3336] shrink-0"
                        />
                      )}

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-[#71767B] tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5" />
                            {item.totalChapters} ch
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Film className="w-3.5 h-3.5" />
                            {item.completedVideos}/{item.totalVideos} videos
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {formatDuration(item.totalDuration)}
                          </span>
                        </div>

                        <div className="h-1.5 w-full max-w-xs rounded-full bg-[#16181C] border border-[#2F3336] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pct === 100 ? 'bg-[#00BA7C]' : 'bg-[#1D9BF0]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <ArrowUpRight className="w-4 h-4 text-[#71767B] group-hover:text-[#1D9BF0] shrink-0 hidden sm:block" />
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
}
