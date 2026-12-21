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

const handleDuplicateKeyError = (error: unknown) => {
  const err = error as {
    code?: number;
    keyPattern?: Record<string, unknown>;
    keyValue?: Record<string, unknown>;
  };
  if (err?.code === 11000) {
    const dupField = Object.keys(err.keyPattern || err.keyValue || {})[0];
    if (dupField === 'studentCode') {
      return new ApiError(409, 'Mã sinh viên đã được sử dụng.');
    }
    if (dupField === 'email') {
      return new ApiError(409, 'Email đã được sử dụng.');
    }
    return new ApiError(409, 'Thông tin tài khoản đã tồn tại.');
  }
  return error;
};

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fullName, email, password, studentCode } = req.body;
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedStudentCode =
      typeof studentCode === 'string' && studentCode.trim()
        ? studentCode.trim().toUpperCase()
        : undefined;

    if (!normalizedEmail) throw new ApiError(400, 'Vui lòng nhập email.');

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) throw new ApiError(409, 'Email đã được sử dụng.');

    if (normalizedStudentCode) {
      const existingCode = await User.findOne({ studentCode: normalizedStudentCode });
      if (existingCode) {
        throw new ApiError(409, `Mã sinh viên ${normalizedStudentCode} đã được sử dụng.`);
      }
    }

    const user = await User.create({
      fullName,
      email: normalizedEmail,
      password,
      ...(normalizedStudentCode ? { studentCode: normalizedStudentCode } : {}),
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
    next(handleDuplicateKeyError(error));
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || !password) {
      throw new ApiError(400, 'Vui lòng nhập đầy đủ email và mật khẩu.');
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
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
    const userId = req.user?.id;
    if (!userId) throw new ApiError(401, 'Vui lòng đăng nhập.');

    const { fullName, studentCode } = req.body;
    const setFields: { fullName?: string; studentCode?: string } = {};
    const unsetFields: { studentCode?: 1 } = {};

    if (fullName !== undefined) {
      if (typeof fullName !== 'string' || !fullName.trim()) {
        throw new ApiError(400, 'Vui lòng nhập họ tên.');
      }
      setFields.fullName = fullName.trim();
    }

    if (studentCode !== undefined) {
      const cleanedCode =
        typeof studentCode === 'string' ? studentCode.trim().toUpperCase() : '';

      if (cleanedCode) {
        const existingCode = await User.findOne({
          studentCode: cleanedCode,
          _id: { $ne: userId },
        });
        if (existingCode) {
          throw new ApiError(409, `Mã sinh viên ${cleanedCode} đã được sử dụng.`);
        }
        setFields.studentCode = cleanedCode;
      } else {
        unsetFields.studentCode = 1;
      }
    }

    const updateQuery: {
      $set?: { fullName?: string; studentCode?: string };
      $unset?: { studentCode?: 1 };
    } = {};
    if (Object.keys(setFields).length > 0) updateQuery.$set = setFields;
    if (Object.keys(unsetFields).length > 0) updateQuery.$unset = unsetFields;

    if (Object.keys(updateQuery).length === 0) {
      const currentUser = await User.findById(userId);
      if (!currentUser) throw new ApiError(404, 'Không tìm thấy người dùng.');
      return sendResponse(res, 200, 'Cập nhật hồ sơ thành công', currentUser);
    }

    const user = await User.findByIdAndUpdate(userId, updateQuery, {
      new: true,
      runValidators: true,
    });
    if (!user) throw new ApiError(404, 'Không tìm thấy người dùng.');

    sendResponse(res, 200, 'Cập nhật hồ sơ thành công', user);
  } catch (error) {
    next(handleDuplicateKeyError(error));
  }
};