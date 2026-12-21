import { Router } from 'express';
import { verifyToken, checkRole } from '../middlewares/authMiddleware';
import {
  getAvailableExams,
  startAttempt,
  submitAttempt,
} from '../controllers/attemptController';

export const attemptRouter = Router();

attemptRouter.use(verifyToken, checkRole('student'));

attemptRouter.get('/exams', getAvailableExams);
attemptRouter.post('/start', startAttempt);
attemptRouter.post('/submit', submitAttempt);