import { useMemo, useState } from 'react';
import ScoreDistributionChart from '../../components/result/ScoreDistributionChart';
import { mockExamStats, mockScoreboardRows } from '../../data/mockResults';

interface ExamStatsPageProps {
  onSelectSubmission?: (submissionId: string) => void;
}

const ROWS_PER_PAGE = 5;

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}p ${secs}s`;
}

export default function ExamStatsPage({ onSelectSubmission }: ExamStatsPageProps) {
  const [searchStudent, setSearchStudent] = useState('');
  const [sortField, setSortField] = useState<'score_desc' | 'score_asc' | 'time_desc'>(
    'score_desc'
  );
  const [currentPage, setCurrentPage] = useState(1);

  const stats = mockExamStats;
  const rows = mockScoreboardRows;

  // Lọc theo tên/MSSV và sắp xếp bảng điểm (Giai đoạn 2 sẽ xử lý ở Server)
  const processedRows = useMemo(() => {
    const keyword = searchStudent.trim().toLowerCase();

    const filtered = rows.filter(
      (row) =>
        !keyword ||
        row.studentName.toLowerCase().includes(keyword) ||
        row.studentCode.toLowerCase().includes(keyword)
    );

    return [...filtered].sort((a, b) => {
      if (sortField === 'score_desc') return b.score - a.score;
      if (sortField === 'score_asc') return a.score - b.score;
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });
  }, [rows, searchStudent, sortField]);

  const totalPages = Math.max(1, Math.ceil(processedRows.length / ROWS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = processedRows.slice(
    (safePage - 1) * ROWS_PER_PAGE,
    safePage * ROWS_PER_PAGE
  );

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-6">
      {/* Header đề thi */}
      <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
            {stats.subjectName} • Mã đề: {stats.examCode}
          </span>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Báo cáo thống kê Giảng viên
          </span>
        </div>

        <h1 className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">
          {stats.examTitle}
        </h1>

        {/* 4 thẻ chỉ số thống kê */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3.5 border border-gray-200 dark:border-gray-700">
            <p className="text-xs text-gray-500 dark:text-gray-400">Tổng lượt nộp bài</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-0.5">
              {stats.totalSubmissions}
            </p>
          </div>

          <div className="rounded-lg bg-indigo-50 dark:bg-indigo-950/40 p-3.5 border border-indigo-100 dark:border-indigo-900">
            <p className="text-xs text-indigo-600 dark:text-indigo-300">Điểm trung bình</p>
            <p className="text-xl sm:text-2xl font-bold text-indigo-700 dark:text-indigo-200 mt-0.5">
              {stats.averageScore.toFixed(2)}
            </p>
          </div>

          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 p-3.5 border border-emerald-100 dark:border-emerald-900">
            <p className="text-xs text-emerald-600 dark:text-emerald-300">Điểm cao nhất</p>
            <p className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-200 mt-0.5">
              {stats.highestScore.toFixed(2)}
            </p>
          </div>

          <div className="rounded-lg bg-rose-50 dark:bg-rose-950/40 p-3.5 border border-rose-100 dark:border-rose-900">
            <p className="text-xs text-rose-600 dark:text-rose-300">Điểm thấp nhất</p>
            <p className="text-xl sm:text-2xl font-bold text-rose-700 dark:text-rose-200 mt-0.5">
              {stats.lowestScore.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Biểu đồ phổ điểm */}
      <ScoreDistributionChart distribution={stats.distribution} />

      {/* Bảng điểm chi tiết thí sinh */}
      <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
            Bảng điểm thí sinh ({processedRows.length})
          </h2>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={searchStudent}
              onChange={(e) => {
                setSearchStudent(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Tìm tên hoặc mã sinh viên..."
              className="rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 px-3 py-1.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <select
              value={sortField}
              onChange={(e) =>
                setSortField(e.target.value as 'score_desc' | 'score_asc' | 'time_desc')
              }
              className="rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 px-3 py-1.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="score_desc">Điểm: Cao → Thấp</option>
              <option value="score_asc">Điểm: Thấp → Cao</option>
              <option value="time_desc">Nộp gần nhất</option>
            </select>
          </div>
        </div>

        {/* Bảng Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-xs uppercase text-gray-600 dark:text-gray-400">
                <th className="py-3 px-4">Mã SV</th>
                <th className="py-3 px-4">Họ và tên</th>
                <th className="py-3 px-4 text-center">Điểm số</th>
                <th className="py-3 px-4 text-center">Số câu đúng</th>
                <th className="py-3 px-4 text-center">Thời gian làm</th>
                <th className="py-3 px-4 text-center">Chuyển tab</th>
                <th className="py-3 px-4 text-right">Bài làm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 text-sm">
              {paginatedRows.map((row) => (
                <tr
                  key={row._id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {row.studentCode}
                  </td>
                  <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                    {row.studentName}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-indigo-600 dark:text-indigo-400">
                    {row.score.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-center text-gray-700 dark:text-gray-300">
                    {row.totalCorrect}/{row.totalQuestions}
                  </td>
                  <td className="py-3 px-4 text-center text-xs text-gray-600 dark:text-gray-300">
                    {formatDuration(row.durationSeconds)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`text-xs font-medium ${
                        row.tabSwitchCount > 0
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {row.tabSwitchCount} lần
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        onSelectSubmission
                          ? onSelectSubmission(row._id)
                          : alert(`Xem chi tiết bài làm của ${row.studentName}`)
                      }
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Xem chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Thẻ Mobile 375px */}
        <div className="md:hidden space-y-3">
          {paginatedRows.map((row) => (
            <div
              key={row._id}
              className="rounded-lg border border-gray-200 dark:border-gray-700 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-gray-900 dark:text-white">
                    {row.studentName}
                  </p>
                  <p className="font-mono text-xs text-gray-500">{row.studentCode}</p>
                </div>
                <span className="font-bold text-sm px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {row.score.toFixed(2)} đ
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 pt-1 border-t border-gray-100 dark:border-gray-700">
                <span>
                  Đúng: {row.totalCorrect}/{row.totalQuestions} • {formatDuration(row.durationSeconds)}
                </span>
                <span>Tab: {row.tabSwitchCount}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Phân trang */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Trang {safePage} / {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 text-xs disabled:opacity-40"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 text-xs disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}