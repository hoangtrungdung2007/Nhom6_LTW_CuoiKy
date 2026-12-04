import { Request, Response, NextFunction } from 'express';
import { Subject } from '../models/Subject';
import { ApiError } from '../utils/ApiError';
import { sendResponse } from '../utils/ApiResponse';

export const getSubjects = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);
    const search = (req.query.search as string) || '';

    const filter: any = {};
    if (search) {
      filter.$or = [
        { code: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
      ];
    }

    const totalItems = await Subject.countDocuments(filter);
    const subjects = await Subject.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    sendResponse(res, 200, 'Lấy danh sách môn học thành công', subjects, {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    });
  } catch (error) {
    next(error);
  }
};

export const createSubject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, name, credits, description } = req.body;
    const subject = await Subject.create({ code, name, credits, description });
    sendResponse(res, 201, 'Thêm môn học thành công', subject);
  } catch (error) {
    next(error);
  }
};

export const updateSubject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const subject = await Subject.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!subject) throw new ApiError(404, 'Không tìm thấy môn học.');
    sendResponse(res, 200, 'Cập nhật môn học thành công', subject);
  } catch (error) {
    next(error);
  }
};

export const deleteSubject = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const subject = await Subject.findByIdAndDelete(id);
    if (!subject) throw new ApiError(404, 'Không tìm thấy môn học.');
    sendResponse(res, 200, 'Xóa môn học thành công', null);
  } catch (error) {
    next(error);
  }
};
