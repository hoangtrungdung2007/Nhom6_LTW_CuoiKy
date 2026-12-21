import { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middlewares/authMiddleware';
import { Submission } from '../models/Submission';
import { ApiError } from '../utils/ApiError';

const calcDurationSeconds = (sub: any): number => {
  if (typeof sub.durationSeconds === 'number' && sub.durationSeconds > 0) {
    return sub.durationSeconds;
  }
  if (sub.startedAt && sub.submittedAt) {
    return Math.max(
      0,
      Math.round(
        (new Date(sub.submittedAt).getTime() - new Date(sub.startedAt).getTime()) / 1000
      )
    );
  }
  return 0;
};

// 1. Lấy lịch sử thi cá nhân của Thí sinh (có tìm kiếm, lọc môn, sắp xếp, phân trang)
export const getStudentHistory = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const studentId = req.user?.id;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 10));
    const search = String(req.query.search || '').trim().toLowerCase();
    const subjectName = String(req.query.subject || '').trim();
    const sortBy = String(req.query.sortBy || 'newest');

    const submissions = await Submission.find({
      studentId,
      status: 'submitted',
    })
      .populate({
        path: 'examId',
        select: 'examCode code title subjectId',
        populate: { path: 'subjectId', select: 'name' },
      })
      .lean();

    let formatted = submissions.map((sub: any) => ({
      _id: sub._id.toString(),
      examId: sub.examId?._id?.toString() || '',
      examCode:sub.examId?.examCode || sub.examId?.code || 'N/A',
      examTitle: sub.examId?.title || 'Đề thi không xác định',
      subjectName: sub.examId?.subjectId?.name || 'Chưa phân môn',
      score: sub.score ?? 0,
      totalCorrect: sub.correctCount ?? 0,
      totalQuestions: sub.totalQuestions ?? 0,
      submittedAt: sub.submittedAt || sub.updatedAt,
      tabSwitchCount: sub.tabSwitchCount ?? 0,
      status: sub.status,
    }));

    if (search) {
      formatted = formatted.filter(
        (item) =>
          item.examTitle.toLowerCase().includes(search) ||
          item.examCode.toLowerCase().includes(search)
      );
    }

    if (subjectName && subjectName !== 'all') {
      formatted = formatted.filter((item) => item.subjectName === subjectName);
    }

    formatted.sort((a, b) => {
      if (sortBy === 'highest') return b.score - a.score;
      if (sortBy === 'lowest') return a.score - b.score;
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });

    const total = formatted.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paginatedData = formatted.slice((page - 1) * limit, page * limit);

    res.status(200).json({
      success: true,
      message: 'Lấy lịch sử thi thành công',
      data: paginatedData,
      pagination: { page, limit, total, totalPages },
    });
  } catch (error) {
    next(error);
  }
};

// 2. Xem chi tiết bài làm sau khi nộp (chỉ trả về đáp án đúng khi status === 'submitted')
export const getSubmissionDetail = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = String(req.params.id || '');
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, 'ID bài làm không hợp lệ');
    }

    const submission: any = await Submission.findById(id)
      .populate({
        path: 'examId',
        select: 'examCode code title subjectId',
        populate: { path: 'subjectId', select: 'name' },
      })
      .populate('studentId', 'fullName name email studentCode')
      .populate('answers.questionId', 'content type options explanation')
      .lean();

    if (!submission) {
      throw new ApiError(404, 'Không tìm thấy dữ liệu bài làm');
    }

    // Thí sinh chỉ được xem bài của chính mình
    if (
      req.user?.role === 'student' &&
      submission.studentId?._id?.toString() !== req.user.id
    ) {
      throw new ApiError(403, 'Bạn không có quyền xem kết quả bài làm của thí sinh khác');
    }

    // Chặn lộ đáp án nếu bài thi chưa nộp
    if (submission.status !== 'submitted') {
      throw new ApiError(400, 'Bài thi chưa được nộp, không thể xem đáp án chi tiết');
    }

   const answers = (submission.answers || []).map((ans: any) => {
      const q = ans.questionId || {};
      const selectedSet = new Set<string>(
        (ans.selectedOptions || []).map((optId: any) => String(optId))
      );
      const correctOptionIds: string[] = (q.options || [])
        .filter((opt: any) => Boolean(opt.isCorrect))
        .map((opt: any) => String(opt._id));
      const isAnswerCorrect =
        correctOptionIds.length > 0 &&
        selectedSet.size === correctOptionIds.length &&
        correctOptionIds.every((cid) => selectedSet.has(cid));

      return {
        questionId: q._id?.toString() || '',
        content: q.content || 'Nội dung câu hỏi',
        type: q.type || 'single',
        options: (q.options || []).map((opt: any) => ({
          _id: opt._id?.toString() || '',
          text: opt.text || '',
          isCorrect: Boolean(opt.isCorrect),
        })),
        selectedOptionIds: Array.from(selectedSet),
        isCorrect: isAnswerCorrect,
        explanation: q.explanation || '',
      };
    });
    const data = {
      _id: submission._id.toString(),
      examId: submission.examId?._id?.toString() || '',
      examCode: submission.examId?.examCode || submission.examId?.code || 'N/A',
      examTitle: submission.examId?.title || 'Đề thi',
      subjectName: submission.examId?.subjectId?.name || 'Môn học',
      studentName:
        submission.studentId?.fullName || submission.studentId?.name || 'Thí sinh',
      studentCode:
        submission.studentId?.studentCode || submission.studentId?.email || '',
      score: submission.score ?? 0,
      totalCorrect: submission.correctCount ?? 0,
      totalQuestions: submission.totalQuestions ?? answers.length,
      startedAt: submission.startedAt,
      submittedAt: submission.submittedAt || submission.updatedAt,
      durationSeconds: calcDurationSeconds(submission),
      tabSwitchCount: submission.tabSwitchCount ?? 0,
      status: submission.status,
      answers,
    };

    res.status(200).json({
      success: true,
      message: 'Lấy chi tiết kết quả bài làm thành công',
      data,
    });
  } catch (error) {
    next(error);
  }
};

