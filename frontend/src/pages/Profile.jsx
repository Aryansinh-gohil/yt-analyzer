import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Cake,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  Github,
  Instagram,
  Layers,
  Linkedin,
  Loader2,
  Mail,
  Phone,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { playlistService } from '../services/playlistService';
import { formatDuration } from '../utils/durationCalculator';
import UserAvatar from '../components/UserAvatar';
import VerifiedBadge from '../components/VerifiedBadge';

const GENDER_OPTIONS = [
  { value: '', label: 'Select gender' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
];

function XBrandIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const SOCIAL_PLATFORMS = [
  {
    key: 'github',
    label: 'GitHub',
    placeholder: 'https://github.com/username or @username',
    Icon: Github,
  },
  {
    key: 'instagram',
    label: 'Instagram',
    placeholder: 'https://instagram.com/username or @username',
    Icon: Instagram,
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    placeholder: 'https://linkedin.com/in/username or username',
    Icon: Linkedin,
  },
  {
    key: 'x',
    label: 'X',
    placeholder: 'https://x.com/username or @username',
    Icon: XBrandIcon,
  },
];

function getSocialDisplayHandle(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    const cleaned = parsed.pathname.replace(/^\/+|\/+$/g, '');
    return cleaned ? `@${cleaned.replace(/^in\//, '')}` : parsed.hostname;
  } catch {
    return url;
  }
}

function buildFormState(user) {
  return {
    name: user?.name || '',
    phone: user?.phone || '',
    imageUrl: user?.imageUrl || '',
    coverImageUrl: user?.coverImageUrl || '',
    gender: user?.gender || '',
    birthDate: user?.birthDate || '',
    socialLinks: {
      github: user?.socialLinks?.github || '',
      instagram: user?.socialLinks?.instagram || '',
      linkedin: user?.socialLinks?.linkedin || '',
      x: user?.socialLinks?.x || '',
    },
  };
}

