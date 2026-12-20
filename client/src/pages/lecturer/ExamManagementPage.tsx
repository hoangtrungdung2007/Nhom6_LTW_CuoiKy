import { useEffect, useState, type FC, type FormEvent } from 'react';
import {
  Plus,
  Clock,
  Calendar,
  FileText,
  Trash2,
  Shuffle,
  CheckSquare,
  X,
  AlertCircle,
  Eye,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { examApi, type ExamItem } from '../../api/examApi';
import { questionApi, type QuestionItem } from '../../api/questionApi';

interface SubjectOption {
  _id: string;
  code: string;
  name: string;
}

export const ExamManagementPage: FC = () => {
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal tạo đề thi mới
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [examCode, setExamCode] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [duration, setDuration] = useState(45);
  const [openTime, setOpenTime] = useState('');
  const [closeTime, setCloseTime] = useState('');
  const [maxAttempts, setMaxAttempts] = useState(1);

  // Chế độ tạo đề: chọn tay ('manual') hoặc bốc ngẫu nhiên ('random')
  const [mode, setMode] = useState<'manual' | 'random'>('random');
  const [randomConfig, setRandomConfig] = useState({ easy: 2, medium: 2, hard: 1 });
  const [availableQuestions, setAvailableQuestions] = useState<QuestionItem[]>([]);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modal xem chi tiết đề thi
  const [viewingExam, setViewingExam] = useState<ExamItem | null>(null);

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const res: any = await axiosClient.get('/subjects', { params: { limit: 100 } });
        const list = res.data || [];
        setSubjects(list);
        if (list.length > 0) setSubjectId(list[0]._id);
      } catch {
        // Ignore
      }
    };
    fetchSubjects();
  }, []);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const res = await examApi.getAll({ limit: 50 });
      setExams(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  // Tải danh sách câu hỏi theo môn khi mở modal tạo đề
  useEffect(() => {
    if (!isCreateOpen || !subjectId) return;
    const fetchSubjectQuestions = async () => {
      try {
        const res = await questionApi.getAll({ subjectId, limit: 200 });
        setAvailableQuestions(res.data || []);
        setSelectedQuestionIds([]);
      } catch {
        setAvailableQuestions([]);
      }
    };
    fetchSubjectQuestions();
  }, [isCreateOpen, subjectId]);

  const openCreateModal = () => {
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const toLocalInput = (d: Date) =>
      new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

    setTitle('');
    setExamCode(`EXAM${Math.floor(1000 + Math.random() * 9000)}`);
    setDescription('');
    setDuration(45);
    setOpenTime(toLocalInput(now));
    setCloseTime(toLocalInput(nextWeek));
    setMaxAttempts(1);
    setMode('random');
    setRandomConfig({ easy: 2, medium: 2, hard: 1 });
    setSelectedQuestionIds([]);
    setFormError('');
    setIsCreateOpen(true);
  };

  const toggleManualQuestion = (qId: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  const handleCreateExam = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim() || !examCode.trim() || !subjectId) {
      return setFormError('Vui lòng nhập đầy đủ Tên đề thi, Mã đề và Môn học.');
    }
    if (!openTime || !closeTime || new Date(closeTime) <= new Date(openTime)) {
      return setFormError('Thời gian đóng đề phải sau thời gian mở đề.');
    }
    if (mode === 'manual' && selectedQuestionIds.length === 0) {
      return setFormError('Vui lòng chọn ít nhất 1 câu hỏi cho đề thi.');
    }

    setSubmitting(true);
    try {
      await examApi.create({
        title: title.trim(),
        examCode: examCode.trim().toUpperCase(),
        description: description.trim() || undefined,
        subjectId,
        duration: Number(duration),
        openTime: new Date(openTime).toISOString(),
        closeTime: new Date(closeTime).toISOString(),
        maxAttempts: Number(maxAttempts),
        mode,
        ...(mode === 'manual' ? { questionIds: selectedQuestionIds } : { randomConfig }),
      });
      setIsCreateOpen(false);
      fetchExams();
    } catch (err: any) {
      setFormError(err?.message || 'Không thể tạo đề thi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewDetail = async (id: string) => {
    try {
      const res = await examApi.getById(id);
      setViewingExam(res.data);
    } catch (err: any) {
      alert(err?.message || 'Không thể tải chi tiết đề thi');
    }
  };

  const handleDeleteExam = async (id: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa đề thi này?')) return;
    try {
      await examApi.remove(id);
      fetchExams();
    } catch (err: any) {
      alert(err?.message || 'Không thể xóa đề thi');
    }
  };

  const easyAvail = availableQuestions.filter((q) => q.difficulty === 'easy').length;
  const mediumAvail = availableQuestions.filter((q) => q.difficulty === 'medium').length;
  const hardAvail = availableQuestions.filter((q) => q.difficulty === 'hard').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            Quản lý đề thi
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tạo đề thi theo cách chọn thủ công hoặc bốc ngẫu nhiên câu hỏi theo độ khó
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition"
        >
          <Plus className="w-4 h-4" />
          Tạo đề thi mới
        </button>
      </div>

      {/* Danh sách đề thi */}
      {loading ? (
        <div className="text-center py-12 text-slate-500">Đang tải danh sách đề thi...</div>
      ) : exams.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500">
          Chưa có đề thi nào. Hãy bấm &ldquo;Tạo đề thi mới&rdquo; để bắt đầu!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map((exam) => {
            const subj = typeof exam.subjectId === 'object' ? exam.subjectId : null;
            return (
              <div
                key={exam._id}
                className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                      Mã đề: {exam.examCode}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {subj ? `${subj.code} - ${subj.name}` : ''}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                    {exam.title}
                  </h3>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
                    <div className="flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-blue-500" />
                      <span>Số câu: {exam.questionIds?.length || 0} câu</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-500" />
                      <span>Thời lượng: {exam.duration} phút</span>
                    </div>
                    <div className="flex items-center gap-1.5 col-span-2">
                      <Calendar className="w-4 h-4 text-emerald-500" />
                      <span>
                        Mở: {new Date(exam.openTime).toLocaleString('vi-VN')} — Đóng:{' '}
                        {new Date(exam.closeTime).toLocaleString('vi-VN')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-700">
                  <span className="text-xs text-slate-500">
                    Tối đa {exam.maxAttempts} lượt thi
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleViewDetail(exam._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-white"
                    >
                      <Eye className="w-3.5 h-3.5" /> Chi tiết
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteExam(exam._id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      title="Xóa đề thi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tạo đề thi mới */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <h2 className="text-lg font-bold text-slate-800 dark:text-white">
                Tạo đề thi mới
              </h2>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 text-rose-700 text-sm border border-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateExam} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Tên đề thi *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="VD: Kiểm tra giữa kỳ Lập trình Web"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Mã đề (Thí sinh nhập) *
                  </label>
                  <input
                    type="text"
                    value={examCode}
                    onChange={(e) => setExamCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Môn học *
                  </label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  >
                    {subjects.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.code} - {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Thời gian làm bài (phút) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Số lần thi tối đa *
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={maxAttempts}
                    onChange={(e) => setMaxAttempts(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Thời gian mở đề *
                  </label>
                  <input
                    type="datetime-local"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Thời gian đóng đề *
                  </label>
                  <input
                    type="datetime-local"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Chọn phương thức tạo đề */}
              <div className="space-y-3 pt-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('random')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium border transition ${
                      mode === 'random'
                        ? 'bg-blue-50 border-blue-600 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Shuffle className="w-4 h-4" /> Bốc ngẫu nhiên theo độ khó
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('manual')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium border transition ${
                      mode === 'manual'
                        ? 'bg-blue-50 border-blue-600 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <CheckSquare className="w-4 h-4" /> Chọn câu hỏi thủ công ({selectedQuestionIds.length})
                  </button>
                </div>

                {mode === 'random' ? (
                  <div className="grid grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <div>
                      <label className="block text-xs font-medium text-emerald-700 dark:text-emerald-400 mb-1">
                        Số câu Dễ (Có sẵn: {easyAvail})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={easyAvail}
                        value={randomConfig.easy}
                        onChange={(e) =>
                          setRandomConfig((prev) => ({ ...prev, easy: Number(e.target.value) }))
                        }
                        className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-amber-700 dark:text-amber-400 mb-1">
                        Số câu TB (Có sẵn: {mediumAvail})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={mediumAvail}
                        value={randomConfig.medium}
                        onChange={(e) =>
                          setRandomConfig((prev) => ({ ...prev, medium: Number(e.target.value) }))
                        }
                        className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-rose-700 dark:text-rose-400 mb-1">
                        Số câu Khó (Có sẵn: {hardAvail})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={hardAvail}
                        value={randomConfig.hard}
                        onChange={(e) =>
                          setRandomConfig((prev) => ({ ...prev, hard: Number(e.target.value) }))
                        }
                        className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-700">
                    {availableQuestions.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">
                        Môn học này chưa có câu hỏi nào trong ngân hàng đề.
                      </p>
                    ) : (
                      availableQuestions.map((q) => (
                        <label
                          key={q._id}
                          className="flex items-start gap-2.5 p-3 hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={selectedQuestionIds.includes(q._id)}
                            onChange={() => toggleManualQuestion(q._id)}
                            className="mt-1 accent-blue-600"
                          />
                          <div className="flex-1">
                            <p className="text-slate-800 dark:text-white">{q.content}</p>
                            <span className="text-[11px] text-slate-400 uppercase">
                              Độ khó: {q.difficulty}
                            </span>
                          </div>
                        </label>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium disabled:opacity-50"
                >
                  {submitting ? 'Đang tạo đề...' : 'Xác nhận tạo đề'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xem chi tiết đề thi */}
      {viewingExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-800 dark:text-white">
                  {viewingExam.title}
                </h2>
                <p className="text-xs text-slate-500">
                  Mã đề: <span className="font-mono font-bold">{viewingExam.examCode}</span> — Thời gian: {viewingExam.duration} phút
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingExam(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto space-y-3 pr-1">
              {(viewingExam.questionIds as QuestionItem[]).map((q, idx) => (
                <div
                  key={q._id || idx}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1.5 text-sm"
                >
                  <p className="font-semibold text-slate-800 dark:text-white">
                    Câu {idx + 1}: {q.content}
                  </p>
                  <ul className="space-y-1 pl-4">
                    {q.options?.map((o, oIdx) => (
                      <li
                        key={o._id || oIdx}
                        className={
                          o.isCorrect
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : 'text-slate-600 dark:text-slate-300'
                        }
                      >
                        {String.fromCharCode(65 + oIdx)}. {o.text} {o.isCorrect ? '(Đúng)' : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};