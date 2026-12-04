import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import SearchBar from './SearchBar';
import YLogo from './YLogo';

export default function Navbar({ onToggleSidebar }) {
  const { logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast('Logged out successfully.', 'info');
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#2F3336] bg-black/85 backdrop-blur-md">
      <div className="h-14 px-3 sm:px-5 max-w-[1360px] mx-auto flex items-center justify-between gap-3">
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
