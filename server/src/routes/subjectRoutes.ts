import { Router } from 'express';
import { getSubjects, createSubject, updateSubject, deleteSubject } from '../controllers/subjectController';
import { verifyToken, checkRole } from '../middlewares/authMiddleware';

const subjectRouter = Router();
subjectRouter.get('/', verifyToken, getSubjects);
subjectRouter.post('/', verifyToken, checkRole('admin'), createSubject);
subjectRouter.put('/:id', verifyToken, checkRole('admin'), updateSubject);
subjectRouter.delete('/:id', verifyToken, checkRole('admin'), deleteSubject);

export { subjectRouter };
