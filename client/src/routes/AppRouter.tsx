import type { FC } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '../components/guards/ProtectedRoute';
import { MainLayout } from '../layouts/MainLayout';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ProfilePage } from '../pages/auth/ProfilePage';
import { UserManagementPage } from '../pages/admin/UserManagementPage';
import { SubjectManagementPage } from '../pages/admin/SubjectManagementPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ExamLobbyPage } from '../pages/student/ExamLobbyPage';
import { ExamRoomPage } from '../pages/student/ExamRoomPage';

export const AppRouter: FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/profile" replace />} />
            <Route path="/profile" element={<ProfilePage />} />

            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin/users" element={<UserManagementPage />} />
              <Route path="/admin/subjects" element={<SubjectManagementPage />} />
            </Route>

            {/* Placeholder cho các thành viên khác ghép route */}
            <Route element={<ProtectedRoute allowedRoles={['lecturer']} />}>
              <Route path="/lecturer/questions" element={<div className="dark:text-white">Module Ngân hàng câu hỏi (Tiến Dũng)</div>} />
              <Route path="/lecturer/exams" element={<div className="dark:text-white">Module Tạo đề thi (Tiến Dũng)</div>} />
              <Route path="/lecturer/stats" element={<div className="dark:text-white">Module Thống kê phổ điểm (Việt Hưng)</div>} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['student']} />}>
              <Route path="/student/exams" element={<ExamLobbyPage />} />
              <Route path="/student/exam-room/:code" element={<ExamRoomPage />} />
              <Route path="/student/history" element={<div className="dark:text-white">Module Lịch sử thi (Việt Hưng)</div>} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
};