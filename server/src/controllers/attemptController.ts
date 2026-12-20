import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middlewares/authMiddleware';
import { Exam } from '../models/Exam';
import type { IQuestion } from '../models/Question';
import { Submission } from '../models/Submission';
import { ApiError } from '../utils/ApiError';
import { sendResponse } from '../utils/ApiResponse';

// Thuật toán trộn ngẫu nhiên Fisher-Yates (không đột biến mảng gốc)
const shuffleArray = <T>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};
// Khóa tạm thời theo (studentId:examId) tránh tạo trùng 2 bản ghi in_progress khi gọi /start đồng thời
const pendingStarts = new Map<string, Promise<unknown>>();
// GET /api/attempts/exams - Lấy danh sách kỳ thi đang mở cho thí sinh
export const getAvailableExams = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const studentId = req.user!.id;
    const { search = '', subjectId } = req.query;

    const filter: Record<string, unknown> = { isPublished: true };
    if (subjectId && mongoose.Types.ObjectId.isValid(String(subjectId))) {
      filter.subjectId = subjectId;
    }
    if (search) {
      const keyword = String(search).trim();
      filter.$or = [
        { title: { $regex: keyword, $options: 'i' } },
        { examCode: { $regex: keyword, $options: 'i' } },
      ];
    }

    const exams = await Exam.find(filter)
      .populate('subjectId', 'code name')
      .select('-questionIds')
      .sort({ openTime: -1 })
      .lean();

    // Đếm số lần đã thi của thí sinh cho từng đề
    const submissions = await Submission.find({
      studentId,
      examId: { $in: exams.map((e) => e._id) },
    }).lean();

    const examList = exams.map((exam) => {
      const userAttempts = submissions.filter(
        (sub) => sub.examId.toString() === exam._id.toString()
      );
      const submittedCount = userAttempts.filter((s) => s.status === 'submitted').length;
      const activeAttempt =
        submittedCount < exam.maxAttempts
          ? userAttempts.find(
            (s) => s.status === 'in_progress' && new Date(s.expiresAt).getTime() > Date.now()
          )
          : undefined;

      return {
        ...exam,
        submittedCount,
        hasActiveAttempt: Boolean(activeAttempt),
      };
    });

    return sendResponse(res, 200, 'Lấy danh sách kỳ thi thành công', examList);
  } catch (error) {
    next(error);
  }
};

