import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { playlistService } from '../services/playlistService';
import PlaylistResultsView from '../components/PlaylistResultsView';

export default function PlaylistAnalysis() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const chapterParam = searchParams.get('chapter') ?? undefined;
  const videoParam = searchParams.get('video') ?? undefined;

  const [analysis, setAnalysis] = useState(null);
  const [completedIds, setCompletedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    playlistService
      .getHistoryById(id)
      .then((data) => {
        if (!cancelled) {
          setAnalysis(data.analysis);
          setCompletedIds(data.completedVideoIds || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Could not load playlist analysis.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div className="max-w-[820px] mx-auto border border-[#2F3336] rounded-xl bg-black overflow-x-clip">
      {/* X-style Sticky Post Header */}
      <div className="md:sticky md:top-14 z-20 flex items-center justify-between gap-3 px-4 py-2.5 bg-black/85 backdrop-blur-md border-b border-[#2F3336] rounded-t-xl">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/history')}
            className="p-2 -ml-1.5 rounded-full text-[#E7E9EA] hover:bg-[#181818] transition-colors shrink-0"
            aria-label="Back to history"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[19px] leading-tight font-bold text-[#E7E9EA] truncate">
              Playlist Post
            </h1>
            {analysis && (
              <p className="text-[12px] text-[#71767B] truncate tabular-nums">
                {analysis.totalChapters} Chapters · {analysis.totalVideos} Videos
              </p>
            )}
          </div>
        </div>

        <Link
          to="/history"
          className="text-[13px] font-semibold text-[#1D9BF0] hover:underline shrink-0"
        >
          All History
        </Link>
      </div>

      {loading ? (
        <div className="divide-y divide-[#2F3336] animate-pulse">
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#16181C]" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-44 rounded bg-[#16181C]" />
                <div className="h-3 w-28 rounded bg-[#16181C]" />
              </div>
            </div>
            <div className="h-6 w-3/4 rounded bg-[#16181C]" />
            <div className="h-48 rounded-xl bg-[#16181C]" />
          </div>
          <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl bg-[#16181C]" />
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="p-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#F4212E] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-[15px] font-semibold text-[#E7E9EA]">
              Unable to load analysis
            </h2>
            <p className="text-[13px] text-[#71767B] mt-1">{error}</p>
            <Link
              to="/dashboard"
              className="inline-block mt-3 text-[13px] font-semibold text-[#1D9BF0] hover:underline"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      ) : (
        <PlaylistResultsView
          analysis={analysis}
          initialCompletedIds={completedIds}
          initialChapterFilter={chapterParam}
          highlightedVideoId={videoParam}
          embeddedInPostFrame
          onAnalysisReplaced={(nextAnalysis, nextIds) => {
            setAnalysis(nextAnalysis);
            setCompletedIds(nextIds);
          }}
        />
      )}
    </div>
  );
}
