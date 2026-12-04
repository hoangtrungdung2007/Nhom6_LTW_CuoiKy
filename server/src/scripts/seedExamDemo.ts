import dotenv from 'dotenv';
import { connectDB } from '../config/db';
import { User } from '../models/User';
import { Subject } from '../models/Subject';
import { Question } from '../models/Question';
import { Exam } from '../models/Exam';

dotenv.config();

const seedExamDemo = async () => {
  await connectDB();

  let lecturer = await User.findOne({ role: 'lecturer' });
  if (!lecturer) {
    lecturer = await User.create({
      fullName: 'Giảng viên Mẫu',
      email: 'lecturer@ptit.edu.vn',
      password: 'password123',
      role: 'lecturer',
    });
  }

  let student = await User.findOne({ email: 'student@ptit.edu.vn' });
  if (!student) {
    student = await User.create({
      fullName: 'Nguyễn Quang Huy',
      email: 'student@ptit.edu.vn',
      password: 'password123',
      role: 'student',
      studentCode: 'B25DCTV028',
    });
  }

  let subject = await Subject.findOne({ code: 'INT1434' });
  if (!subject) {
    subject = await Subject.create({
      code: 'INT1434',
      name: 'Lập trình Web',
      credits: 3,
    });
  }

  await Question.deleteMany({ createdBy: lecturer._id });
  const questions = await Question.insertMany([
    {
      subjectId: subject._id,
      content: 'Hook nào trong React dùng để quản lý vòng đời và cần hàm cleanup khi dùng setInterval?',
      type: 'single',
      difficulty: 'easy',
      options: [
        { text: 'useEffect', isCorrect: true },
        { text: 'useMemo', isCorrect: false },
        { text: 'useRef', isCorrect: false },
        { text: 'useId', isCorrect: false },
      ],
      explanation: 'useEffect trả về một cleanup function để dọn dẹp timer hoặc event listener.',
      createdBy: lecturer._id,
    },
    {
      subjectId: subject._id,
      content: 'Những công cụ nào sau đây thuộc hệ sinh thái Redux Toolkit? (Chọn nhiều đáp án)',
      type: 'multiple',
      difficulty: 'medium',
      options: [
        { text: 'configureStore', isCorrect: true },
        { text: 'createSlice', isCorrect: true },
        { text: 'BrowserRouter', isCorrect: false },
        { text: 'useSelector', isCorrect: true },
      ],
      explanation: 'configureStore, createSlice và useSelector đều thuộc Redux Toolkit / React-Redux.',
      createdBy: lecturer._id,
    },
    {
      subjectId: subject._id,
      content: 'Mã trạng thái HTTP nào biểu thị dữ liệu gửi lên không hợp lệ (Bad Request)?',
      type: 'single',
      difficulty: 'easy',
      options: [
        { text: '200', isCorrect: false },
        { text: '201', isCorrect: false },
        { text: '400', isCorrect: true },
        { text: '403', isCorrect: false },
      ],
      createdBy: lecturer._id,
    },
  ]);

  await Exam.deleteOne({ code: 'WEB2026' });
  await Exam.create({
    title: 'Kiểm tra giữa kỳ Lập trình Web (Demo Phòng Thi)',
    code: 'WEB2026',
    subjectId: subject._id,
    questions: questions.map((q) => q._id),
    duration: 15,
    startTime: new Date(Date.now() - 60 * 60 * 1000), // Mở từ 1 tiếng trước
    endTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Đóng sau 24 tiếng
    maxAttempts: 5,
    createdBy: lecturer._id,
    isPublished: true,
  });

  console.log('Seed dữ liệu thi mẫu thành công! Mã đề: WEB2026 | Tài khoản: student@ptit.edu.vn / password123');
  process.exit(0);
};

seedExamDemo();