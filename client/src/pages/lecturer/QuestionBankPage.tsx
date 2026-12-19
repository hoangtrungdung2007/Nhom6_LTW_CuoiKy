import { useEffect, useRef, useState, type FC, type FormEvent } from 'react';
import {
  Plus,
  Search,
  Upload,
  Trash2,
  Edit3,
  CheckCircle2,
  X,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import {
  questionApi,
  type QuestionItem,
  type QuestionOption,
} from '../../api/questionApi';
import { useDebounce } from '../../hooks/useDebounce';

interface SubjectOption {
  _id: string;
  code: string;
  name: string;
}

const DIFFICULTY_LABELS: Record<'easy' | 'medium' | 'hard', { label: string; color: string }> = {
  easy: { label: 'Dễ', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  medium: { label: 'Trung bình', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  hard: { label: 'Khó', color: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' },
};

const emptyOptions = (): QuestionOption[] => [
  { text: '', isCorrect: true },
  { text: '', isCorrect: false },
  { text: '', isCorrect: false },
  { text: '', isCorrect: false },
];

export const QuestionBankPage: FC = () => {
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Bộ lọc & Phân trang
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modal Thêm / Sửa câu hỏi
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formType, setFormType] = useState<'single' | 'multiple'>('single');
  const [formDifficulty, setFormDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [formOptions, setFormOptions] = useState<QuestionOption[]>(emptyOptions());
  const [formExplanation, setFormExplanation] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modal Import Excel/CSV
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importSubjectId, setImportSubjectId] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Tải danh sách môn học
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const res: any = await axiosClient.get('/subjects', { params: { limit: 100 } });
        const list = res.data || [];
        setSubjects(list);
        if (list.length > 0) {
          setFormSubjectId(list[0]._id);
          setImportSubjectId(list[0]._id);
        }
      } catch {
        // Bỏ qua nếu chưa có môn học
      }
    };
    fetchSubjects();
  }, []);

  // Tải danh sách câu hỏi
  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const res: any = await questionApi.getAll({
        page,
        limit: 10,
        ...(debouncedSearch && { search: debouncedSearch }),
        ...(selectedSubject && { subjectId: selectedSubject }),
        ...(selectedDifficulty && { difficulty: selectedDifficulty }),
      });
      setQuestions(res.data || []);
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalItems(res.pagination?.totalItems || 0);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [page, debouncedSearch, selectedSubject, selectedDifficulty]);

  // Mở modal tạo mới
  const openCreateModal = () => {
    setEditingQuestion(null);
    setFormSubjectId(selectedSubject || subjects[0]?._id || '');
    setFormContent('');
    setFormType('single');
    setFormDifficulty('medium');
    setFormOptions(emptyOptions());
    setFormExplanation('');
    setFormError('');
    setIsModalOpen(true);
  };

  // Mở modal chỉnh sửa
  const openEditModal = (q: QuestionItem) => {
    setEditingQuestion(q);
    const subjId = typeof q.subjectId === 'object' ? q.subjectId._id : q.subjectId;
    setFormSubjectId(subjId);
    setFormContent(q.content);
    setFormType(q.type);
    setFormDifficulty(q.difficulty);
    setFormOptions(q.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect })));
    setFormExplanation(q.explanation || '');
    setFormError('');
    setIsModalOpen(true);
  };

  // Thao tác mảng đáp án động (không mutate trực tiếp state)
  const handleAddOption = () => {
    setFormOptions((prev) => [...prev, { text: '', isCorrect: false }]);
  };

  const handleRemoveOption = (index: number) => {
    if (formOptions.length <= 2) return;
    setFormOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleOptionTextChange = (index: number, value: string) => {
    setFormOptions((prev) =>
      prev.map((opt, idx) => (idx === index ? { ...opt, text: value } : opt))
    );
  };

  const handleToggleCorrect = (index: number) => {
    setFormOptions((prev) =>
      prev.map((opt, idx) => {
        if (formType === 'single') {
          return { ...opt, isCorrect: idx === index };
        }
        return idx === index ? { ...opt, isCorrect: !opt.isCorrect } : opt;
      })
    );
  };

  const handleTypeChange = (newType: 'single' | 'multiple') => {
    setFormType(newType);
    if (newType === 'single') {
      const firstCorrectIdx = formOptions.findIndex((o) => o.isCorrect);
      setFormOptions((prev) =>
        prev.map((opt, idx) => ({
          ...opt,
          isCorrect: idx === (firstCorrectIdx >= 0 ? firstCorrectIdx : 0),
        }))
      );
    }
  };

  // Submit form tạo / sửa câu hỏi
  const handleSaveQuestion = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formSubjectId) return setFormError('Vui lòng chọn môn học.');
    if (!formContent.trim()) return setFormError('Nội dung câu hỏi không được để trống.');
    if (formOptions.length < 2) return setFormError('Câu hỏi phải có ít nhất 2 đáp án.');
    if (formOptions.some((o) => !o.text.trim())) {
      return setFormError('Vui lòng nhập đầy đủ nội dung cho tất cả đáp án.');
    }
    if (!formOptions.some((o) => o.isCorrect)) {
      return setFormError('Vui lòng chọn ít nhất 1 đáp án đúng.');
    }

    setSubmitting(true);
    try {
      const payload = {
        subjectId: formSubjectId,
        content: formContent.trim(),
        type: formType,
        difficulty: formDifficulty,
        options: formOptions.map((o) => ({ text: o.text.trim(), isCorrect: o.isCorrect })),
        explanation: formExplanation.trim() || undefined,
      };

      if (editingQuestion) {
        await questionApi.update(editingQuestion._id, payload);
      } else {
        await questionApi.create(payload);
      }
      setIsModalOpen(false);
      fetchQuestions();
    } catch (err: any) {
      setFormError(err?.message || 'Có lỗi xảy ra khi lưu câu hỏi.');
    } finally {
      setSubmitting(false);
    }
  };

  // Xóa câu hỏi
  const handleDelete = async (id: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa câu hỏi này khỏi ngân hàng đề?')) return;
    try {
      await questionApi.remove(id);
      fetchQuestions();
    } catch (err: any) {
      alert(err?.message || 'Không thể xóa câu hỏi.');
    }
  };

  // Tải file CSV mẫu để Giảng viên dễ test Import
  const handleDownloadSampleCsv = () => {
    const csvContent =
      '\uFEFFcontent,difficulty,optionA,optionB,optionC,optionD,correctAnswers,explanation\n' +
      '"Hook nào trong React dùng để xử lý side-effect?",easy,"useState","useEffect","useMemo","useRef","B","useEffect chạy sau khi render để xử lý side-effect"\n' +
      '"Những phương thức HTTP nào thường dùng trong REST API?",medium,"GET","POST","FETCH","DELETE","A,B,D","FETCH không phải là HTTP method chuẩn"\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'mau_import_cau_hoi.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Submit Import file Excel / CSV
  const handleImportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setImportError('');
    setImportSuccess('');

    if (!importSubjectId) return setImportError('Vui lòng chọn môn học.');
    if (!importFile) return setImportError('Vui lòng chọn file .xlsx, .xls hoặc .csv.');

    setImporting(true);
    try {
      const res = await questionApi.importFile(importSubjectId, importFile);
      setImportSuccess(res.message || 'Import câu hỏi thành công!');
      setImportFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchQuestions();
    } catch (err: any) {
      setImportError(err?.message || 'Import thất bại. Kiểm tra lại định dạng file.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            Ngân hàng câu hỏi
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Quản lý câu hỏi trắc nghiệm theo môn học, độ khó và nhập hàng loạt từ Excel/CSV ({totalItems} câu)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setImportError('');
              setImportSuccess('');
              setImportFile(null);
              setIsImportOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-medium text-sm transition"
          >
            <Upload className="w-4 h-4" />
            Import Excel / CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition"
          >
            <Plus className="w-4 h-4" />
            Thêm câu hỏi
          </button>
        </div>
      </div>

      {/* Bộ lọc tìm kiếm */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm nội dung câu hỏi..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <select
          value={selectedSubject}
          onChange={(e) => {
            setSelectedSubject(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">-- Tất cả môn học --</option>
          {subjects.map((s) => (
            <option key={s._id} value={s._id}>
              {s.code} - {s.name}
            </option>
          ))}
        </select>

        <select
          value={selectedDifficulty}
          onChange={(e) => {
            setSelectedDifficulty(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">-- Tất cả độ khó --</option>
          <option value="easy">Dễ (Easy)</option>
          <option value="medium">Trung bình (Medium)</option>
          <option value="hard">Khó (Hard)</option>
        </select>
      </div>

      {/* Danh sách câu hỏi */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12 text-slate-500 dark:text-slate-400">
            Đang tải danh sách câu hỏi...
          </div>
        ) : questions.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
            Chưa có câu hỏi nào phù hợp. Hãy thêm câu hỏi mới hoặc Import từ file Excel!
          </div>
        ) : (
          questions.map((q, idx) => {
            const subj = typeof q.subjectId === 'object' ? q.subjectId : null;
            const diffBadge = DIFFICULTY_LABELS[q.difficulty] ?? {
              label: q.difficulty || 'Chưa rõ',
              color: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
            };
            return (
              <div
                key={q._id}
                className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                      {subj ? `${subj.code} - ${subj.name}` : 'Môn học'}
                    </span>
                    <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${diffBadge.color}`}>
                      {diffBadge.label}
                    </span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      {q.type === 'multiple' ? 'Nhiều đáp án' : 'Một đáp án'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(q)}
                      className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
                      title="Sửa câu hỏi"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(q._id)}
                      className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
                      title="Xóa câu hỏi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="font-medium text-slate-800 dark:text-white">
                  Câu {(page - 1) * 10 + idx + 1}: {q.content}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => (
                    <div
                      key={opt._id || optIdx}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm border ${opt.isCorrect
                          ? 'border-emerald-500 bg-emerald-50/70 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 font-medium'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                    >
                      <span className="font-semibold">{String.fromCharCode(65 + optIdx)}.</span>
                      <span className="flex-1">{opt.text}</span>
                      {opt.isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Phân trang */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 disabled:opacity-40 dark:text-white"
          >
            Trước
          </button>
          <span className="text-sm text-slate-600 dark:text-slate-300">
            Trang {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 disabled:opacity-40 dark:text-white"
          >
            Sau
          </button>
        </div>
      )}

      {/* Modal Thêm / Sửa câu hỏi */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <h2 className="text-lg font-bold text-slate-800 dark:text-white">
                {editingQuestion ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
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

            <form onSubmit={handleSaveQuestion} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Môn học *
                  </label>
                  <select
                    value={formSubjectId}
                    onChange={(e) => setFormSubjectId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  >
                    <option value="">-- Chọn môn --</option>
                    {subjects.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.code} - {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Độ khó *
                  </label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  >
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Loại câu hỏi
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => handleTypeChange(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                  >
                    <option value="single">Một đáp án đúng</option>
                    <option value="multiple">Nhiều đáp án đúng</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Nội dung câu hỏi *
                </label>
                <textarea
                  rows={3}
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder="Nhập đề bài câu hỏi..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Danh sách đáp án thêm/bớt động */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Các lựa chọn đáp án (tích vào đáp án đúng) *
                  </label>
                  <button
                    type="button"
                    onClick={handleAddOption}
                    className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm đáp án
                  </button>
                </div>

                {formOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type={formType === 'single' ? 'radio' : 'checkbox'}
                      name="correctOption"
                      checked={opt.isCorrect}
                      onChange={() => handleToggleCorrect(idx)}
                      className="w-4 h-4 accent-emerald-600 cursor-pointer"
                      title="Đánh dấu đáp án đúng"
                    />
                    <span className="text-sm font-semibold w-5 text-slate-600 dark:text-slate-300">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                      placeholder={`Nhập đáp án ${String.fromCharCode(65 + idx)}`}
                      className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                    />
                    {formOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(idx)}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                        title="Xóa đáp án này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Giải thích đáp án (tùy chọn)
                </label>
                <input
                  type="text"
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  placeholder="Giải thích ngắn gọn hiển thị sau khi thí sinh nộp bài..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu...' : 'Lưu câu hỏi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Import Excel / CSV */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                Import câu hỏi từ Excel / CSV
              </h2>
              <button
                type="button"
                onClick={() => setIsImportOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
              <p className="font-semibold">Cấu trúc cột chuẩn trong file Excel / CSV:</p>
              <p className="font-mono text-[11px] bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700">
                content | difficulty | optionA | optionB | optionC | optionD | correctAnswers | explanation
              </p>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="text-blue-600 hover:underline font-medium inline-block pt-1"
              >
                Tải xuống file mẫu (.csv) để thử ngay
              </button>
            </div>

            {importError && (
              <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm border border-rose-200">
                {importError}
              </div>
            )}
            {importSuccess && (
              <div className="p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm border border-emerald-200">
                {importSuccess}
              </div>
            )}

            <form onSubmit={handleImportSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Chọn môn học nhập câu hỏi *
                </label>
                <select
                  value={importSubjectId}
                  onChange={(e) => setImportSubjectId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white"
                >
                  <option value="">-- Chọn môn học --</option>
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Chọn file (.xlsx, .xls, .csv) *
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                  className="w-full text-sm text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsImportOpen(false)}
                  className="px-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={importing}
                  className="px-4 py-2 text-sm rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium disabled:opacity-50"
                >
                  {importing ? 'Đang xử lý...' : 'Bắt đầu Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};