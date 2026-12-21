import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db';
import { errorHandler } from './middlewares/errorHandler';
import authRoutes from './routes/authRoutes';
import { userRouter } from './routes/userRoutes';
import { subjectRouter } from './routes/subjectRoutes';
import questionRoutes from './routes/questionRoutes';
import examRoutes from './routes/examRoutes';
import { attemptRouter } from './routes/attemptRoutes';
import resultRoutes from './routes/resultRoutes';

dotenv.config();
connectDB();

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
app.use(express.json());

// Routes của Nhóm trưởng
app.use('/api/auth', authRoutes);
app.use('/api/users', userRouter);
app.use('/api/subjects', subjectRouter);
app.use('/api/attempts', attemptRouter);

// Routes của Phạm Tiến Dũng
app.use('/api/questions', questionRoutes);
app.use('/api/exams', examRoutes);

// Các thành viên khác gắn route tại đây khi merge nhánh:
// app.use('/api/attempts', attemptRoutes);   // Nguyễn Quang Huy
app.use('/api/results', resultRoutes);          // Kiều Việt Hưng
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint không tồn tại', data: null });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));