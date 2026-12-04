import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import resultApi from '../../api/resultApi';
import AnswerReviewCard from '../../components/result/AnswerReviewCard';
import type { SubmissionResultDetail } from '../../types/result';

type FilterStatus = 'all' | 'correct' | 'incorrect';

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes} phút ${seconds} giây`;
}

export default function ResultDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [result, setResult] = useState<SubmissionResultDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [filter, setFilter] = useState<FilterStatus>('all');

  useEffect(() => {
    if (!id) {
      setErrorMessage('Không tìm thấy mã bài làm.');
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setErrorMessage('');

    resultApi
      .getSubmissionDetail(id)
      .then((res) => {
        if (isMounted) setResult(res.data);
      })
      .catch((err: any) => {
        if (isMounted) {
          setErrorMessage(err?.message || 'Không thể tải chi tiết kết quả bài làm.');
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
        Đang tải chi tiết bài làm...
      </div>
    );
  }

  if (errorMessage || !result) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-4 text-sm text-rose-700 dark:text-rose-300">
          {errorMessage || 'Dữ liệu bài làm không tồn tại.'}
        </div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700"
        >
          ← Quay lại
        </button>
      </div>
    );
  }

  const filteredAnswers = result.answers.filter((item) => {
    if (filter === 'correct') return item.isCorrect;
    if (filter === 'incorrect') return !item.isCorrect;
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          ← Quay lại
        </button>
      </div>

      {/* Tiêu đề bài thi */}
      <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
            {result.subjectName} • Mã đề: {result.examCode}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Nộp lúc: {new Date(result.submittedAt).toLocaleString('vi-VN')}
          </span>
        </div>

        <h1 className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">
          {result.examTitle}
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
          Thí sinh: <span className="font-medium">{result.studentName}</span> ({result.studentCode})
        </p>

        {/* 4 thẻ thông số tổng quan */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <div className="rounded-lg bg-indigo-50 dark:bg-indigo-950/40 p-3.5 border border-indigo-100 dark:border-indigo-900">
            <p className="text-xs text-indigo-600 dark:text-indigo-300">Điểm số</p>
            <p className="text-xl sm:text-2xl font-bold text-indigo-700 dark:text-indigo-200 mt-0.5">
              {result.score.toFixed(2)} / 10
            </p>
          </div>

          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 p-3.5 border border-emerald-100 dark:border-emerald-900">
            <p className="text-xs text-emerald-600 dark:text-emerald-300">Số câu đúng</p>
            <p className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-200 mt-0.5">
              {result.totalCorrect} / {result.totalQuestions}
            </p>
          </div>

          <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3.5 border border-gray-200 dark:border-gray-700">
            <p className="text-xs text-gray-500 dark:text-gray-400">Thời gian làm bài</p>
            <p className="text-sm sm:text-base font-semibold text-gray-800 dark:text-gray-100 mt-1.5">
              {formatDuration(result.durationSeconds)}
            </p>
          </div>

          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 p-3.5 border border-amber-100 dark:border-amber-900">
            <p className="text-xs text-amber-600 dark:text-amber-300">Rời khỏi tab thi</p>
            <p className="text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-200 mt-0.5">
              {result.tabSwitchCount} lần
            </p>
          </div>
        </div>
      </div>

      {/* Bộ lọc chi tiết bài làm */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
          Chi tiết bài làm
        </h2>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
            }`}
          >
            Tất cả ({result.answers.length})
          </button>

          <button
            type="button"
            onClick={() => setFilter('correct')}
            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              filter === 'correct'
                ? 'bg-emerald-600 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
            }`}
          >
            Câu đúng ({result.totalCorrect})
          </button>

          <button
            type="button"
            onClick={() => setFilter('incorrect')}
            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              filter === 'incorrect'
                ? 'bg-rose-600 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
            }`}
          >
            Câu sai ({result.totalQuestions - result.totalCorrect})
          </button>
        </div>
      </div>

      {/* Danh sách câu hỏi */}
      <div className="space-y-4">
        {filteredAnswers.map((answer) => {
          const originalIndex = result.answers.findIndex(
            (item) => item.questionId === answer.questionId
          );
          return (
            <AnswerReviewCard
              key={answer.questionId}
              answer={answer}
              index={originalIndex}
            />
          );
        })}
      </div>
    </div>
  );
}