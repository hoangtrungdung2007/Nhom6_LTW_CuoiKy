import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface SanitizedOption {
  _id: string;
  text: string;
}

export interface SanitizedQuestion {
  _id: string;
  content: string;
  type: 'single' | 'multiple';
  options: SanitizedOption[];
}

export interface ExamAttemptState {
  attemptId: string | null;
  examTitle: string;
  examCode: string;
  expiresAt: string | null;
  questions: SanitizedQuestion[];
  currentQuestionIndex: number;
  answers: Record<string, string[]>; // questionId -> danh sách optionId đã chọn
  flaggedQuestions: string[]; // Danh sách questionId được đánh dấu xem lại
  tabSwitchCount: number;
}

const initialState: ExamAttemptState = {
  attemptId: null,
  examTitle: '',
  examCode: '',
  expiresAt: null,
  questions: [],
  currentQuestionIndex: 0,
  answers: {},
  flaggedQuestions: [],
  tabSwitchCount: 0,
};

const examSlice = createSlice({
  name: 'exam',
  initialState,
  reducers: {
    initAttempt: (
      state,
      action: PayloadAction<{
        attemptId: string;
        examTitle: string;
        examCode: string;
        expiresAt: string;
        questions: SanitizedQuestion[];
        restoredAnswers?: Record<string, string[]>;
        restoredFlags?: string[];
        restoredTabCount?: number;
      }>
    ) => {
      const {
        attemptId,
        examTitle,
        examCode,
        expiresAt,
        questions,
        restoredAnswers,
        restoredFlags,
        restoredTabCount,
      } = action.payload;
      state.attemptId = attemptId;
      state.examTitle = examTitle;
      state.examCode = examCode;
      state.expiresAt = expiresAt;
      state.questions = questions;
      state.currentQuestionIndex = 0;
      state.answers = restoredAnswers || {};
      state.flaggedQuestions = restoredFlags || [];
      state.tabSwitchCount = restoredTabCount || 0;
    },
    selectOption: (
      state,
      action: PayloadAction<{
        questionId: string;
        optionId: string;
        questionType: 'single' | 'multiple';
      }>
    ) => {
      const { questionId, optionId, questionType } = action.payload;
      if (questionType === 'single') {
        state.answers = {
          ...state.answers,
          [questionId]: [optionId],
        };
      } else {
        const currentList = state.answers[questionId] || [];
        const exists = currentList.includes(optionId);
        const updatedList = exists
          ? currentList.filter((id) => id !== optionId)
          : [...currentList, optionId];
        state.answers = {
          ...state.answers,
          [questionId]: updatedList,
        };
      }
    },
    toggleFlagQuestion: (state, action: PayloadAction<string>) => {
      const questionId = action.payload;
      const isFlagged = state.flaggedQuestions.includes(questionId);
      state.flaggedQuestions = isFlagged
        ? state.flaggedQuestions.filter((id) => id !== questionId)
        : [...state.flaggedQuestions, questionId];
    },
    setCurrentQuestionIndex: (state, action: PayloadAction<number>) => {
      state.currentQuestionIndex = action.payload;
    },
    incrementTabSwitch: (state) => {
      state.tabSwitchCount += 1;
    },
    resetExamState: () => initialState,
  },
});

export const {
  initAttempt,
  selectOption,
  toggleFlagQuestion,
  setCurrentQuestionIndex,
  incrementTabSwitch,
  resetExamState,
} = examSlice.actions;

export default examSlice.reducer;