// POST /api/attempts/start - Bắt đầu hoặc tiếp tục lượt thi (ẩn tuyệt đối đáp án đúng)
export const startAttempt = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const studentId = req.user!.id;
    const { examId, examCode, code } = req.body;
    const rawCode = examCode ?? code;

    if (!examId && !rawCode) {
      throw new ApiError(400, 'Vui lòng cung cấp ID đề thi hoặc Mã đề thi.');
    }

    if (examId && !mongoose.Types.ObjectId.isValid(String(examId))) {
      throw new ApiError(400, 'ID đề thi không hợp lệ.');
    }

    const query = examId
      ? { _id: examId, isPublished: true }
      : { examCode: String(rawCode).trim().toUpperCase(), isPublished: true };

    const exam = await Exam.findOne(query).populate<{ questionIds: IQuestion[] }>('questionIds');
    if (!exam) {
      throw new ApiError(404, 'Không tìm thấy đề thi hoặc đề thi chưa được mở.');
    }

    const now = Date.now();
    const openTimeMs = new Date(exam.openTime).getTime();
    const closeTimeMs = new Date(exam.closeTime).getTime();

    if (now < openTimeMs) {
      throw new ApiError(403, 'Kỳ thi này chưa tới giờ mở đề.');
    }
    if (now > closeTimeMs) {
      throw new ApiError(403, 'Kỳ thi này đã kết thúc.');
    }
    if (!exam.questionIds || exam.questionIds.length === 0) {
      throw new ApiError(400, 'Đề thi hiện chưa có câu hỏi nào.');
    }

    const lockKey = `${studentId}:${exam._id.toString()}`;
    const submission = await (async () => {
      while (pendingStarts.has(lockKey)) {
        await pendingStarts.get(lockKey);
      }

      let releaseLock = () => { };
      const lockPromise = new Promise<void>((resolve) => {
        releaseLock = resolve;
      });
      pendingStarts.set(lockKey, lockPromise);

      try {
        // 1. Chặn ngay nếu đã nộp đủ số lượt tối đa
        const submittedCount = await Submission.countDocuments({
          examId: exam._id,
          studentId,
          status: 'submitted',
        });

        if (submittedCount >= exam.maxAttempts) {
          await Submission.deleteMany({
            examId: exam._id,
            studentId,
            status: 'in_progress',
          });
          throw new ApiError(
            403,
            `Bạn đã sử dụng hết số lần thi tối đa (${exam.maxAttempts} lần) cho đề này.`
          );
        }

        // 2. Kiểm tra bài đang làm dở còn hạn (hỗ trợ F5 tiếp tục thi)
        const activeSubmission = await Submission.findOne({
          examId: exam._id,
          studentId,
          status: 'in_progress',
          expiresAt: { $gt: new Date() },
        });

        if (activeSubmission) {
          return activeSubmission;
        }

        // Đếm số lượt đã nộp (hoặc đã hết hạn)
        const previousCount = await Submission.countDocuments({
          examId: exam._id,
          studentId,
        });

        if (previousCount >= exam.maxAttempts) {
          throw new ApiError(
            403,
            `Bạn đã sử dụng hết số lần thi tối đa (${exam.maxAttempts} lần) cho đề này.`
          );
        }

        // Trộn ngẫu nhiên thứ tự câu hỏi và thứ tự đáp án cho từng thí sinh
        const shuffledQuestions = shuffleArray(exam.questionIds);
        const questionLayout = shuffledQuestions.map((q) => ({
          questionId: q._id,
          optionOrder: shuffleArray(
            q.options
              .map((opt) => opt._id?.toString())
              .filter((id): id is string => Boolean(id))
          ),
        }));

        const startedAt = new Date();
        const calculatedExpire = startedAt.getTime() + exam.duration * 60 * 1000;
        const expiresAt = new Date(Math.min(calculatedExpire, closeTimeMs));

        return await Submission.create({
          examId: exam._id,
          studentId,
          startedAt,
          expiresAt,
          questionLayout,
          answers: [],
          totalQuestions: exam.questionIds.length,
          status: 'in_progress',
        });
      } finally {
        pendingStarts.delete(lockKey);
        releaseLock();
      }
    })();

    // Dựng danh sách câu hỏi theo đúng thứ tự đã trộn và LOẠI BỎ HOÀN TOÀN isCorrect + explanation
    const questionMap = new Map(
      exam.questionIds.map((q) => [q._id.toString(), q])
    );

    const sanitizedQuestions = submission.questionLayout
      .map((item) => {
        const q = questionMap.get(item.questionId.toString());
        if (!q) return null;

        // TUYỆT ĐỐI KHÔNG đưa isCorrect vào optionMap hay payload trả về
        const optionMap = new Map<string, { _id: string; text: string }>();
        q.options.forEach((opt) => {
          if (opt._id) {
            const optId = opt._id.toString();
            optionMap.set(optId, { _id: optId, text: opt.text });
          }
        });

        const orderedOptions = item.optionOrder
          .map((optId) => optionMap.get(optId))
          .filter((opt): opt is { _id: string; text: string } => Boolean(opt));

        return {
          _id: q._id.toString(),
          content: q.content,
          type: q.type,
          options: orderedOptions,
        };
      })
      .filter(Boolean);

    return sendResponse(res, 200, 'Bắt đầu làm bài thi thành công', {
      attemptId: submission._id,
      exam: {
        _id: exam._id,
        title: exam.title,
        examCode: exam.examCode,
        duration: exam.duration,
      },
      startedAt: submission.startedAt,
      expiresAt: submission.expiresAt,
      serverNow: new Date(),
      questions: sanitizedQuestions,
      savedAnswers: submission.answers,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/attempts/submit - Nộp bài và chấm điểm 100% ở Server
export const submitAttempt = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const studentId = req.user!.id;
    const { attemptId, answers = [], tabSwitchCount = 0 } = req.body;

    if (!attemptId || !mongoose.Types.ObjectId.isValid(String(attemptId))) {
      throw new ApiError(400, 'Mã lượt thi không hợp lệ.');
    }

    const submission = await Submission.findById(attemptId);
    if (!submission) {
      throw new ApiError(404, 'Không tìm thấy phiên làm bài thi.');
    }

    if (submission.studentId.toString() !== studentId) {
      throw new ApiError(403, 'Bạn không có quyền nộp bài thi của thí sinh khác.');
    }

    if (submission.status === 'submitted') {
      throw new ApiError(400, 'Bài thi này đã được nộp trước đó.');
    }

    // Lấy đề thi và đáp án gốc từ Database để kiểm tra giờ đóng đề và chấm điểm
    const exam = await Exam.findById(submission.examId).populate<{ questionIds: IQuestion[] }>(
      'questionIds'
    );
    if (!exam) {
      throw new ApiError(404, 'Không tìm thấy dữ liệu đề thi gốc để chấm điểm.');
    }

    // Kiểm tra thời gian nộp hợp lệ: min(expiresAt, closeTime) + sai số mạng 10 giây
    const NETWORK_GRACE_MS = 10 * 1000;
    const now = Date.now();
    const effectiveDeadline = Math.min(
      new Date(submission.expiresAt).getTime(),
      new Date(exam.closeTime).getTime()
    );

    if (now > effectiveDeadline + NETWORK_GRACE_MS) {
      throw new ApiError(400, 'Đã quá thời gian nộp bài hợp lệ. Hệ thống từ chối ghi nhận.');
    }

    const submittedAnswerMap = new Map<string, string[]>();
    if (Array.isArray(answers)) {
      answers.forEach((item: { questionId?: unknown; selectedOptions?: unknown }) => {
        if (typeof item?.questionId === 'string' && Array.isArray(item.selectedOptions)) {
          const cleanOptions = item.selectedOptions.filter(
            (id): id is string => typeof id === 'string'
          );
          submittedAnswerMap.set(item.questionId, [...new Set(cleanOptions)]);
        }
      });
    }

    let correctCount = 0;
    const totalQuestions = exam.questionIds.length;
    const normalizedAnswers: { questionId: mongoose.Types.ObjectId; selectedOptions: string[] }[] =
      [];

    exam.questionIds.forEach((question) => {
      const qId = question._id.toString();
      const studentSelected = submittedAnswerMap.get(qId) || [];

      normalizedAnswers.push({
        questionId: question._id,
        selectedOptions: studentSelected,
      });

      const correctOptionIds = question.options
        .filter((opt) => opt.isCorrect)
        .map((opt) => opt._id?.toString())
        .filter((id): id is string => Boolean(id));

      // Chấm đúng cho cả câu 1 đáp án lẫn nhiều đáp án (khớp chính xác tập hợp đáp án đúng)
      const isExactMatch =
        correctOptionIds.length > 0 &&
        studentSelected.length === correctOptionIds.length &&
        correctOptionIds.every((id) => studentSelected.includes(id));

      if (isExactMatch) {
        correctCount += 1;
      }
    });

    const score =
      totalQuestions > 0
        ? Math.round((correctCount / totalQuestions) * 10 * 100) / 100
        : 0;

    submission.answers = normalizedAnswers;
    submission.correctCount = correctCount;
    submission.totalQuestions = totalQuestions;
    submission.score = score;
    submission.tabSwitchCount = Math.max(0, Math.floor(Number(tabSwitchCount) || 0));
    submission.submittedAt = new Date(now);
    submission.status = 'submitted';

    await submission.save();
    // Dọn các bản ghi in_progress trùng (nếu có) để tránh kẹt nút "Tiếp tục bài làm đang dở"
    await Submission.deleteMany({
      _id: { $ne: submission._id },
      examId: submission.examId,
      studentId: submission.studentId,
      status: 'in_progress',
    });
    return sendResponse(res, 200, 'Nộp bài và chấm điểm thành công', {
      submissionId: submission._id,
      score: submission.score,
      correctCount: submission.correctCount,
      totalQuestions: submission.totalQuestions,
      tabSwitchCount: submission.tabSwitchCount,
      submittedAt: submission.submittedAt,
    });
  } catch (error) {
    next(error);
  }
};