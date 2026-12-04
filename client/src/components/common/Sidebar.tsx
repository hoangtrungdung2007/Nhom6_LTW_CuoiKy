import type { FC } from 'react';
import { NavLink } from 'react-router-dom';
import { Users, BookOpen, FileQuestion, ClipboardList, BarChart3, PlayCircle, History } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export const Sidebar: FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { user } = useAuth();

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-600 text-white'
        : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
    }`;

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-gray-200 bg-white pt-16 transition-transform dark:border-gray-700 dark:bg-gray-900 md:static md:translate-x-0 md:pt-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <nav className="space-y-1 p-4" onClick={onClose}>
        {user?.role === 'admin' && (
          <>
            <NavLink to="/admin/users" className={navClass}>
              <Users className="h-4 w-4" /> Quản lý Tài khoản
            </NavLink>
            <NavLink to="/admin/subjects" className={navClass}>
              <BookOpen className="h-4 w-4" /> Quản lý Môn học
            </NavLink>
          </>
        )}

        {user?.role === 'lecturer' && (
          <>
            <NavLink to="/lecturer/questions" className={navClass}>
              <FileQuestion className="h-4 w-4" /> Ngân hàng Câu hỏi
            </NavLink>
            <NavLink to="/lecturer/exams" className={navClass}>
              <ClipboardList className="h-4 w-4" /> Quản lý Đề thi
            </NavLink>
            <NavLink to="/lecturer/stats" className={navClass}>
              <BarChart3 className="h-4 w-4" /> Thống kê Phổ điểm
            </NavLink>
          </>
        )}

        {user?.role === 'student' && (
          <>
            <NavLink to="/student/exams" className={navClass}>
              <PlayCircle className="h-4 w-4" /> Phòng thi Trực tuyến
            </NavLink>
            <NavLink to="/student/history" className={navClass}>
              <History className="h-4 w-4" /> Lịch sử Thi
            </NavLink>
          </>
        )}
      </nav>
    </aside>
  );
};
