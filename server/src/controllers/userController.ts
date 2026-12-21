import { Response, NextFunction } from 'express';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { sendResponse } from '../utils/ApiResponse';
import { AuthRequest } from '../middlewares/authMiddleware';

export const getAllUsers = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);
    const search = (req.query.search as string) || '';
    const role = req.query.role as string;

    const filter: any = {};
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { studentCode: { $regex: search, $options: 'i' } },
      ];
    }
    if (role && ['student', 'lecturer', 'admin'].includes(role)) {
      filter.role = role;
    }

    const totalItems = await User.countDocuments(filter);
    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    sendResponse(res, 200, 'Lấy danh sách tài khoản thành công', users, {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    });
  } catch (error) {
    next(error);
  }
};

export const toggleUserStatus = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    if (id === req.user?.id) {
      throw new ApiError(400, 'Không thể tự khóa tài khoản Admin đang đăng nhập.');
    }

    const user = await User.findById(id);
    if (!user) throw new ApiError(404, 'Không tìm thấy người dùng.');

    user.isActive = !user.isActive;
    await user.save();

    sendResponse(
      res,
      200,
      user.isActive ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản',
      user
    );
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const { role } = req.body;

    if (!['student', 'lecturer', 'admin'].includes(role)) {
      throw new ApiError(400, 'Vai trò không hợp lệ.');
    }
    if (id === req.user?.id) {
      throw new ApiError(400, 'Không thể tự thay đổi quyền của chính mình.');
    }

    const user = await User.findByIdAndUpdate(id, { role }, { new: true });
    if (!user) throw new ApiError(404, 'Không tìm thấy người dùng.');

    sendResponse(res, 200, 'Cập nhật phân quyền thành công', user);
  } catch (error) {
    next(error);
  }
};
