import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/ApiError';
import { User, UserRole } from '../models/User';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: UserRole;
  };
}

export const verifyToken = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Không tìm thấy token xác thực. Vui lòng đăng nhập.');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
      id: string;
      role: UserRole;
    };

    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      throw new ApiError(401, 'Tài khoản không còn tồn tại.');
    }
    if (!currentUser.isActive) {
      throw new ApiError(403, 'Tài khoản của bạn đã bị khóa bởi Quản trị viên.');
    }

    req.user = { id: currentUser._id.toString(), role: currentUser.role };
    next();
  } catch (error: any) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Phiên đăng nhập hết hạn hoặc token không hợp lệ.'));
    }
    next(error);
  }
};

export const checkRole = (...allowedRoles: UserRole[]) => {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'Bạn không có quyền thực hiện thao tác này.'));
    }
    next();
  };
};
