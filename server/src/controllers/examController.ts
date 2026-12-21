import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Exam } from '../models/Exam';
import { Question } from '../models/Question';
import { Subject } from '../models/Subject';
import { ApiError } from '../utils/ApiError';
import { AuthRequest } from '../middlewares/authMiddleware';

// [GET] /api/exams - Danh sách đề thi (lọc theo môn, tìm kiếm, phân trang)
export const getExams = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const { search, subjectId } = req.query;
    const filter: Record<string, any> = {};

    if (search && typeof search === 'string') {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { examCode: { $regex: search.trim(), $options: 'i' } },
      ];
    }
    if (subjectId && typeof subjectId === 'string') {
      filter.subjectId = subjectId;
    }

    // Thí sinh chỉ thấy các đề đã publish
    if (req.user?.role === 'student') {
      filter.isPublished = true;
    }

    const [exams, totalItems] = await Promise.all([
      Exam.find(filter)
        .populate('subjectId', 'code name')
        .populate('createdBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Exam.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: 'Lấy danh sách đề thi thành công',
      data: exams,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// [GET] /api/exams/:id - Chi tiết đề thi (Giảng viên/Admin xem kèm câu hỏi & đáp án)
export const getExamById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const exam = await Exam.findById(req.params.id)
      .populate('subjectId', 'code name')
      .populate('createdBy', 'fullName email')
      .populate('questionIds');

    if (!exam) {
      throw new ApiError(404, 'Không tìm thấy đề thi');
    }

    // Không trả đáp án đúng nếu người gọi là thí sinh
    if (req.user?.role === 'student') {
      const sanitizedQuestions = (exam.questionIds as any[]).map((q) => ({
        _id: q._id,
        content: q.content,
        type: q.type,
        difficulty: q.difficulty,
        options: q.options.map((o: any) => ({ _id: o._id, text: o.text })),
      }));
      return res.status(200).json({
        success: true,
        message: 'Lấy thông tin đề thi thành công',
        data: { ...exam.toObject(), questionIds: sanitizedQuestions },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Lấy chi tiết đề thi thành công',
      data: exam,
    });
  } catch (error) {
    next(error);
  }
};

// [POST] /api/exams - Tạo đề thi (Chế độ thủ công hoặc Bốc ngẫu nhiên $sample theo độ khó)
export const createExam = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const {
      title,
      examCode,
      description,
      subjectId,
      duration,
      openTime,
      closeTime,
      maxAttempts,
      mode, // 'manual' | 'random'
      questionIds, // dùng khi mode === 'manual'
      randomConfig, // { easy: number, medium: number, hard: number } dùng khi mode === 'random'
    } = req.body;

    const subjectExists = await Subject.findById(subjectId);
    if (!subjectExists) {
      throw new ApiError(404, 'Môn học không tồn tại');
    }

    let finalQuestionIds: mongoose.Types.ObjectId[] = [];

    if (mode === 'random') {
      const easyCount = Number(randomConfig?.easy) || 0;
      const mediumCount = Number(randomConfig?.medium) || 0;
      const hardCount = Number(randomConfig?.hard) || 0;

      if (easyCount + mediumCount + hardCount <= 0) {
        throw new ApiError(400, 'Tổng số câu hỏi bốc ngẫu nhiên phải lớn hơn 0');
      }

      const subjectObjId = new mongoose.Types.ObjectId(subjectId);

      const pickRandom = async (difficulty: 'easy' | 'medium' | 'hard', count: number) => {
        if (count <= 0) return [];
        const available = await Question.countDocuments({ subjectId: subjectObjId, difficulty });
        if (available < count) {
          throw new ApiError(
            400,
            `Ngân hàng câu hỏi độ khó '${difficulty}' chỉ có ${available} câu (yêu cầu ${count} câu)`
          );
        }
        const sampled = await Question.aggregate([
          { $match: { subjectId: subjectObjId, difficulty } },
          { $sample: { size: count } },
          { $project: { _id: 1 } },
        ]);
        return sampled.map((item) => item._id);
      };

      const [easyIds, mediumIds, hardIds] = await Promise.all([
        pickRandom('easy', easyCount),
        pickRandom('medium', mediumCount),
        pickRandom('hard', hardCount),
      ]);

      finalQuestionIds = [...easyIds, ...mediumIds, ...hardIds];
    } else {
      if (!Array.isArray(questionIds) || questionIds.length === 0) {
        throw new ApiError(400, 'Đề thi phải có ít nhất 1 câu hỏi');
      }
      finalQuestionIds = questionIds;
    }

    const exam = await Exam.create({
      title,
      examCode,
      description,
      subjectId,
      createdBy: req.user!.id,
      questionIds: finalQuestionIds,
      duration,
      openTime,
      closeTime,
      maxAttempts: maxAttempts || 1,
    });

    res.status(201).json({
      success: true,
      message: 'Tạo đề thi thành công',
      data: exam,
    });
  } catch (error) {
    next(error);
  }
};

// [PUT] /api/exams/:id - Cập nhật đề thi
export const updateExam = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      throw new ApiError(404, 'Không tìm thấy đề thi');
    }

    if (req.user!.role !== 'admin' && exam.createdBy.toString() !== req.user!.id) {
      throw new ApiError(403, 'Bạn chỉ có thể chỉnh sửa đề thi do mình tạo');
    }

    Object.assign(exam, req.body);
    await exam.save();

    res.status(200).json({
      success: true,
      message: 'Cập nhật đề thi thành công',
      data: exam,
    });
  } catch (error) {
    next(error);
  }
};

// [DELETE] /api/exams/:id - Xóa đề thi
export const deleteExam = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      throw new ApiError(404, 'Không tìm thấy đề thi');
    }

    if (req.user!.role !== 'admin' && exam.createdBy.toString() !== req.user!.id) {
      throw new ApiError(403, 'Bạn chỉ có thể xóa đề thi do mình tạo');
    }

    await exam.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Xóa đề thi thành công',
      data: null,
    });
  } catch (error) {
    next(error);
  }
};