function SocialLinksInputs({ socialLinks, onChange, idPrefix }) {
  return (
    <div className="pt-2 border-t border-[#2F3336] space-y-3">
      <p className="text-[13px] font-semibold text-[#E7E9EA]">Social Links</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {SOCIAL_PLATFORMS.map(({ key, label, placeholder, Icon }) => (
          <div key={key}>
            <label
              htmlFor={`${idPrefix}-social-${key}`}
              className="flex items-center gap-1.5 text-[13px] font-medium text-[#71767B] mb-1.5"
            >
              <Icon className="w-3.5 h-3.5 text-[#E7E9EA]" />
              {label}
            </label>
            <input
              id={`${idPrefix}-social-${key}`}
              type="text"
              value={socialLinks[key]}
              onChange={(e) => onChange(key, e.target.value)}
              placeholder={placeholder}
              className="x-input text-[14px]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, stats, updateUserLocal } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('playlists');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [form, setForm] = useState(() => buildFormState(user));
  const [saving, setSaving] = useState(false);
  const [uploadingType, setUploadingType] = useState('');

  const [playlists, setPlaylists] = useState([]);
  const [loadingPlaylists, setLoadingPlaylists] = useState(true);

  useEffect(() => {
    setForm(buildFormState(user));
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    setLoadingPlaylists(true);

    playlistService
      .getHistory({ page: 1, limit: 20, sort: 'newest' })
      .then((data) => {
        if (!cancelled) {
          setPlaylists(data.items || []);
        }
      })
      .catch(() => {
        if (!cancelled) setPlaylists([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingPlaylists(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const totalStudySeconds = useMemo(
    () =>
      playlists.reduce(
        (sum, item) => sum + (Number(item.totalDuration) || 0),
        0
      ),
    [playlists]
  );

  const inProgressPlaylists = useMemo(
    () =>
      playlists.filter(
        (item) =>
          item.totalVideos > 0 &&
          item.completedVideos > 0 &&
          item.completedVideos < item.totalVideos
      ),
    [playlists]
  );

  const completedPlaylists = useMemo(
    () =>
      playlists.filter(
        (item) =>
          item.totalVideos > 0 && item.completedVideos === item.totalVideos
      ),
    [playlists]
  );

  const joinedLabel = useMemo(() => {
    if (!user?.createdAt) return 'Joined recently';
    const d = new Date(user.createdAt);
    return `Joined ${d.toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    })}`;
  }, [user?.createdAt]);

  const birthDateLabel = useMemo(() => {
    if (!user?.birthDate) return '';
    const d = new Date(`${user.birthDate}T00:00:00`);
    if (Number.isNaN(d.getTime())) return '';
    return `Born ${d.toLocaleDateString(undefined, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })}`;
  }, [user?.birthDate]);

  const genderLabel = useMemo(() => {
    const found = GENDER_OPTIONS.find((opt) => opt.value === user?.gender);
    return found && found.value ? found.label : '';
  }, [user?.gender]);

  const handleImageFileSelect = async (e, type) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingType(type);
    try {
      const data = await authService.uploadImage(file, type);
      updateUserLocal(data.user);
      setForm((prev) => ({
        ...prev,
        imageUrl: data.user.imageUrl || '',
        coverImageUrl: data.user.coverImageUrl || '',
      }));
      showToast(
        type === 'cover'
          ? 'Cover photo uploaded to Cloudinary.'
          : 'Profile picture uploaded to Cloudinary.',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Image upload failed.', 'error');
    } finally {
      setUploadingType('');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      showToast('Full name must be at least 2 characters.', 'error');
      return;
    }
    if (
      form.phone.trim() &&
      !/^[+]?[\d\s\-()]{7,20}$/.test(form.phone.trim())
    ) {
      showToast('Please enter a valid phone number (7–20 digits).', 'error');
      return;
    }

    setSaving(true);
    try {
      const data = await authService.updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        imageUrl: form.imageUrl.trim(),
        coverImageUrl: form.coverImageUrl.trim(),
        gender: form.gender,
        birthDate: form.birthDate,
        socialLinks: {
          github: form.socialLinks.github.trim(),
          instagram: form.socialLinks.instagram.trim(),
          linkedin: form.socialLinks.linkedin.trim(),
          x: form.socialLinks.x.trim(),
        },
      });
      updateUserLocal(data.user);
      showToast('Profile updated successfully.', 'success');
      setEditModalOpen(false);
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const renderPlaylistFeed = (items, emptyTitle, emptySubtitle) => {
    if (loadingPlaylists) {
      return (
        <div className="divide-y divide-[#2F3336] animate-pulse">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-24 px-4 py-3.5" />
          ))}
        </div>
      );
    }

    if (items.length === 0) {
      return (
        <div className="px-6 py-12 text-center">
          <p className="text-[17px] font-bold text-[#E7E9EA]">{emptyTitle}</p>
          <p className="text-[13px] text-[#71767B] mt-1 max-w-sm mx-auto">
            {emptySubtitle}
          </p>
          <Link to="/dashboard" className="x-btn-primary mt-4 text-[14px]">
            Analyze a Playlist
          </Link>
        </div>
      );
    }

    return (
      <div className="divide-y divide-[#2F3336]">
        {items.map((item) => {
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
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 text-[13px] text-[#71767B]">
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

                <p className="text-[15px] font-semibold text-[#E7E9EA] group-hover:text-[#1D9BF0] transition-colors mt-0.5 break-words">
                  {item.playlistTitle}
                </p>

                {item.playlistThumbnail && (
                  <div className="mt-2.5 rounded-xl overflow-hidden border border-[#2F3336] bg-[#16181C] max-w-md">
                    <img
                      src={item.playlistThumbnail}
                      alt={item.playlistTitle}
                      loading="lazy"
                      className="w-full h-36 sm:h-40 object-cover"
                    />
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#71767B] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5" />
                    {item.totalChapters} chapters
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

                <div className="mt-2 h-1.5 w-full max-w-md rounded-full bg-[#16181C] border border-[#2F3336] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pct === 100 ? 'bg-[#00BA7C]' : 'bg-[#1D9BF0]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    );
  };

  return (
    <div className="max-w-[680px] mx-auto border-x border-[#2F3336] bg-black min-h-[calc(100vh-5rem)] rounded-xl overflow-x-clip border-y">
      {/* Hidden file inputs for Cloudinary uploads */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={(e) => handleImageFileSelect(e, 'avatar')}
        className="hidden"
      />
      <input
        ref={coverInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={(e) => handleImageFileSelect(e, 'cover')}
        className="hidden"
      />

      {/* X-style Sticky Header */}
      <div className="md:sticky md:top-14 z-20 flex items-center gap-5 px-4 py-2 bg-black/85 backdrop-blur-md border-b border-[#2F3336] rounded-t-xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 -ml-1.5 rounded-full text-[#E7E9EA] hover:bg-[#181818] transition-colors"
          aria-label="Go back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h1 className="text-[19px] leading-tight font-bold text-[#E7E9EA] flex items-center gap-1.5 min-w-0">
            <span className="truncate">{user?.name || 'Profile'}</span>
            {user?.isEmailVerified && (
              <VerifiedBadge className="w-[18px] h-[18px]" />
            )}
          </h1>
          <p className="text-[13px] text-[#71767B] tabular-nums">
            {stats?.totalAnalyses ?? 0}{' '}
            {stats?.totalAnalyses === 1 ? 'Playlist' : 'Playlists'} ·{' '}
            {stats?.completedVideosCount ?? 0} Watched
          </p>
        </div>
      </div>

      {/* Cover Banner */}
      <div
        className="h-36 sm:h-48 bg-[#16181C] border-b border-[#2F3336] relative overflow-hidden"
        style={
          user?.coverImageUrl
            ? undefined
            : {
                backgroundImage:
                  'radial-gradient(#2F3336 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }
        }
      >
        {user?.coverImageUrl && (
          <img
            src={user.coverImageUrl}
            alt="Profile cover"
            className="w-full h-full object-cover"
          />
        )}
      </div>

      {/* Overlapping Avatar & Edit Profile Button */}
      <div className="px-4 pb-4">
        <div className="flex items-end justify-between gap-3">
          <div className="-mt-12 sm:-mt-16 relative z-10 rounded-full border-4 border-black bg-black">
            <UserAvatar
              name={user?.name}
              imageUrl={user?.imageUrl}
              className="w-24 h-24 sm:w-28 sm:h-28 text-[36px] sm:text-[42px]"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setForm(buildFormState(user));
              setEditModalOpen(true);
            }}
            className="mt-3 rounded-full border border-[#536471] bg-transparent hover:bg-[#181818] px-4 py-1.5 text-[14px] font-bold text-[#E7E9EA] transition-colors"
          >
            Edit profile
          </button>
        </div>

        {/* Name, Email, Phone, Bio & Joined Metadata */}
        <div className="mt-3">
          <h2 className="text-[20px] leading-tight font-bold text-[#E7E9EA] flex items-center gap-1.5">
            <span>{user?.name}</span>
            {user?.isEmailVerified && (
              <VerifiedBadge className="w-[19px] h-[19px]" />
            )}
          </h2>
          <p className="text-[14px] text-[#71767B] mt-0.5">{user?.email}</p>

          <p className="mt-3 text-[15px] text-[#E7E9EA] leading-snug">
            Organizing educational YouTube playlists into structured chapters,
            playback-speed timelines, and tracked study sessions.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[14px] text-[#71767B]">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-[#71767B]" />
              {user?.email}
            </span>
            {user?.phone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-[#71767B]" />
                {user.phone}
              </span>
            )}
            {genderLabel && (
              <span className="inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-[#71767B]" />
                {genderLabel}
              </span>
            )}
            {birthDateLabel && (
              <span className="inline-flex items-center gap-1.5">
                <Cake className="w-4 h-4 text-[#71767B]" />
                {birthDateLabel}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#71767B]" />
              {joinedLabel}
            </span>
          </div>

          {/* X-style Social Links Row */}
          {SOCIAL_PLATFORMS.some(({ key }) => Boolean(user?.socialLinks?.[key])) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {SOCIAL_PLATFORMS.map(({ key, label, Icon }) => {
                const url = user?.socialLinks?.[key];
                if (!url) return null;
                return (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${label}: ${url}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#2F3336] bg-[#16181C] hover:bg-[#181818] hover:border-[#1D9BF0]/60 px-3 py-1 text-[13px] font-medium text-[#E7E9EA] transition-colors"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#1D9BF0]" />
                    <span>{label}</span>
                    <span className="text-[#71767B] text-[12px] truncate max-w-[120px]">
                      {getSocialDisplayHandle(url)}
                    </span>
                    <ExternalLink className="w-3 h-3 text-[#71767B]" />
                  </a>
                );
              })}
            </div>
          )}

          {/* X-style Inline Metrics Row */}
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[14px]">
            <button
              type="button"
              onClick={() => setActiveTab('playlists')}
              className="hover:underline text-left"
            >
              <strong className="font-bold text-[#E7E9EA] tabular-nums">
                {stats?.totalAnalyses ?? 0}
              </strong>{' '}
              <span className="text-[#71767B]">Playlists Analyzed</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('in_progress')}
              className="hover:underline text-left"
            >
              <strong className="font-bold text-[#00BA7C] tabular-nums">
                {stats?.completedVideosCount ?? 0}
              </strong>{' '}
              <span className="text-[#71767B]">Videos Completed</span>
            </button>

            {totalStudySeconds > 0 && (
              <span>
                <strong className="font-bold text-[#E7E9EA] tabular-nums">
                  {formatDuration(totalStudySeconds)}
                </strong>{' '}
                <span className="text-[#71767B]">Total Catalog</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* X-style Profile Tab Bar */}
      <div
        role="tablist"
        aria-label="Profile sections"
        className="grid grid-cols-3 border-b border-[#2F3336]"
      >
        {[
          { id: 'playlists', label: `Playlists (${playlists.length})` },
          {
            id: 'in_progress',
            label: `Active (${inProgressPlaylists.length})`,
          },
          { id: 'account', label: 'Account' },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className="relative flex items-center justify-center py-3.5 text-[14px] font-semibold hover:bg-[#181818] transition-colors"
            >
              <span className={active ? 'text-[#E7E9EA]' : 'text-[#71767B]'}>
                {tab.label}
              </span>
              {active && (
                <span className="absolute bottom-0 h-[4px] w-16 rounded-full bg-[#1D9BF0]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {activeTab === 'playlists' &&
        renderPlaylistFeed(
          playlists,
          'No analyzed playlists yet',
          'Analyze a YouTube playlist from the Dashboard to see your study timeline here.'
        )}

      {activeTab === 'in_progress' &&
        renderPlaylistFeed(
          inProgressPlaylists.length > 0
            ? inProgressPlaylists
            : completedPlaylists,
          'No playlists in progress',
          'Open any saved playlist and check off videos to track active study progress here.'
        )}

      {activeTab === 'account' && (
        <div className="p-4 sm:p-5 space-y-5">
          <div>
            <h3 className="text-[17px] font-semibold text-[#E7E9EA]">
              Account Settings
            </h3>
            <p className="text-[13px] text-[#71767B] mt-0.5">
              Update your name, phone number, profile picture, and cover photo.
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label
                htmlFor="profile-name"
                className="flex items-center gap-1.5 text-[13px] font-medium text-[#E7E9EA] mb-1.5"
              >
                <User className="w-3.5 h-3.5 text-[#71767B]" />
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="x-input"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="flex items-center gap-1.5 text-[13px] font-medium text-[#E7E9EA] mb-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-[#71767B]" />
                Phone number
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+91 98765 43210"
                className="x-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-gender"
                  className="flex items-center gap-1.5 text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                >
                  <User className="w-3.5 h-3.5 text-[#71767B]" />
                  Gender
                </label>
                <select
                  id="profile-gender"
                  value={form.gender}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, gender: e.target.value }))
                  }
                  className="x-input"
                >
                  {GENDER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-black">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-birthdate"
                  className="flex items-center gap-1.5 text-[13px] font-medium text-[#E7E9EA] mb-1.5"
                >
                  <Cake className="w-3.5 h-3.5 text-[#71767B]" />
                  Birth date
                </label>
                <input
                  id="profile-birthdate"
                  type="date"
                  max={new Date().toISOString().split('T')[0]}
                  value={form.birthDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, birthDate: e.target.value }))
                  }
                  className="x-input [color-scheme:dark]"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[13px] font-medium text-[#E7E9EA] mb-1.5">
                <Mail className="w-3.5 h-3.5 text-[#71767B]" />
                Email address
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="x-input opacity-60 cursor-not-allowed bg-[#16181C]"
              />
            </div>

            <SocialLinksInputs
              idPrefix="account"
              socialLinks={form.socialLinks}
              onChange={(key, value) =>
                setForm((f) => ({
                  ...f,
                  socialLinks: { ...f.socialLinks, [key]: value },
                }))
              }
            />

            <div className="pt-1">
              <button
                type="submit"
                disabled={saving}
                className="x-btn-primary"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* X-style Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#5B7083]/35">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit profile"
            className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-2xl border border-[#2F3336] bg-black"
          >
            <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 border-b border-[#2F3336] bg-black/90 backdrop-blur-md">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="p-1.5 rounded-full text-[#E7E9EA] hover:bg-[#181818] transition-colors"
                  aria-label="Close edit profile"
                >
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-[17px] font-bold text-[#E7E9EA]">
                  Edit profile
                </h3>
              </div>

              <button
                type="submit"
                form="edit-profile-modal-form"
                disabled={saving || Boolean(uploadingType)}
                className="rounded-full bg-[#EFF3F4] hover:bg-[#D7DBDC] px-4 py-1.5 text-[13px] font-bold text-black transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>

            {/* Cover Photo Editor */}
            <div
              className="h-32 sm:h-36 bg-[#16181C] border-b border-[#2F3336] relative overflow-hidden flex items-center justify-center"
              style={
                form.coverImageUrl
                  ? undefined
                  : {
                      backgroundImage:
                        'radial-gradient(#2F3336 1px, transparent 1px)',
                      backgroundSize: '20px 20px',
                    }
              }
            >
              {form.coverImageUrl && (
                <img
                  src={form.coverImageUrl}
                  alt="Cover preview"
                  className="w-full h-full object-cover opacity-80"
                />
              )}

              <div className="absolute inset-0 flex items-center justify-center gap-3 bg-black/30">
                <button
                  type="button"
                  disabled={uploadingType === 'cover'}
                  onClick={() => coverInputRef.current?.click()}
                  className="w-10 h-10 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center transition-colors"
                  aria-label="Upload cover photo"
                  title="Upload cover photo"
                >
                  {uploadingType === 'cover' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </button>

                {form.coverImageUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, coverImageUrl: '' }))}
                    className="w-10 h-10 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center transition-colors"
                    aria-label="Remove cover photo"
                    title="Remove cover photo"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="px-4 pb-6">
              {/* Avatar Editor */}
              <div className="-mt-11 relative z-10 inline-block">
                <div className="relative rounded-full border-4 border-black bg-black">
                  <UserAvatar
                    name={form.name || user?.name}
                    imageUrl={form.imageUrl}
                    className="w-20 h-20 text-[28px]"
                  />
                  <button
                    type="button"
                    disabled={uploadingType === 'avatar'}
                    onClick={() => avatarInputRef.current?.click()}
                    className="absolute inset-0 rounded-full bg-black/45 hover:bg-black/60 text-white flex items-center justify-center transition-colors"
                    aria-label="Upload profile picture"
                    title="Upload profile picture"
                  >
                    {uploadingType === 'avatar' ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Camera className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              <form
                id="edit-profile-modal-form"
                onSubmit={handleSave}
                className="mt-4 space-y-4"
              >
                <div>
                  <label
                    htmlFor="modal-profile-name"
                    className="block text-[13px] font-medium text-[#71767B] mb-1.5"
                  >
                    Name
                  </label>
                  <input
                    id="modal-profile-name"
                    type="text"
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Your full name"
                    className="x-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-profile-phone"
                    className="block text-[13px] font-medium text-[#71767B] mb-1.5"
                  >
                    Phone number
                  </label>
                  <input
                    id="modal-profile-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, phone: e.target.value }))
                    }
                    placeholder="+91 98765 43210"
                    className="x-input"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="modal-profile-gender"
                      className="block text-[13px] font-medium text-[#71767B] mb-1.5"
                    >
                      Gender
                    </label>
                    <select
                      id="modal-profile-gender"
                      value={form.gender}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, gender: e.target.value }))
                      }
                      className="x-input"
                    >
                      {GENDER_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value} className="bg-black">
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="modal-profile-birthdate"
                      className="block text-[13px] font-medium text-[#71767B] mb-1.5"
                    >
                      Birth date
                    </label>
                    <input
                      id="modal-profile-birthdate"
                      type="date"
                      max={new Date().toISOString().split('T')[0]}
                      value={form.birthDate}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, birthDate: e.target.value }))
                      }
                      className="x-input [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-[#71767B] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="x-input opacity-60 cursor-not-allowed bg-[#16181C]"
                  />
                </div>

                <SocialLinksInputs
                  idPrefix="modal"
                  socialLinks={form.socialLinks}
                  onChange={(key, value) =>
                    setForm((f) => ({
                      ...f,
                      socialLinks: { ...f.socialLinks, [key]: value },
                    }))
                  }
                />
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
