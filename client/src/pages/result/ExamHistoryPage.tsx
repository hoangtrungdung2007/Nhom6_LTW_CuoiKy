import { useMemo, useState } from 'react';
import { mockExamHistory } from '../../data/mockResults';
import type { ExamHistoryItem } from '../../types/result';

interface ExamHistoryPageProps {
  onSelectResult?: (submissionId: string) => void;
}

const ITEMS_PER_PAGE = 5;

function getScoreBadgeClass(score: number): string {
  if (score >= 8) {
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300';
  }
  if (score >= 5) {
    return 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300';
  }
  return 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300';
}

export default function ExamHistoryPage({ onSelectResult }: ExamHistoryPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'lowest'>('newest');
  const [currentPage, setCurrentPage] = useState(1);

  const historyList: ExamHistoryItem[] = mockExamHistory;

  // Lấy danh sách môn học duy nhất từ dữ liệu để đổ vào ô lọc
  const subjects = useMemo(() => {
    const uniqueSubjects = Array.from(new Set(historyList.map((item) => item.subjectName)));
    return uniqueSubjects;
  }, [historyList]);

  // Lọc và sắp xếp dữ liệu (Giai đoạn 2 sẽ chuyển logic này xuống Backend API)
  const filteredAndSorted = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    const filtered = historyList.filter((item) => {
      const matchesKeyword =
        !keyword ||
        item.examTitle.toLowerCase().includes(keyword) ||
        item.examCode.toLowerCase().includes(keyword);
      const matchesSubject =
        selectedSubject === 'all' || item.subjectName === selectedSubject;
      return matchesKeyword && matchesSubject;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'highest') return b.score - a.score;
      if (sortBy === 'lowest') return a.score - b.score;
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });
  }, [historyList, searchTerm, selectedSubject, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = filteredAndSorted.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const handleViewDetail = (id: string) => {
    if (onSelectResult) {
      onSelectResult(id);
      return;
    }
    alert(`Xem chi tiết bài làm có ID: ${id} (Giai đoạn 2 sẽ gắn chuyển trang Router)`);
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
            Lịch sử thi cá nhân
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Theo dõi kết quả các bài kiểm tra đã hoàn thành và xem lại đáp án chi tiết.
          </p>
        </div>

        <div className="text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 self-start sm:self-auto">
          Tổng số lượt thi: {filteredAndSorted.length}
        </div>
      </div>

      {/* Thanh tìm kiếm & Bộ lọc */}
      <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm theo tên đề hoặc mã đề..."
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 px-3.5 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <select
            value={selectedSubject}
            onChange={(e) => {
              setSelectedSubject(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 px-3.5 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Tất cả môn học</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'highest' | 'lowest')}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 px-3.5 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="newest">Mới nộp gần đây</option>
            <option value="highest">Điểm cao nhất</option>
            <option value="lowest">Điểm thấp nhất</option>
          </select>
        </div>
      </div>

      {/* Trạng thái không có dữ liệu */}
      {paginatedItems.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
          Không tìm thấy lịch sử bài thi nào phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <>
          {/* Giao diện Bảng cho Desktop */}
          <div className="hidden md:block overflow-x-auto rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-xs uppercase text-gray-600 dark:text-gray-400">
                  <th className="py-3.5 px-4">Mã đề</th>
                  <th className="py-3.5 px-4">Bài thi & Môn học</th>
                  <th className="py-3.5 px-4 text-center">Điểm số</th>
                  <th className="py-3.5 px-4 text-center">Số câu đúng</th>
                  <th className="py-3.5 px-4 text-center">Chuyển tab</th>
                  <th className="py-3.5 px-4">Thời gian nộp</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700 text-sm">
                {paginatedItems.map((item) => (
                  <tr
                    key={item._id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {item.examCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {item.examTitle}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {item.subjectName}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block font-bold px-2.5 py-1 rounded-full text-xs ${getScoreBadgeClass(
                          item.score
                        )}`}
                      >
                        {item.score.toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-gray-700 dark:text-gray-300">
                      {item.totalCorrect}/{item.totalQuestions}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`text-xs font-medium ${
                          item.tabSwitchCount > 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        {item.tabSwitchCount} lần
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600 dark:text-gray-300">
                      {new Date(item.submittedAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleViewDetail(item._id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                      >
                        Xem chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Giao diện Thẻ (Card) tối ưu cho Mobile 375px */}
          <div className="md:hidden space-y-3">
            {paginatedItems.map((item) => (
              <div
                key={item._id}
                className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {item.examCode}
                  </span>
                  <span
                    className={`font-bold px-2.5 py-0.5 rounded-full text-xs ${getScoreBadgeClass(
                      item.score
                    )}`}
                  >
                    {item.score.toFixed(2)} điểm
                  </span>
                </div>

                <div>
                  <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                    {item.examTitle}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Môn: {item.subjectName}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 pt-2 border-t border-gray-100 dark:border-gray-700">
                  <span>
                    Đúng: <strong>{item.totalCorrect}/{item.totalQuestions}</strong>
                  </span>
                  <span>Chuyển tab: {item.tabSwitchCount} lần</span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    {new Date(item.submittedAt).toLocaleString('vi-VN')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleViewDetail(item._id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white"
                  >
                    Xem chi tiết
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Thanh phân trang */}
      <div className="flex items-center justify-between gap-2 pt-2">
        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
          Trang <span className="font-semibold">{safePage}</span> / {totalPages}
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            className="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 disabled:opacity-40"
          >
            Trước
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            className="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 disabled:opacity-40"
          >
            Sau
          </button>
        </div>
      </div>
    </div>
  );
}