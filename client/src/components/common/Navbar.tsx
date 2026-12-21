import type { FC } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sun, Moon, LogOut, User as UserIcon, Menu } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

export const Navbar: FC<{ onToggleSidebar?: () => void }> = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button onClick={onToggleSidebar} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800 md:hidden">
            <Menu className="h-5 w-5 dark:text-white" />
          </button>
        )}
        <Link to="/" className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
          ExamOnline
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={toggleTheme}
          aria-label="Đổi giao diện Sáng/Tối"
          className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
        </button>

        {user && (
          <>
            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              <UserIcon className="h-4 w-4" />
              <span className="hidden sm:inline">{user.fullName}</span>
              <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs uppercase text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                {user.role}
              </span>
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
};
