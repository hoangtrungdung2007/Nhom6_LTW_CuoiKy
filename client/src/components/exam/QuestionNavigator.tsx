import type { FC } from 'react';
import { Flag } from 'lucide-react';
import type { SanitizedQuestion } from '../../store/examSlice';

interface QuestionNavigatorProps {
  questions: SanitizedQuestion[];
  currentIndex: number;
  answers: Record<string, string[]>;
  flaggedQuestions: string[];
  onSelectQuestion: (index: number) => void;
}

export const QuestionNavigator: FC<QuestionNavigatorProps> = ({
  questions,
  currentIndex,
  answers,
  flaggedQuestions,
  onSelectQuestion,
}) => {
  return (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="font-semibold text-gray-800 dark:text-white mb-3 text-sm uppercase tracking-wide">
        Danh sách câu hỏi
      </h3>

      <div className="grid grid-cols-5 gap-2 mb-4">
        {questions.map((q, index) => {
          const isAnswered = (answers[q._id]?.length || 0) > 0;
          const isFlagged = flaggedQuestions.includes(q._id);
          const isCurrent = index === currentIndex;

          let btnStyle =
            'bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600';

          if (isFlagged) {
            btnStyle =
              'bg-amber-100 text-amber-800 border-amber-400 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-600';
          } else if (isAnswered) {
            btnStyle =
              'bg-emerald-100 text-emerald-800 border-emerald-400 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-600';
          }

          return (
            <button
              key={q._id}
              type="button"
              onClick={() => onSelectQuestion(index)}
              className={`relative h-10 rounded-lg font-medium text-sm border transition flex items-center justify-center ${btnStyle} ${
                isCurrent ? 'ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-gray-800' : ''
              }`}
            >
              {index + 1}
              {isFlagged && (
                <Flag className="w-3 h-3 text-amber-600 dark:text-amber-400 absolute top-0.5 right-0.5 fill-current" />
              )}
            </button>
          );
        })}
      </div>

      {/* Chú thích 3 trạng thái */}
      <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300 border-t border-gray-200 dark:border-gray-700 pt-3">
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-emerald-100 border border-emerald-400 inline-block" />
          <span>Đã làm</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-amber-100 border border-amber-400 inline-block" />
          <span>Đánh dấu xem lại</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded bg-gray-100 border border-gray-300 inline-block" />
          <span>Chưa làm</span>
        </div>
      </div>
    </div>
  );
};