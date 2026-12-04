import dotenv from 'dotenv';
import { connectDB } from '../config/db';
import { User } from '../models/User';
import { Subject } from '../models/Subject';

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();
    await User.deleteMany({});
    await Subject.deleteMany({});

    await User.create([
      { fullName: 'Hoàng Trung Dũng (Admin)', email: 'admin@ptit.edu.vn', password: 'Password123!', role: 'admin' },
      { fullName: 'TS. Nguyễn Văn Giảng', email: 'lecturer@ptit.edu.vn', password: 'Password123!', role: 'lecturer' },
      { fullName: 'Nguyễn Quang Huy', email: 'huy.student@ptit.edu.vn', password: 'Password123!', role: 'student', studentCode: 'B25DCAT001' },
      { fullName: 'Kiều Việt Hưng', email: 'hung.student@ptit.edu.vn', password: 'Password123!', role: 'student', studentCode: 'B25DCAT002' },
    ]);

    await Subject.create([
      { code: 'INT1434', name: 'Lập trình Web', credits: 3, description: 'Xây dựng ứng dụng Web Full-stack MERN + TypeScript' },
      { code: 'INT1313', name: 'Cơ sở dữ liệu', credits: 3, description: 'Thiết kế CSDL quan hệ và NoSQL' },
      { code: 'INT1336', name: 'Mạng máy tính', credits: 3, description: 'Kiến trúc tầng mạng và giao thức TCP/IP' },
    ]);

    console.log('Seed dữ liệu mẫu thành công! Mật khẩu mặc định: Password123!');
    process.exit(0);
  } catch (error) {
    console.error('Lỗi seed dữ liệu:', error);
    process.exit(1);
  }
};

seedData();
