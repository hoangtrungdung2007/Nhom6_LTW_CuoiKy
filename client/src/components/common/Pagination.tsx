import type { FC } from 'react';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
}

export const Pagination: FC<PaginationProps> = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-center gap-2">
      <button
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 dark:border-gray-700 dark:text-gray-200"
      >
        Trước
      </button>
      <span className="px-3 text-sm font-medium text-gray-700 dark:text-gray-300">
        Trang {page} / {totalPages}
      </span>
      <button
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40 dark:border-gray-700 dark:text-gray-200"
      >
        Sau
      </button>
    </div>
  );
};
