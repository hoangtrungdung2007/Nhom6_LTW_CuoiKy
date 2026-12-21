import type { SubmissionAnswerDetail } from '../../types/result';

interface AnswerReviewCardProps {
  answer: SubmissionAnswerDetail;
  index: number;
}

export default function AnswerReviewCard({ answer, index }: AnswerReviewCardProps) {
  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 transition-colors bg-white dark:bg-gray-800 ${
        answer.isCorrect
          ? 'border-emerald-200 dark:border-emerald-800'
          : 'border-rose-200 dark:border-rose-800'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900 dark:text-white">
            Câu {index + 1}
          </span>
          <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
            {answer.type === 'multiple' ? 'Nhiều đáp án' : 'Một đáp án'}
          </span>
        </div>

        <span
          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
            answer.isCorrect
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
              : 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
          }`}
        >
          {answer.isCorrect ? 'Trả lời đúng' : 'Trả lời sai'}
        </span>
      </div>

      <p className="text-sm sm:text-base text-gray-800 dark:text-gray-100 font-medium mb-4">
        {answer.content}
      </p>

      <div className="space-y-2">
        {answer.options.map((option) => {
          const isSelected = answer.selectedOptionIds.includes(option._id);
          const isCorrectOption = Boolean(option.isCorrect);

          let optionStyle =
            'border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-300';
          let badgeText = '';

          if (isCorrectOption && isSelected) {
            optionStyle =
              'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200';
            badgeText = 'Bạn chọn (Đúng)';
          } else if (isCorrectOption) {
            optionStyle =
              'border-emerald-400 bg-emerald-50/70 text-emerald-900 dark:border-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-200';
            badgeText = 'Đáp án đúng';
          } else if (isSelected) {
            optionStyle =
              'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-200';
            badgeText = 'Bạn chọn (Sai)';
          }

          return (
            <div
              key={option._id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 rounded-lg border px-3.5 py-2.5 text-sm ${optionStyle}`}
            >
              <span>{option.text}</span>
              {badgeText && (
                <span className="text-xs font-semibold shrink-0">{badgeText}</span>
              )}
            </div>
          );
        })}
      </div>

      {answer.explanation && (
        <div className="mt-4 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 p-3 text-xs sm:text-sm text-blue-900 dark:text-blue-200">
          <span className="font-semibold">Giải thích: </span>
          {answer.explanation}
        </div>
      )}
    </div>
  );
}