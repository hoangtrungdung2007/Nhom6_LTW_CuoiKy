import axiosClient from './axiosClient';
import type { ApiResponse } from '../types';

export interface QuestionOption {
  _id?: string;
  text: string;
  isCorrect: boolean;
}

export interface QuestionItem {
  _id: string;
  content: string;
  type: 'single' | 'multiple';
  difficulty: 'easy' | 'medium' | 'hard';
  options: QuestionOption[];
  explanation?: string;
  subjectId: { _id: string; code: string; name: string } | string;
  createdBy?: { _id: string; fullName: string; email: string };
  createdAt?: string;
}

export interface QuestionPayload {
  content: string;
  type: 'single' | 'multiple';
  difficulty: 'easy' | 'medium' | 'hard';
  options: QuestionOption[];
  explanation?: string;
  subjectId: string;
}

export const questionApi = {
  getAll: (params?: Record<string, any>) =>
    axiosClient.get('/questions', { params }) as unknown as Promise<ApiResponse<QuestionItem[]>>,

  getById: (id: string) =>
    axiosClient.get(`/questions/${id}`) as unknown as Promise<ApiResponse<QuestionItem>>,

  create: (data: QuestionPayload) =>
    axiosClient.post('/questions', data) as unknown as Promise<ApiResponse<QuestionItem>>,

  update: (id: string, data: Partial<QuestionPayload>) =>
    axiosClient.put(`/questions/${id}`, data) as unknown as Promise<ApiResponse<QuestionItem>>,

  remove: (id: string) =>
    axiosClient.delete(`/questions/${id}`) as unknown as Promise<ApiResponse<null>>,

  importFile: (subjectId: string, file: File) => {
    const formData = new FormData();
    formData.append('subjectId', subjectId);
    formData.append('file', file);
    return axiosClient.post('/questions/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }) as unknown as Promise<ApiResponse<QuestionItem[]>>;
  },
};