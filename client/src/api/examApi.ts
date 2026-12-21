import axiosClient from './axiosClient';
import type { ApiResponse } from '../types';
import type { QuestionItem } from './questionApi';

export interface ExamItem {
  _id: string;
  title: string;
  examCode: string;
  description?: string;
  subjectId: { _id: string; code: string; name: string } | string;
  questionIds: string[] | QuestionItem[];
  duration: number;
  openTime: string;
  closeTime: string;
  maxAttempts: number;
  isPublished: boolean;
  createdAt?: string;
}

export interface CreateExamPayload {
  title: string;
  examCode: string;
  description?: string;
  subjectId: string;
  duration: number;
  openTime: string;
  closeTime: string;
  maxAttempts: number;
  mode: 'manual' | 'random';
  questionIds?: string[];
  randomConfig?: {
    easy: number;
    medium: number;
    hard: number;
  };
}

export const examApi = {
  getAll: (params?: Record<string, any>) =>
    axiosClient.get('/exams', { params }) as unknown as Promise<ApiResponse<ExamItem[]>>,

  getById: (id: string) =>
    axiosClient.get(`/exams/${id}`) as unknown as Promise<ApiResponse<ExamItem>>,

  create: (data: CreateExamPayload) =>
    axiosClient.post('/exams', data) as unknown as Promise<ApiResponse<ExamItem>>,

  remove: (id: string) =>
    axiosClient.delete(`/exams/${id}`) as unknown as Promise<ApiResponse<null>>,
};