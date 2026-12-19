import { Router } from 'express';
import {
  getExamScoreboard,
  getExamStats,
  getStudentHistory,
  getSubmissionDetail,
} from '../controllers/resultController';
import { checkRole, verifyToken } from '../middlewares/authMiddleware';

const router = Router();

// Tất cả API kết quả & thống kê đều yêu cầu đăng nhập
router.use(verifyToken);

// Luồng Thí sinh
router.get('/history', checkRole('student'), getStudentHistory);

// Luồng Giảng viên / Admin
router.get('/stats/:examId', checkRole('lecturer', 'admin'), getExamStats);
router.get('/scoreboard/:examId', checkRole('lecturer', 'admin'), getExamScoreboard);

// Chi tiết bài làm (cả Thí sinh xem bài mình & Giảng viên xem bài thí sinh)
router.get('/:id', checkRole('student', 'lecturer', 'admin'), getSubmissionDetail);

export default router;