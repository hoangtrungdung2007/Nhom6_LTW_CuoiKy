import type { FC } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import type { UserRole } from '../../types';
import { Spinner } from '../common/Spinner';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) return <Spinner text="Đang xác thực phiên làm việc..." />;
  if (!user) return <Navigate to="/login" replace />;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const defaultPath =
      user.role === 'admin' ? '/admin/users' : user.role === 'lecturer' ? '/lecturer/questions' : '/student/exams';
    return <Navigate to={defaultPath} replace />;
  }

  return <Outlet />;
};
