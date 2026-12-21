export type UserRole = 'student' | 'lecturer' | 'admin';

export interface User {
  id: string;
  _id?: string;
  fullName: string;
  email: string;
  role: UserRole;
  studentCode?: string;
  isActive?: boolean;
}

export interface Subject {
  _id: string;
  code: string;
  name: string;
  credits: number;
  description?: string;
  isActive: boolean;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: PaginationMeta;
}
