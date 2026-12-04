import { useEffect, useState, useCallback, useMemo, type FC } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Send,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import {
  initAttempt,
  selectOption,
  toggleFlagQuestion,
  setCurrentQuestionIndex,
  incrementTabSwitch,
  resetExamState,
  type SanitizedQuestion,
  type ExamAttemptState,
} from '../../store/examSlice';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { CountdownTimer } from '../../components/exam/CountdownTimer';
import { QuestionNavigator } from '../../components/exam/QuestionNavigator';

interface StartAttemptResponse {
  attemptId: string;
  exam: { _id: string; title: string; code: string; duration: number };
  startedAt: string;
  expiresAt: string;
  questions: SanitizedQuestion[];
  savedAnswers: { questionId: string; selectedOptions: string[] }[];
}

interface SubmitResult {
  submissionId: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  tabSwitchCount: number;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface DraftStorage {
  attemptId: string;
  answers: Record<string, string[]>;
  flaggedQuestions: string[];
  tabSwitchCount: number;
}

export const ExamRoomPage: FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const {
    attemptId,
    examTitle,
    examCode,
    expiresAt,
    questions,
    currentQuestionIndex,
    answers,
    flaggedQuestions,
    tabSwitchCount,
  } = useSelector((state: { exam: ExamAttemptState }) => state.exam);

