import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { sendResponse } from '../utils/ApiResponse';
import { AuthRequest } from '../middlewares/authMiddleware';

const signToken = (id: string, role: string) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET as string, {
    expiresIn: (process.env.JWT_EXPIRES_IN || '1d') as jwt.SignOptions['expiresIn'],
  });
};

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fullName, email, password, studentCode } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) throw new ApiError(400, 'Email đã được sử dụng.');

    const user = await User.create({
      fullName,
      email,
      password,
      studentCode,
      role: 'student',
    });

    const token = signToken(user._id.toString(), user.role);
    sendResponse(res, 201, 'Đăng ký tài khoản thành công', {
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        studentCode: user.studentCode,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new ApiError(400, 'Vui lòng nhập đầy đủ email và mật khẩu.');

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      throw new ApiError(401, 'Email hoặc mật khẩu không chính xác.');
    }
    if (!user.isActive) {
      throw new ApiError(403, 'Tài khoản đã bị khóa. Liên hệ Admin để được hỗ trợ.');
    }

    const token = signToken(user._id.toString(), user.role);
    sendResponse(res, 200, 'Đăng nhập thành công', {
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        studentCode: user.studentCode,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.user?.id);
    if (!user) throw new ApiError(404, 'Không tìm thấy người dùng.');
    sendResponse(res, 200, 'Lấy thông tin hồ sơ thành công', user);
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { fullName, studentCode } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user?.id,
      { fullName, studentCode },
      { new: true, runValidators: true }
    );
    sendResponse(res, 200, 'Cập nhật hồ sơ thành công', user);
  } catch (error) {
    next(error);
  }
};
