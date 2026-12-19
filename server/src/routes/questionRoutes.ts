import { Router } from 'express';
import multer from 'multer';
import {
  getQuestions,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  importQuestions,
} from '../controllers/questionController';
import { verifyToken, checkRole } from '../middlewares/authMiddleware';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(verifyToken);

router.get('/', checkRole('lecturer', 'admin'), getQuestions);
router.get('/:id', checkRole('lecturer', 'admin'), getQuestionById);
router.post('/', checkRole('lecturer', 'admin'), createQuestion);
router.post('/import', checkRole('lecturer', 'admin'), upload.single('file'), importQuestions);
router.put('/:id', checkRole('lecturer', 'admin'), updateQuestion);
router.delete('/:id', checkRole('lecturer', 'admin'), deleteQuestion);

export default router;