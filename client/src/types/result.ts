export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: PaginationMeta;
}

export interface QuestionOption {
  _id: string;
  text: string;
  isCorrect?: boolean; // Chỉ trả về khi submission.status === 'submitted'
}

export interface SubmissionAnswerDetail {
  questionId: string;
  content: string;
  type: 'single' | 'multiple';
  options: QuestionOption[];
  selectedOptionIds: string[];
  isCorrect: boolean;
  explanation?: string;
}

export interface SubmissionResultDetail {
  _id: string;
  examId: string;
  examCode: string;
  examTitle: string;
  subjectName: string;
  studentName: string;
  studentCode: string;
  score: number; // Thang điểm 10
  totalCorrect: number;
  totalQuestions: number;
  startedAt: string;
  submittedAt: string;
  durationSeconds: number;
  tabSwitchCount: number;
  status: 'in_progress' | 'submitted';
  answers: SubmissionAnswerDetail[];
}

export interface ExamHistoryItem {
  _id: string;
  examId: string;
  examCode: string;
  examTitle: string;
  subjectName: string;
  score: number;
  totalCorrect: number;
  totalQuestions: number;
  submittedAt: string;
  tabSwitchCount: number;
  status: 'in_progress' | 'submitted';
}

export interface ScoreDistributionBin {
  range: string; // Ví dụ: "0 - 2", "2 - 4", "4 - 6", "6 - 8", "8 - 10"
  count: number;
}

export interface ScoreboardRow {
  _id: string;
  studentCode: string;
  studentName: string;
  score: number;
  totalCorrect: number;
  totalQuestions: number;
  submittedAt: string;
  durationSeconds: number;
  tabSwitchCount: number;
}

export interface ExamStatsData {
  examId: string;
  examCode: string;
  examTitle: string;
  subjectName: string;
  totalSubmissions: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  distribution: ScoreDistributionBin[];
}