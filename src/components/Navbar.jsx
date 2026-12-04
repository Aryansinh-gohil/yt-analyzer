import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  User,
  LogOut,
  ChevronDown,
  Menu,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import SearchBar from './SearchBar';
import YLogo from './YLogo';

export default function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    showToast('Logged out successfully.', 'info');
    navigate('/login');
  };

  const isSearchFocused =
    location.pathname === '/dashboard' &&
    new URLSearchParams(location.search).get('focus') === 'search';

  const topTabs = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      active: location.pathname === '/dashboard' && !isSearchFocused,
    },
    {
      to: '/dashboard?focus=search',
      label: 'Search Playlist',
      active: isSearchFocused,
    },
    {
      to: '/history',
      label: 'History',
      active:
        location.pathname === '/history' ||
        location.pathname.startsWith('/analysis/'),
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#2F3336] bg-black/85 backdrop-blur-md">
      <div className="h-14 px-3 sm:px-5 max-w-[1360px] mx-auto flex items-center justify-between gap-3">
        {/* Left: Mobile menu + X-style Y emblem + X-style underline nav tabs */}
        <div className="flex items-center gap-2 sm:gap-3 h-full shrink-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="md:hidden p-2 rounded-full text-[#E7E9EA] hover:bg-[#181818] transition-colors"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link
            to="/dashboard"
            className="flex items-center gap-2 shrink-0 group"
            aria-label="TempoStudy Home"
          >
            <span className="w-10 h-10 rounded-full flex items-center justify-center group-hover:bg-[#181818] transition-colors text-[#E7E9EA]">
              <YLogo className="w-[24px] h-[24px]" />
            </span>
          </Link>
        </div>

        {/* Right: X-style Pill Search + Profile Menu + Logout */}
        <div className="flex items-center gap-2.5 flex-1 justify-end max-w-lg">
          <SearchBar className="hidden sm:block flex-1 max-w-xs" />
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="sm:hidden px-3 pb-2.5 pt-1 border-t border-[#2F3336]/60 bg-black">
        <SearchBar />
      </div>
    </header>
  );
}
