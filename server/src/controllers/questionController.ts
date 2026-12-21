import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import * as XLSX from 'xlsx';
import { Question, IOption } from '../models/Question';
import { Subject } from '../models/Subject';
import { ApiError } from '../utils/ApiError';
import { AuthRequest } from '../middlewares/authMiddleware';

// [GET] /api/questions - Lấy danh sách câu hỏi có lọc & phân trang
export const getQuestions = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const { search, subjectId, difficulty, type } = req.query;
    const filter: Record<string, any> = {};

    if (search && typeof search === 'string') {
      filter.content = { $regex: search.trim(), $options: 'i' };
    }
    if (subjectId && typeof subjectId === 'string') {
      filter.subjectId = subjectId;
    }
    if (difficulty && typeof difficulty === 'string') {
      // Hỗ trợ lọc nhiều độ khó ngăn cách bằng dấu phẩy (VD: easy,medium) bằng $in
      filter.difficulty = { $in: difficulty.split(',') };
    }
    if (type && typeof type === 'string') {
      filter.type = type;
    }

    const [questions, totalItems] = await Promise.all([
      Question.find(filter)
        .populate('subjectId', 'code name')
        .populate('createdBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Question.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: 'Lấy danh sách câu hỏi thành công',
      data: questions,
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

// [GET] /api/questions/:id
export const getQuestionById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const question = await Question.findById(req.params.id)
      .populate('subjectId', 'code name')
      .populate('createdBy', 'fullName email');

    if (!question) {
      throw new ApiError(404, 'Không tìm thấy câu hỏi');
    }

    res.status(200).json({
      success: true,
      message: 'Lấy chi tiết câu hỏi thành công',
      data: question,
    });
  } catch (error) {
    next(error);
  }
};

// [POST] /api/questions - Tạo câu hỏi mới
export const createQuestion = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { content, type, difficulty, options, explanation, subjectId } = req.body;

    const subjectExists = await Subject.findById(subjectId);
    if (!subjectExists) {
      throw new ApiError(404, 'Môn học không tồn tại');
    }

    const correctCount = Array.isArray(options)
      ? options.filter((o: IOption) => o.isCorrect).length
      : 0;
    const resolvedType = type || (correctCount > 1 ? 'multiple' : 'single');

    if (resolvedType === 'single' && correctCount > 1) {
      throw new ApiError(400, 'Câu hỏi một đáp án chỉ được chọn tối đa 1 đáp án đúng');
    }

    const question = await Question.create({
      content,
      type: resolvedType,
      difficulty,
      options,
      explanation,
      subjectId,
      createdBy: req.user!.id,
    });

    res.status(201).json({
      success: true,
      message: 'Tạo câu hỏi thành công',
      data: question,
    });
  } catch (error) {
    next(error);
  }
};

// [PUT] /api/questions/:id - Cập nhật câu hỏi
export const updateQuestion = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      throw new ApiError(404, 'Không tìm thấy câu hỏi');
    }

    // Chỉ người tạo hoặc admin mới được sửa
    if (req.user!.role !== 'admin' && question.createdBy?.toString() !== req.user!.id) {
      throw new ApiError(403, 'Bạn chỉ có thể chỉnh sửa câu hỏi do mình tạo');
    }

    const { content, type, difficulty, options, explanation, subjectId } = req.body;
    if (options) {
      const correctCount = options.filter((o: IOption) => o.isCorrect).length;
      const targetType = type || question.type;
      if (targetType === 'single' && correctCount > 1) {
        throw new ApiError(400, 'Câu hỏi một đáp án chỉ được chọn tối đa 1 đáp án đúng');
      }
    }

    Object.assign(question, {
      ...(content !== undefined && { content }),
      ...(type !== undefined && { type }),
      ...(difficulty !== undefined && { difficulty }),
      ...(options !== undefined && { options }),
      ...(explanation !== undefined && { explanation }),
      ...(subjectId !== undefined && { subjectId }),
    });

    await question.save();

    res.status(200).json({
      success: true,
      message: 'Cập nhật câu hỏi thành công',
      data: question,
    });
  } catch (error) {
    next(error);
  }
};

// [DELETE] /api/questions/:id - Xóa câu hỏi
export const deleteQuestion = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      throw new ApiError(404, 'Không tìm thấy câu hỏi');
    }

    if (req.user!.role !== 'admin' && question.createdBy?.toString() !== req.user!.id) {
      throw new ApiError(403, 'Bạn chỉ có thể xóa câu hỏi do mình tạo');
    }

    await question.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Xóa câu hỏi thành công',
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

// [POST] /api/questions/import - Import câu hỏi từ file Excel/CSV
// Cột mẫu trong file: content | difficulty | optionA | optionB | optionC | optionD | correctAnswers (VD: A hoặc A,C) | explanation
export const importQuestions = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { subjectId } = req.body;
    if (!subjectId || !mongoose.Types.ObjectId.isValid(subjectId)) {
      throw new ApiError(400, 'Vui lòng chọn môn học hợp lệ trước khi import');
    }
    if (!req.file) {
      throw new ApiError(400, 'Vui lòng tải lên file Excel (.xlsx, .xls) hoặc .csv');
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(workbook.Sheets[sheetName]);

    if (!rows.length) {
      throw new ApiError(400, 'File không có dữ liệu câu hỏi');
    }

    const questionsToInsert = rows.map((row, index) => {
      const rowNum = index + 2;
      const content = String(row.content || row['Câu hỏi'] || '').trim();
      const rawDiff = String(row.difficulty || row['Độ khó'] || 'medium').toLowerCase().trim();
      const difficulty = ['easy', 'medium', 'hard'].includes(rawDiff) ? rawDiff : 'medium';

      const correctLetters = String(row.correctAnswers || row['Đáp án đúng'] || '')
        .toUpperCase()
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const rawOptions = [
        { key: 'A', text: row.optionA ?? row['Đáp án A'] },
        { key: 'B', text: row.optionB ?? row['Đáp án B'] },
        { key: 'C', text: row.optionC ?? row['Đáp án C'] },
        { key: 'D', text: row.optionD ?? row['Đáp án D'] },
      ].filter((item) => item.text !== undefined && String(item.text).trim() !== '');

      if (!content || rawOptions.length < 2 || correctLetters.length === 0) {
        throw new ApiError(400, `Dòng ${rowNum} thiếu nội dung câu hỏi, đáp án hoặc đáp án đúng`);
      }

      const options: IOption[] = rawOptions.map((item) => ({
        text: String(item.text).trim(),
        isCorrect: correctLetters.includes(item.key),
      }));

      if (!options.some((o) => o.isCorrect)) {
        throw new ApiError(400, `Dòng ${rowNum} có ký tự đáp án đúng không khớp (chỉ nhận A, B, C, D)`);
      }

      return {
        content,
        type: correctLetters.length > 1 ? 'multiple' : 'single',
        difficulty,
        options,
        explanation: row.explanation ? String(row.explanation).trim() : undefined,
        subjectId,
        createdBy: req.user!.id,
      };
    });

    const created = await Question.insertMany(questionsToInsert);

    res.status(201).json({
      success: true,
      message: `Import thành công ${created.length} câu hỏi`,
      data: created,
    });
  } catch (error) {
    next(error);
  }
};