import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Film,
  Layers,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { playlistService } from '../services/playlistService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { formatDuration } from '../utils/durationCalculator';
import ConfirmModal from '../components/ConfirmModal';
import VerifiedBadge from '../components/VerifiedBadge';

export default function History() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  const fetchHistory = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const data = await playlistService.getHistory({
          page,
          limit: 8,
          q: debouncedSearch,
          sort,
        });
        setItems(data.items || []);
        setPagination(
          data.pagination || { page: 1, limit: 8, total: 0, totalPages: 1 }
        );
      } catch (err) {
        showToast(err.message || 'Failed to load history.', 'error');
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, sort, showToast]
  );

  useEffect(() => {
    fetchHistory(1);
  }, [fetchHistory]);

  const handleCopyUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Playlist URL copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy URL.', 'error');
    }
  };

  const handleDeleteOne = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await playlistService.deleteHistoryById(deleteTarget._id);
      showToast('Playlist analysis deleted.', 'success');
      setDeleteTarget(null);
      refreshUser();
      const nextPage =
        items.length === 1 && pagination.page > 1
          ? pagination.page - 1
          : pagination.page;
      fetchHistory(nextPage);
    } catch (err) {
      showToast(err.message || 'Could not delete record.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleClearAll = async () => {
    setDeleting(true);
    try {
      const data = await playlistService.clearHistory();
      showToast(data.message || 'History cleared.', 'success');
      setClearModalOpen(false);
      refreshUser();
      fetchHistory(1);
    } catch (err) {
      showToast(err.message || 'Could not clear history.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-[780px] mx-auto border border-[#2F3336] rounded-xl bg-black overflow-x-clip divide-y divide-[#2F3336]">
      {/* X-Style Sticky Header */}
      <div className="md:sticky md:top-14 z-20 bg-black/85 backdrop-blur-md px-4 py-2.5 flex items-center justify-between gap-3 rounded-t-xl">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="p-2 -ml-1.5 rounded-full text-[#E7E9EA] hover:bg-[#181818] transition-colors shrink-0"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[19px] leading-tight font-bold text-[#E7E9EA] truncate">
              Search History
            </h1>
            <p className="text-[12px] text-[#71767B] tabular-nums">
              {pagination.total}{' '}
              {pagination.total === 1 ? 'saved playlist' : 'saved playlists'}
            </p>
          </div>
        </div>

        {pagination.total > 0 && (
          <button
            type="button"
            onClick={() => setClearModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F4212E]/40 bg-[#F4212E]/10 hover:bg-[#F4212E]/20 px-3.5 py-1.5 text-[13px] font-semibold text-[#F4212E] transition-colors shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear all
          </button>
        )}
      </div>

      {/* X-Style Search Bar & Sort Tabs */}
      <div className="bg-black">
        <div className="px-4 py-3">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#71767B] absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search saved playlists, chapters, or videos..."
              className="w-full rounded-full border border-[#2F3336] bg-[#16181C] pl-10 pr-9 py-2.5 text-[14px] text-[#E7E9EA] placeholder:text-[#71767B] focus:outline-none focus:bg-black focus:border-[#1D9BF0] focus:ring-1 focus:ring-[#1D9BF0] transition-colors"
              aria-label="Search history"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 p-1 rounded-full bg-[#1D9BF0] text-white hover:bg-[#1A8CD8] transition-colors"
                aria-label="Clear search filter"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Sort search history"
          className="grid grid-cols-2 border-t border-[#2F3336]"
        >
          {[
            { id: 'newest', label: 'Newest' },
            { id: 'oldest', label: 'Oldest' },
          ].map((tab) => {
            const active = sort === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSort(tab.id)}
                className="relative flex items-center justify-center py-3 text-[14px] font-semibold hover:bg-[#181818] transition-colors"
              >
                <span className={active ? 'text-[#E7E9EA]' : 'text-[#71767B]'}>
                  {tab.label}
                </span>
                {active && (
                  <span className="absolute bottom-0 h-[3px] w-14 rounded-full bg-[#1D9BF0]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* X Timeline Feed */}
      {loading ? (
        <div className="divide-y divide-[#2F3336] animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 flex gap-3">
              <div className="w-10 h-10 rounded-full bg-[#16181C] shrink-0" />
              <div className="flex-1 space-y-2.5">
                <div className="h-4 w-48 rounded bg-[#16181C]" />
                <div className="h-5 w-3/4 rounded bg-[#16181C]" />
                <div className="h-20 rounded-xl bg-[#16181C]" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-[19px] font-bold text-[#E7E9EA]">
            {search ? `No results for "${search}"` : 'No saved playlists yet'}
          </p>
          <p className="text-[14px] text-[#71767B] mt-1 max-w-sm mx-auto">
            {search
              ? 'Try searching for another playlist title, chapter name, or video topic.'
              : 'Analyze a YouTube playlist on the Dashboard and it will appear in your history timeline.'}
          </p>
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="x-btn-secondary mt-4"
            >
              Clear search
            </button>
          ) : (
            <Link to="/dashboard" className="x-btn-primary mt-4 text-[14px]">
              Analyze a Playlist
            </Link>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#2F3336]">
          {items.map((item) => {
            const pct =
              item.totalVideos > 0
                ? Math.round((item.completedVideos / item.totalVideos) * 100)
                : 0;
            const analyzedDate = new Date(item.analyzedAt);
            const shortDate = analyzedDate.toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <article
                key={item._id}
                className="px-4 py-3.5 hover:bg-[#181818]/60 transition-colors"
              >
                <div className="flex items-start gap-3">
                  {/* Left Avatar Badge */}
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 border ${
                      pct === 100
                        ? 'bg-[#00BA7C]/15 border-[#00BA7C]/40 text-[#00BA7C]'
                        : 'bg-[#1D9BF0]/15 border-[#1D9BF0]/30 text-[#1D9BF0]'
                    }`}
                  >
                    {pct === 100 ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Layers className="w-4 h-4" />
                    )}
                  </div>

                  {/* Right Post Content */}
                  <div className="min-w-0 flex-1">
                    {/* Meta Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 text-[13px] text-[#71767B]">
                        <span className="font-bold text-[#E7E9EA] truncate">
                          {user?.name || 'Saved Playlist'}
                        </span>
                        {user?.isEmailVerified && (
                          <VerifiedBadge className="w-3.5 h-3.5" />
                        )}
                        <span>·</span>
                        <span className="shrink-0">{shortDate}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[12px] font-mono font-semibold tabular-nums ${
                            pct === 100 ? 'text-[#00BA7C]' : 'text-[#1D9BF0]'
                          }`}
                        >
                          {pct}%
                        </span>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="p-1.5 rounded-full text-[#71767B] hover:text-[#F4212E] hover:bg-[#F4212E]/10 transition-colors"
                          aria-label={`Delete ${item.playlistTitle}`}
                          title="Delete from history"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Playlist Title */}
                    <Link
                      to={`/analysis/${item._id}`}
                      className="block mt-0.5 text-[16px] leading-snug font-bold text-[#E7E9EA] hover:text-[#1D9BF0] transition-colors break-words"
                    >
                      {item.playlistTitle}
                    </Link>

                    {/* X-Style Embedded Playlist Card */}
                    <Link
                      to={`/analysis/${item._id}`}
                      className="mt-2.5 flex flex-col sm:flex-row rounded-xl border border-[#2F3336] bg-[#16181C] hover:border-[#536471] overflow-hidden transition-colors"
                    >
                      {item.playlistThumbnail ? (
                        <img
                          src={item.playlistThumbnail}
                          alt={item.playlistTitle}
                          loading="lazy"
                          className="w-full sm:w-44 h-36 sm:h-[104px] object-cover shrink-0 border-b sm:border-b-0 sm:border-r border-[#2F3336]"
                        />
                      ) : (
                        <div className="w-full sm:w-44 h-28 sm:h-[104px] bg-black shrink-0 flex items-center justify-center border-b sm:border-b-0 sm:border-r border-[#2F3336]">
                          <Film className="w-6 h-6 text-[#536471]" />
                        </div>
                      )}

                      <div className="p-3 min-w-0 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <p className="text-[12px] text-[#71767B] truncate">
                            {item.channelTitle || 'youtube.com'} ·{' '}
                            {analyzedDate.toLocaleTimeString([], {
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-[#E7E9EA] tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Layers className="w-3.5 h-3.5 text-[#71767B]" />
                              {item.totalChapters} Chapters
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Film className="w-3.5 h-3.5 text-[#71767B]" />
                              {item.totalVideos} Videos
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-[#71767B]" />
                              {formatDuration(item.totalDuration)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-1.5 rounded-full bg-black border border-[#2F3336] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pct === 100 ? 'bg-[#00BA7C]' : 'bg-[#1D9BF0]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[12px] font-mono text-[#71767B] tabular-nums shrink-0">
                            {item.completedVideos}/{item.totalVideos}
                          </span>
                        </div>
                      </div>
                    </Link>

                    {/* X-Style Bottom Action Bar */}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#71767B]">
                      <div className="flex items-center gap-1">
                        <Link
                          to={`/analysis/${item._id}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:text-[#1D9BF0] hover:bg-[#1D9BF0]/10 font-medium transition-colors"
                        >
                          Open Analysis
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleCopyUrl(item.playlistUrl)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:text-[#00BA7C] hover:bg-[#00BA7C]/10 transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy URL
                        </button>
                        <a
                          href={item.playlistUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:text-[#E7E9EA] hover:bg-[#181818] transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          YouTube
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Footer */}
      {pagination.totalPages > 1 && (
        <div className="px-4 py-3 flex items-center justify-between gap-3 bg-black rounded-b-xl">
          <p className="text-[13px] text-[#71767B] tabular-nums">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
            total)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => fetchHistory(pagination.page - 1)}
              className="x-btn-secondary py-1.5 px-3.5"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchHistory(pagination.page + 1)}
              className="x-btn-secondary py-1.5 px-3.5"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete playlist analysis?"
        description={`This will remove "${deleteTarget?.playlistTitle}" from your search history. Your per-video watch progress will remain safely stored if you re-analyze it later.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDeleteOne}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        open={clearModalOpen}
        title="Clear all search history?"
        description="This will permanently delete all saved playlist analyses from your history. This action cannot be undone."
        confirmLabel="Clear All"
        loading={deleting}
        onConfirm={handleClearAll}
        onCancel={() => setClearModalOpen(false)}
      />
    </div>
  );
}
