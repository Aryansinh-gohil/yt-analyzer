import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Search,
  History,
  User,
  X,
  Plus,
  MoreHorizontal,
  LogOut,
  CheckCircle2,
  ListVideo,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import YLogo from './YLogo';
import UserAvatar from './UserAvatar';
import VerifiedBadge from './VerifiedBadge';

function SidebarRail({
  compactTablet,
  navItems,
  user,
  stats,
  onClose,
  onLogout,
  loggingOut,
}) {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogoutClick = async () => {
    setAccountMenuOpen(false);
    await onLogout();
  };

  return (
    <div className="flex flex-col h-full justify-between py-3 px-2 lg:px-3">
      <div className="space-y-2">
        {/* Mobile Drawer Header */}
        <div className="flex items-center justify-between px-3 py-2 md:hidden border-b border-[#2F3336] mb-2">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full flex items-center justify-center text-[#E7E9EA]">
              <YLogo className="w-5 h-5" />
            </span>
            <span className="text-[17px] font-bold text-[#E7E9EA]">
              TempoStudy
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#E7E9EA] hover:bg-[#181818] transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* X-Style Icon + Label Navigation Pills */}
        <nav
          className={`flex flex-col gap-1 ${
            compactTablet ? 'md:items-center lg:items-stretch' : ''
          }`}
          aria-label="Primary sidebar"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.isActiveCheck();
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                title={item.label}
                className={`group flex items-center gap-4 px-3.5 py-2.5 rounded-full transition-colors ${
                  compactTablet ? 'w-fit lg:w-fit' : 'w-full'
                } hover:bg-[#181818]`}
              >
                <Icon
                  className={`w-[24px] h-[24px] shrink-0 transition-transform group-hover:scale-105 ${
                    active ? 'text-[#E7E9EA]' : 'text-[#E7E9EA]/90'
                  }`}
                  strokeWidth={active ? 2.5 : 1.9}
                />
                <span
                  className={`text-[19px] leading-6 tracking-[-0.01em] ${
                    active
                      ? 'font-bold text-[#E7E9EA]'
                      : 'font-normal text-[#E7E9EA]'
                  } ${compactTablet ? 'md:hidden lg:inline' : ''}`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </nav>

        {/* X-Style Prominent Blue Pill CTA ("Analyze Playlist") */}
        <div
          className={`pt-2 ${
            compactTablet ? 'flex justify-center lg:block' : ''
          }`}
        >
          <Link
            to="/dashboard?focus=search"
            onClick={onClose}
            title="Analyze Playlist"
            className={`inline-flex items-center justify-center rounded-full bg-[#1D9BF0] hover:bg-[#1A8CD8] active:bg-[#177CC0] text-white font-bold transition-colors ${
              compactTablet
                ? 'w-12 h-12 lg:w-full lg:h-12 lg:px-5'
                : 'w-full h-11 px-5'
            }`}
          >
            <Plus className="w-5 h-5 lg:hidden shrink-0" strokeWidth={2.5} />
            <span
              className={`text-[16px] ${
                compactTablet ? 'hidden lg:inline' : ''
              }`}
            >
              Analyze Playlist
            </span>
          </Link>
        </div>

        {/* Minimal Study Snapshot Strip */}
        <div
          className={`pt-3 ${compactTablet ? 'md:hidden lg:block' : ''}`}
        >
          <div className="rounded-xl border border-[#2F3336] bg-[#16181C]/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-[13px]">
            <span className="inline-flex items-center gap-1.5 text-[#71767B]">
              <ListVideo className="w-3.5 h-3.5 text-[#1D9BF0]" />
              <strong className="text-[#E7E9EA] font-bold tabular-nums">
                {stats?.totalAnalyses ?? 0}
              </strong>{' '}
              lists
            </span>
            <span className="text-[#2F3336]">|</span>
            <span className="inline-flex items-center gap-1.5 text-[#71767B]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#00BA7C]" />
              <strong className="text-[#00BA7C] font-bold tabular-nums">
                {stats?.completedVideosCount ?? 0}
              </strong>{' '}
              watched
            </span>
          </div>
        </div>
      </div>

      {/* Bottom X-Style Account Switcher Pill */}
      <div ref={accountMenuRef} className="relative pt-3">
        {accountMenuOpen && (
          <div className="absolute bottom-full left-0 mb-2 w-60 rounded-2xl border border-[#2F3336] bg-black py-2 z-50 shadow-[0_0_15px_rgba(255,255,255,0.12)]">
            <div className="px-4 py-2 border-b border-[#2F3336]">
              <p className="text-[14px] font-bold text-[#E7E9EA] flex items-center gap-1 min-w-0">
                <span className="truncate">{user?.name}</span>
                {user?.isEmailVerified && (
                  <VerifiedBadge className="w-3.5 h-3.5" />
                )}
              </p>
              <p className="text-[12px] text-[#71767B] truncate">
                {user?.email}
              </p>
            </div>

            <Link
              to="/profile"
              onClick={() => {
                setAccountMenuOpen(false);
                onClose?.();
              }}
              className="flex items-center gap-2.5 px-4 py-2.5 text-[14px] font-semibold text-[#E7E9EA] hover:bg-[#181818] transition-colors"
            >
              <User className="w-4 h-4 text-[#71767B]" />
              View Profile
            </Link>

            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogoutClick}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[14px] font-semibold text-[#F4212E] hover:bg-[#181818] transition-colors text-left disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" />
              {loggingOut ? 'Logging out...' : `Log out ${user?.name?.split(' ')[0] || ''}`}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setAccountMenuOpen((v) => !v)}
          className={`w-full flex items-center gap-3 rounded-full p-2.5 hover:bg-[#181818] transition-colors ${
            compactTablet ? 'md:justify-center lg:justify-between' : 'justify-between'
          }`}
          aria-label="Account options"
          aria-expanded={accountMenuOpen}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <UserAvatar
              name={user?.name}
              imageUrl={user?.imageUrl}
              className="w-10 h-10 text-[15px]"
            />
            <div
              className={`min-w-0 text-left leading-tight ${
                compactTablet ? 'md:hidden lg:block' : ''
              }`}
            >
              <p className="text-[14px] font-bold text-[#E7E9EA] flex items-center gap-1 min-w-0">
                <span className="truncate">{user?.name}</span>
                {user?.isEmailVerified && (
                  <VerifiedBadge className="w-3.5 h-3.5" />
                )}
              </p>
              <p className="text-[13px] text-[#71767B] truncate">
                {user?.email}
              </p>
            </div>
          </div>

          <MoreHorizontal
            className={`w-4 h-4 text-[#E7E9EA] shrink-0 ${
              compactTablet ? 'md:hidden lg:block' : ''
            }`}
          />
        </button>
      </div>
    </div>
  );
}

export default function Sidebar({ open, onClose }) {
  const { user, stats, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      onClose?.();
      showToast('Logged out successfully.', 'info');
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const isSearchFocused =
    location.pathname === '/dashboard' &&
    new URLSearchParams(location.search).get('focus') === 'search';

  const navItems = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: Home,
      isActiveCheck: () =>
        location.pathname === '/dashboard' && !isSearchFocused,
    },
    {
      to: '/dashboard?focus=search',
      label: 'Search Playlist',
      icon: Search,
      isActiveCheck: () => isSearchFocused,
    },
    {
      to: '/history',
      label: 'History',
      icon: History,
      isActiveCheck: () =>
        location.pathname === '/history' ||
        location.pathname.startsWith('/analysis/'),
    },
    {
      to: '/profile',
      label: 'Profile',
      icon: User,
      isActiveCheck: () => location.pathname === '/profile',
    },
  ];

  return (
    <>
      {/* Tablet compact rail + Desktop X-style left rail */}
      <aside className="hidden md:block md:w-[76px] lg:w-[256px] shrink-0 border-r border-[#2F3336] bg-black">
        <div className="sticky top-14 h-[calc(100vh-3.5rem)]">
          <SidebarRail
            compactTablet
            navItems={navItems}
            user={user}
            stats={stats}
            onClose={onClose}
            onLogout={handleLogout}
            loggingOut={loggingOut}
          />
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#5B7083]/35"
            onClick={onClose}
          />
          <aside className="relative w-72 max-w-[82vw] bg-black border-r border-[#2F3336] h-full z-10">
            <SidebarRail
              compactTablet={false}
              navItems={navItems}
              user={user}
              stats={stats}
              onClose={onClose}
              onLogout={handleLogout}
              loggingOut={loggingOut}
            />
          </aside>
        </div>
      )}

      {/* X-style Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#2F3336] bg-black/95 backdrop-blur-md grid grid-cols-4 h-14"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.isActiveCheck();
          return (
            <NavLink
              key={item.to}
              to={item.to}
              aria-label={item.label}
              className="flex flex-col items-center justify-center gap-0.5 text-[11px] hover:bg-[#181818] transition-colors"
            >
              <Icon
                className={`w-5 h-5 ${
                  active ? 'text-[#1D9BF0]' : 'text-[#71767B]'
                }`}
                strokeWidth={active ? 2.5 : 1.9}
              />
              <span
                className={
                  active
                    ? 'font-semibold text-[#E7E9EA]'
                    : 'text-[#71767B]'
                }
              >
                {item.label === 'Search Playlist' ? 'Analyze' : item.label}
              </span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
