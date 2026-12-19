import { useState, useEffect, type FC, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Clock, KeyRound, Play, Search } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

interface ExamItem {
  _id: string;
  title: string;
  examCode: string;
  duration: number;
  openTime: string;
  closeTime: string;
  maxAttempts: number;
  submittedCount: number;
  hasActiveAttempt: boolean;
  subjectId?: { code: string; name: string };
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const ExamLobbyPage: FC = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [search, setSearch] = useState('');
  const [examCode, setExamCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoading(true);
        const res = await axiosClient.get<unknown, ApiResponse<ExamItem[]>>(
          `/attempts/exams?search=${encodeURIComponent(search)}`
        );
        if (res.success) {
          setExams(res.data);
        }
      } catch (error) {
        console.error('Lỗi tải danh sách đề thi:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchExams();
  }, [search]);

  const handleJoinByCode = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = examCode.trim().toUpperCase();
    if (!cleaned) {
      setCodeError('Vui lòng nhập mã đề thi.');
      return;
    }
    setCodeError('');
    navigate(`/student/exam-room/${cleaned}`);
  };

  return (
    <div className="space-y-6">
      {/* Khung nhập mã đề nhanh */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
          Phòng thi Trực tuyến
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
          Nhập mã đề thi do giảng viên cung cấp hoặc chọn kỳ thi đang mở bên dưới để bắt đầu.
        </p>

        <form onSubmit={handleJoinByCode} className="flex flex-col sm:flex-row gap-3 max-w-lg">
          <div className="flex-1">
            <label htmlFor="exam-code-input" className="sr-only">
              Mã đề thi
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              <input
                id="exam-code-input"
                type="text"
                value={examCode}
                onChange={(e) => setExamCode(e.target.value)}
                placeholder="Nhập mã đề thi (VD: WEB2026)..."
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white uppercase focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            {codeError && <p className="text-red-500 text-xs mt-1">{codeError}</p>}
          </div>
          <button
            type="submit"
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4" />
            <span>Vào thi</span>
          </button>
        </form>
      </div>

      {/* Thanh tìm kiếm & Danh sách kỳ thi đang mở */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
            Danh sách kỳ thi
          </h2>
          <div className="relative w-full sm:w-72">
            <label htmlFor="search-exam" className="sr-only">
              Tìm kiếm kỳ thi
            </label>
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              id="search-exam"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên đề hoặc mã đề..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-gray-500 dark:text-gray-400 text-sm">Đang tải danh sách kỳ thi...</p>
        ) : exams.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-sm">Hiện chưa có kỳ thi nào mở.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exams.map((exam) => {
              const now = Date.now();
              const isOpen =
                now >= new Date(exam.openTime).getTime() &&
                now <= new Date(exam.closeTime).getTime();
              const outOfAttempts =
                !exam.hasActiveAttempt && exam.submittedCount >= exam.maxAttempts;

              return (
                <div
                  key={exam._id}
                  className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 flex flex-col justify-between gap-4 hover:border-blue-400 transition"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                        Mã: {exam.examCode}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        Lượt thi: {exam.submittedCount}/{exam.maxAttempts}
                      </span>
                    </div>
                    <h3 className="font-bold text-gray-800 dark:text-white mt-2">
                      {exam.title}
                    </h3>
                    {exam.subjectId && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>
                          {exam.subjectId.code} - {exam.subjectId.name}
                        </span>
                      </p>
                    )}
                    <p className="text-xs text-gray-600 dark:text-gray-300 flex items-center gap-1 mt-2">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Thời gian làm bài: {exam.duration} phút</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!isOpen || outOfAttempts}
                    onClick={() => navigate(`/student/exam-room/${exam.examCode}`)}
                    className="w-full py-2 px-4 rounded-lg font-medium text-sm transition bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700 text-white"
                  >
                    {exam.hasActiveAttempt
                      ? 'Tiếp tục bài làm đang dở'
                      : outOfAttempts
                      ? 'Đã hết lượt thi'
                      : isOpen
                      ? 'Bắt đầu làm bài'
                      : 'Ngoài thời gian mở đề'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};