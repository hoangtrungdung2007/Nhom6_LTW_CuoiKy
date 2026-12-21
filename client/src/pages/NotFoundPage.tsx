import type { FC } from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: FC = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 text-center dark:bg-gray-950">
    <h1 className="text-6xl font-extrabold text-indigo-600">404</h1>
    <p className="mt-3 text-lg text-gray-600 dark:text-gray-300">Trang bạn tìm kiếm không tồn tại hoặc đã bị di chuyển.</p>
    <Link to="/" className="mt-6 rounded-lg bg-indigo-600 px-5 py-2.5 text-white hover:bg-indigo-700">
      Quay về trang chủ
    </Link>
  </div>
);
