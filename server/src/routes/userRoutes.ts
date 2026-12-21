import { Router } from 'express';
import { getAllUsers, toggleUserStatus, updateUserRole } from '../controllers/userController';
import { verifyToken, checkRole } from '../middlewares/authMiddleware';

const userRouter = Router();
userRouter.use(verifyToken, checkRole('admin'));
userRouter.get('/', getAllUsers);
userRouter.patch('/:id/status', toggleUserStatus);
userRouter.patch('/:id/role', updateUserRole);

export { userRouter };
