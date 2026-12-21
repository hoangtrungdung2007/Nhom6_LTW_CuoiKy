import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import resultApi, { type ExamOptionItem } from '../../api/resultApi';
import ScoreDistributionChart from '../../components/result/ScoreDistributionChart';
import type { ExamStatsData, ScoreboardRow } from '../../types/result';
import { useDebounce } from '../../hooks/useDebounce';
const ROWS_PER_PAGE = 10;

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}p ${secs}s`;
}

export default function ExamStatsPage() {
  const { examId: paramExamId } = useParams<{ examId?: string }>();
  const navigate = useNavigate();

  const [examList, setExamList] = useState<ExamOptionItem[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>(paramExamId || '');
  const [stats, setStats] = useState<ExamStatsData | null>(null);
  const [rows, setRows] = useState<ScoreboardRow[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [searchStudent, setSearchStudent] = useState('');
  const [sortField, setSortField] = useState<'score_desc' | 'score_asc' | 'time_desc'>(
    'score_desc'
  );
  const [currentPage, setCurrentPage] = useState(1);
  const debouncedSearch = useDebounce(searchStudent, 350);
  const [statsLoading, setStatsLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Tải danh sách đề thi để Giảng viên chọn đề xem thống kê
  useEffect(() => {
    let isMounted = true;
    resultApi
      .getExamsList()
      .then((res) => {
        if (!isMounted) return;
        const list = res.data || [];
        setExamList(list);
        if (!paramExamId && list.length > 0) {
          setSelectedExamId(list[0]._id);
        }
      })
      .catch(() => {
        // Bỏ qua nếu API /api/exams chưa merge vào nhánh dev
      });

    return () => {
      isMounted = false;
    };
  }, [paramExamId]);

  useEffect(() => {
    if (paramExamId) setSelectedExamId(paramExamId);
  }, [paramExamId]);

  // 1. Chỉ tải tổng quan & biểu đồ phổ điểm khi đổi đề thi
  useEffect(() => {
    if (!selectedExamId) return;

    let isMounted = true;
    setStatsLoading(true);
    setErrorMessage('');

    resultApi
      .getExamStats(selectedExamId)
      .then((statsRes) => {
        if (!isMounted) return;
        setStats(statsRes.data);
      })
      .catch((err: any) => {
        if (!isMounted) return;
        setErrorMessage(err?.message || 'Không thể tải dữ liệu thống kê của đề thi này.');
      })
      .finally(() => {
        if (isMounted) setStatsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedExamId]);

  // 2. Chỉ tải lại bảng điểm khi đổi trang, tìm kiếm (đã debounce) hoặc sắp xếp
  useEffect(() => {
    if (!selectedExamId) return;

    let isMounted = true;
    setTableLoading(true);

    resultApi
      .getExamScoreboard(selectedExamId, {
        page: currentPage,
        limit: ROWS_PER_PAGE,
        search: debouncedSearch,
        sortField,
      })
      .then((boardRes) => {
        if (!isMounted) return;
        setRows(boardRes.data || []);
        setTotalRows(boardRes.pagination?.total ?? (boardRes.data?.length || 0));
        setTotalPages(boardRes.pagination?.totalPages ?? 1);
      })
      .catch((err: any) => {
        if (!isMounted) return;
        setErrorMessage(err?.message || 'Không thể tải bảng điểm của đề thi này.');
      })
      .finally(() => {
        if (isMounted) setTableLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedExamId, currentPage, debouncedSearch, sortField]);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-6">
      {/* Thanh chọn đề thi */}
      <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            Chọn đề thi cần xem thống kê
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Xem phổ điểm tổng quan và danh sách điểm chi tiết của thí sinh
          </p>
        </div>

        {examList.length > 0 ? (
          <select
            value={selectedExamId}
            onChange={(e) => {
              setSelectedExamId(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full sm:w-80 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-white"
          >
            {examList.map((exam) => (
              <option key={exam._id} value={exam._id}>
                [{exam.code}] {exam.title}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="text"
            value={selectedExamId}
            onChange={(e) => {
              setSelectedExamId(e.target.value.trim());
              setCurrentPage(1);
            }}
            placeholder="Nhập ID đề thi (examId)..."
            className="w-full sm:w-80 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 px-3 py-2 text-sm text-gray-900 dark:text-white"
          />
        )}
      </div>

      {!selectedExamId && (
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
          Chưa có đề thi nào được chọn. Hãy chọn đề thi ở thanh phía trên để xem thống kê.
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-4 text-sm text-rose-700 dark:text-rose-300">
          {errorMessage}
        </div>
      )}

      {statsLoading && selectedExamId && (
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
          Đang tổng hợp dữ liệu phổ điểm...
        </div>
      )}

      {!statsLoading && stats && (
        <>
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
              <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>Bảng điểm thí sinh ({totalRows})</span>
                {tableLoading && (
                  <span className="text-xs font-normal text-indigo-600 dark:text-indigo-400">
                    Đang lọc...
                  </span>
                )}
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
                  onChange={(e) => {
                    setSortField(
                      e.target.value as 'score_desc' | 'score_asc' | 'time_desc'
                    );
                    setCurrentPage(1);
                  }}
                  className="rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 px-3 py-1.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="score_desc">Điểm: Cao → Thấp</option>
                  <option value="score_asc">Điểm: Thấp → Cao</option>
                  <option value="time_desc">Nộp gần nhất</option>
                </select>
              </div>
            </div>

            {rows.length === 0 ? (
              <p className="text-sm text-center py-6 text-gray-500 dark:text-gray-400">
                {tableLoading
                  ? 'Đang tìm kiếm...'
                  : debouncedSearch.trim()
                    ? 'Không tìm thấy thí sinh phù hợp.'
                    : 'Chưa có thí sinh nào nộp bài cho đề thi này.'}
              </p>
            ) : (
              <div className={tableLoading ? 'opacity-60 transition-opacity' : ''}>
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
                        {rows.map((row) => (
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
                                className={`text-xs font-medium ${row.tabSwitchCount > 0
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
                                onClick={() => navigate(`/results/${row._id}`)}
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
                    {rows.map((row) => (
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
                            Đúng: {row.totalCorrect}/{row.totalQuestions} •{' '}
                            {formatDuration(row.durationSeconds)}
                          </span>
                          <button
                            type="button"
                            onClick={() => navigate(`/results/${row._id}`)}
                            className="font-medium text-indigo-600 dark:text-indigo-400"
                          >
                            Xem bài
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
            )}

                {/* Phân trang */}
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Trang {currentPage} / {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 text-xs disabled:opacity-40"
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 text-xs disabled:opacity-40"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              </div>
        </>
      )}
        </div>
      );
}