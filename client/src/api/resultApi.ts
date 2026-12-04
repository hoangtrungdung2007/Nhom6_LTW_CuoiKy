import axiosClient from './axiosClient';
import type {
  ApiResponse,
  ExamHistoryItem,
  ExamStatsData,
  ScoreboardRow,
  SubmissionResultDetail,
} from '../types/result';

export interface HistoryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  subject?: string;
  sortBy?: 'newest' | 'highest' | 'lowest';
}

export interface ScoreboardQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortField?: 'score_desc' | 'score_asc' | 'time_desc';
}

export interface ExamOptionItem {
  _id: string;
  code: string;
  title: string;
}

const resultApi = {
  getStudentHistory(params: HistoryQueryParams): Promise<ApiResponse<ExamHistoryItem[]>> {
    return axiosClient.get('/results/history', { params });
  },

  getSubmissionDetail(id: string): Promise<ApiResponse<SubmissionResultDetail>> {
    return axiosClient.get(`/results/${id}`);
  },

  getExamStats(examId: string): Promise<ApiResponse<ExamStatsData>> {
    return axiosClient.get(`/results/stats/${examId}`);
  },

  getExamScoreboard(
    examId: string,
    params: ScoreboardQueryParams
  ): Promise<ApiResponse<ScoreboardRow[]>> {
    return axiosClient.get(`/results/scoreboard/${examId}`, { params });
  },

  getExamsList(): Promise<ApiResponse<ExamOptionItem[]>> {
    return axiosClient.get('/exams', { params: { limit: 100 } });
  },
};

export default resultApi;