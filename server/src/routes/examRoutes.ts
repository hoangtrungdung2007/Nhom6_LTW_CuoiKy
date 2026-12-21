import { Router } from 'express';
import {
  getExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam,
} from '../controllers/examController';
import { verifyToken, checkRole } from '../middlewares/authMiddleware';

const router = Router();

router.use(verifyToken);

router.get('/', getExams);
router.get('/:id', getExamById);
router.post('/', checkRole('lecturer', 'admin'), createExam);
router.put('/:id', checkRole('lecturer', 'admin'), updateExam);
router.delete('/:id', checkRole('lecturer', 'admin'), deleteExam);

export default router;