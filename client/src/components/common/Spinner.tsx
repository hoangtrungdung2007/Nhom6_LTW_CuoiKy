import type { FC } from 'react';

export const Spinner: FC<{ text?: string }> = ({ text = 'Đang tải dữ liệu...' }) => (
  <div className="flex flex-col items-center justify-center py-12">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
    <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">{text}</p>
  </div>
);