// 3. Thống kê & Phổ điểm đề thi cho Giảng viên (MongoDB Aggregation Pipeline)
export const getExamStats = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const examId = String(req.params.examId || '');
    if (!mongoose.Types.ObjectId.isValid(examId)) {
      throw new ApiError(400, 'ID đề thi không hợp lệ');
    }

    const examObjectId = new mongoose.Types.ObjectId(examId);
    const ExamModel = mongoose.model('Exam');
    const exam: any = await ExamModel.findById(examObjectId)
      .populate('subjectId', 'name')
      .lean();

    if (!exam) {
      throw new ApiError(404, 'Không tìm thấy đề thi');
    }

    // Pipeline 1: $match + $group tính tổng lượt nộp, ĐTB, cao nhất, thấp nhất
    const summaryAgg = await Submission.aggregate([
      { $match: { examId: examObjectId, status: 'submitted' } },
      {
        $group: {
          _id: '$examId',
          totalSubmissions: { $sum: 1 },
          averageScore: { $avg: '$score' },
          highestScore: { $max: '$score' },
          lowestScore: { $min: '$score' },
        },
      },
    ]);

    // Pipeline 2: $match + $bucket phân nhóm phổ điểm 5 khoảng [0-2, 2-4, 4-6, 6-8, 8-10]
    const bucketAgg = await Submission.aggregate([
      { $match: { examId: examObjectId, status: 'submitted' } },
      {
        $bucket: {
          groupBy: '$score',
          boundaries: [0, 2, 4, 6, 8, 10.01],
          default: 'other',
          output: { count: { $sum: 1 } },
        },
      },
    ]);

    const binDefinitions = [
      { min: 0, range: '0 - 2' },
      { min: 2, range: '2 - 4' },
      { min: 4, range: '4 - 6' },
      { min: 6, range: '6 - 8' },
      { min: 8, range: '8 - 10' },
    ];

    const distribution = binDefinitions.map((bin) => {
      const found = bucketAgg.find((b) => b._id === bin.min);
      return {
        range: bin.range,
        count: found ? found.count : 0,
      };
    });

    const summary = summaryAgg[0] || {
      totalSubmissions: 0,
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
    };

    res.status(200).json({
      success: true,
      message: 'Lấy thống kê phổ điểm thành công',
      data: {
        examId: exam._id.toString(),
        examCode: exam.examCode || exam.code || 'N/A',
        examTitle: exam.title || 'Đề thi',
        subjectName: exam.subjectId?.name || 'Môn học',
        totalSubmissions: summary.totalSubmissions,
        averageScore: Number((summary.averageScore || 0).toFixed(2)),
        highestScore: Number((summary.highestScore || 0).toFixed(2)),
        lowestScore: Number((summary.lowestScore || 0).toFixed(2)),
        distribution,
      },
    });
  } catch (error) {
    next(error);
  }
};

// 4. Bảng điểm chi tiết theo đề thi cho Giảng viên (phân trang & sắp xếp ở server)
export const getExamScoreboard = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const examId = String(req.params.examId || '');
    if (!mongoose.Types.ObjectId.isValid(examId)) {
      throw new ApiError(400, 'ID đề thi không hợp lệ');
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 10));
    const search = String(req.query.search || '').trim().toLowerCase();
    const sortField = String(req.query.sortField || 'score_desc');

    const submissions = await Submission.find({
      examId,
      status: 'submitted',
    })
      .populate('studentId', 'fullName name email studentCode')
      .lean();

    let rows = submissions.map((sub: any) => ({
      _id: sub._id.toString(),
      studentCode:
        sub.studentId?.studentCode || sub.studentId?.email || 'N/A',
      studentName:
        sub.studentId?.fullName || sub.studentId?.name || 'Thí sinh',
      score: sub.score ?? 0,
      totalCorrect: sub.correctCount ?? 0,
      totalQuestions: sub.totalQuestions ?? 0,
      submittedAt: sub.submittedAt || sub.updatedAt,
      durationSeconds: calcDurationSeconds(sub),
      tabSwitchCount: sub.tabSwitchCount ?? 0,
    }));

    if (search) {
      rows = rows.filter(
        (r) =>
          r.studentName.toLowerCase().includes(search) ||
          r.studentCode.toLowerCase().includes(search)
      );
    }

    rows.sort((a, b) => {
      if (sortField === 'score_asc') return a.score - b.score;
      if (sortField === 'time_desc') {
        return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
      }
      return b.score - a.score;
    });

    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paginatedRows = rows.slice((page - 1) * limit, page * limit);

    res.status(200).json({
      success: true,
      message: 'Lấy bảng điểm đề thi thành công',
      data: paginatedRows,
      pagination: { page, limit, total, totalPages },
    });
  } catch (error) {
    next(error);
  }
};