  const storageKey = `exam_draft_${code || 'default'}`;
  const [draft, setDraft, removeDraft] = useLocalStorage<DraftStorage | null>(storageKey, null);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showTabWarning, setShowTabWarning] = useState(false);
  const [resultModal, setResultModal] = useState<SubmitResult | null>(null);

  // 1. Gọi API bắt đầu thi & khôi phục nháp từ localStorage nếu F5
  useEffect(() => {
    const startExam = async () => {
      try {
        setLoading(true);
        setErrorMsg('');
        const res = await axiosClient.post<unknown, ApiResponse<StartAttemptResponse>>(
          '/attempts/start',
          { code }
        );

        if (res.success) {
          const data = res.data;
          const isSameAttempt = draft && draft.attemptId === data.attemptId;

          const serverAnswerMap: Record<string, string[]> = {};
          data.savedAnswers?.forEach((a) => {
            serverAnswerMap[a.questionId] = a.selectedOptions;
          });

          dispatch(
            initAttempt({
              attemptId: data.attemptId,
              examTitle: data.exam.title,
              examCode: data.exam.code,
              expiresAt: data.expiresAt,
              questions: data.questions,
              restoredAnswers: isSameAttempt ? draft.answers : serverAnswerMap,
              restoredFlags: isSameAttempt ? draft.flaggedQuestions : [],
              restoredTabCount: isSameAttempt ? draft.tabSwitchCount : 0,
            })
          );
        }
      } catch (err: any) {
        setErrorMsg(err?.message || 'Không thể vào phòng thi.');
      } finally {
        setLoading(false);
      }
    };

    startExam();

    return () => {
      dispatch(resetExamState());
    };
  }, [code, dispatch]);

  // 2. Tự động đồng bộ tiến trình bài làm xuống localStorage
  useEffect(() => {
    if (attemptId) {
      setDraft({
        attemptId,
        answers,
        flaggedQuestions,
        tabSwitchCount,
      });
    }
  }, [attemptId, answers, flaggedQuestions, tabSwitchCount, setDraft]);

  // 3. Lắng nghe sự kiện visibilitychange cảnh báo chuyển tab
  useEffect(() => {
    if (!attemptId || resultModal) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        dispatch(incrementTabSwitch());
        setShowTabWarning(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [attemptId, resultModal, dispatch]);

  // 4. Hàm nộp bài thi
  const handleSubmitExam = useCallback(
    async (isAutoSubmit = false) => {
      if (!attemptId || submitting || resultModal) return;

      if (!isAutoSubmit) {
        const confirmed = window.confirm('Bạn có chắc chắn muốn nộp bài thi ngay bây giờ?');
        if (!confirmed) return;
      }

      try {
        setSubmitting(true);
        const formattedAnswers = Object.entries(answers).map(([questionId, selectedOptions]) => ({
          questionId,
          selectedOptions,
        }));

        const res = await axiosClient.post<unknown, ApiResponse<SubmitResult>>(
          '/attempts/submit',
          {
            attemptId,
            answers: formattedAnswers,
            tabSwitchCount,
          }
        );

        if (res.success) {
          removeDraft();
          setResultModal(res.data);
        }
      } catch (err: any) {
        alert(err?.message || 'Có lỗi xảy ra khi nộp bài.');
      } finally {
        setSubmitting(false);
      }
    },
    [attemptId, submitting, resultModal, answers, tabSwitchCount, removeDraft]
  );

  const progressStats = useMemo(() => {
    const answeredCount = questions.filter((q) => (answers[q._id]?.length || 0) > 0).length;
    return {
      answeredCount,
      total: questions.length,
    };
  }, [questions, answers]);

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-600 dark:text-gray-300">
        Đang chuẩn bị đề thi và đồng bộ thời gian...
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="max-w-lg mx-auto mt-10 bg-white dark:bg-gray-800 p-6 rounded-xl shadow border border-red-200 dark:border-red-800 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-gray-800 dark:text-white">Không thể mở đề thi</h2>
        <p className="text-sm text-red-600 dark:text-red-400">{errorMsg}</p>
        <button
          type="button"
          onClick={() => navigate('/student/exams')}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium"
        >
          Quay lại danh sách kỳ thi
        </button>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const currentSelected = currentQuestion ? answers[currentQuestion._id] || [] : [];
  const isCurrentFlagged = currentQuestion
    ? flaggedQuestions.includes(currentQuestion._id)
    : false;

  return (
    <div className="space-y-4">
      {/* Cảnh báo chuyển tab */}
      {showTabWarning && (
        <div className="bg-amber-50 dark:bg-amber-900/40 border border-amber-400 text-amber-900 dark:text-amber-200 px-4 py-3 rounded-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              <strong>Cảnh báo giám sát:</strong> Bạn vừa rời khỏi màn hình làm bài! Hệ thống đã
              ghi nhận <strong>{tabSwitchCount}</strong> lần chuyển tab.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowTabWarning(false)}
            className="text-xs font-semibold underline shrink-0"
          >
            Đã hiểu
          </button>
        </div>
      )}

      {/* Header phòng thi */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            MÃ ĐỀ: {examCode}
          </span>
          <h1 className="text-lg font-bold text-gray-800 dark:text-white">{examTitle}</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Đã làm: {progressStats.answeredCount}/{progressStats.total} câu
          </p>
        </div>

        <div className="flex items-center gap-3">
          {expiresAt && (
            <CountdownTimer expiresAt={expiresAt} onTimeUp={() => handleSubmitExam(true)} />
          )}
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmitExam(false)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-sm flex items-center gap-2 transition"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Đang nộp...' : 'Nộp bài'}</span>
          </button>
        </div>
      </div>

      {/* Khu vực làm bài chính */}
      {currentQuestion && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col justify-between min-h-[360px]">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-gray-200 dark:border-gray-700">
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  Câu {currentQuestionIndex + 1} / {questions.length}
                  <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">
                    ({currentQuestion.type === 'multiple' ? 'Chọn nhiều đáp án' : 'Chọn 1 đáp án'})
                  </span>
                </span>

                <button
                  type="button"
                  onClick={() => dispatch(toggleFlagQuestion(currentQuestion._id))}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border transition ${
                    isCurrentFlagged
                      ? 'bg-amber-100 text-amber-800 border-amber-400 dark:bg-amber-900/40 dark:text-amber-300'
                      : 'text-gray-600 border-gray-300 hover:bg-gray-50 dark:text-gray-300 dark:border-gray-600'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{isCurrentFlagged ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại'}</span>
                </button>
              </div>

              <p className="text-base font-medium text-gray-800 dark:text-white mb-5 leading-relaxed">
                {currentQuestion.content}
              </p>

              <div className="space-y-3">
                {currentQuestion.options.map((option, optIdx) => {
                  const isChecked = currentSelected.includes(option._id);
                  const labelChar = String.fromCharCode(65 + optIdx);

                  return (
                    <label
                      key={option._id}
                      onClick={() =>
                        dispatch(
                          selectOption({
                            questionId: currentQuestion._id,
                            optionId: option._id,
                            questionType: currentQuestion.type,
                          })
                        )
                      }
                      className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                        isChecked
                          ? 'bg-blue-50 border-blue-500 text-blue-900 dark:bg-blue-900/30 dark:border-blue-500 dark:text-white'
                          : 'border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700/50 dark:text-gray-200'
                      }`}
                    >
                      <input
                        type={currentQuestion.type === 'multiple' ? 'checkbox' : 'radio'}
                        name={`question_${currentQuestion._id}`}
                        checked={isChecked}
                        onChange={() => {}}
                        className="mt-1 accent-blue-600"
                      />
                      <span className="font-semibold">{labelChar}.</span>
                      <span className="flex-1 text-sm">{option.text}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-6 mt-6 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                disabled={currentQuestionIndex === 0}
                onClick={() => dispatch(setCurrentQuestionIndex(currentQuestionIndex - 1))}
                className="flex items-center gap-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium disabled:opacity-40 dark:text-white"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Câu trước</span>
              </button>

              <button
                type="button"
                disabled={currentQuestionIndex === questions.length - 1}
                onClick={() => dispatch(setCurrentQuestionIndex(currentQuestionIndex + 1))}
                className="flex items-center gap-1 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium disabled:opacity-40"
              >
                <span>Câu tiếp theo</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <QuestionNavigator
              questions={questions}
              currentIndex={currentQuestionIndex}
              answers={answers}
              flaggedQuestions={flaggedQuestions}
              onSelectQuestion={(idx) => dispatch(setCurrentQuestionIndex(idx))}
            />
          </div>
        </div>
      )}

      {/* Modal kết quả sau khi nộp bài */}
      {resultModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 max-w-md w-full rounded-2xl p-6 text-center space-y-4 shadow-xl">
            <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
            <h2 className="text-xl font-bold text-gray-800 dark:text-white">
              Hoàn thành bài thi!
            </h2>
            <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl space-y-2">
              <p className="text-3xl font-extrabold text-blue-600 dark:text-blue-400">
                {resultModal.score} / 10 điểm
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Số câu trả lời đúng: <strong>{resultModal.correctCount}</strong> /{' '}
                {resultModal.totalQuestions}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Số lần chuyển tab ghi nhận: {resultModal.tabSwitchCount}
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/student/exams')}
                className="flex-1 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium dark:text-white"
              >
                Về danh sách đề
              </button>
              <button
                type="button"
                onClick={() => navigate('/student/history')}
                className="flex-1 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
              >
                Xem lịch sử thi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};