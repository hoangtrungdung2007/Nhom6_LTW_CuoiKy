# Hệ thống Thi Trắc Nghiệm Trực Tuyến (ExamOnline)

Bài tập lớn cuối kỳ học phần **Lập trình Web** — **Nhóm 6** (Đề 2: Hệ thống Thi Trắc Nghiệm Trực Tuyến).

## 1. Thành viên nhóm & Phân công

| Thành viên | Vai trò / Module phụ trách | Collection & API chính |
| :--- | :--- | :--- |
| **Hoàng Trung Dũng** *(Nhóm trưởng)* | Kiến trúc lõi, Xác thực & Phân quyền, Quản trị (Admin), Seed, Deploy | `Users`, `Subjects` (`/api/auth`, `/api/users`, `/api/subjects`) |
| **Phạm Tiến Dũng** | Ngân hàng câu hỏi & Tạo đề thi (Giảng viên), Import Excel/CSV, bốc đề `$sample` | `Questions`, `Exams` (`/api/questions`, `/api/exams`) |
| **Nguyễn Quang Huy** | Phòng thi trực tuyến, Chấm điểm tự động (Thí sinh), trộn đề, cảnh báo chuyển tab | `Submissions` (`/api/attempts/start`, `/api/attempts/submit`) |
| **Kiều Việt Hưng** | Kết quả, Lịch sử thi & Thống kê phổ điểm (Aggregation Pipeline, Recharts) | `Submissions` (`/api/results`, `/api/stats`) |

## 2. Công nghệ sử dụng

- **Frontend (`client/`):** React, TypeScript, Vite, Tailwind CSS, React Router, Redux Toolkit (`examSlice`), Context API (`AuthContext`, `ThemeContext`), Recharts, Axios.
- **Backend (`server/`):** Node.js, Express 5, TypeScript, Mongoose (MongoDB), JWT (`jsonwebtoken`), `bcryptjs`, `multer`, `xlsx`.
- **Cơ sở dữ liệu:** MongoDB / MongoDB Atlas.

## 3. Tính năng nổi bật

- **Phân quyền 3 vai trò (`admin`, `lecturer`, `student`):** Chặn quyền tại cả API (`authMiddleware`) và giao diện (`ProtectedRoute`).
- **4 tính năng nâng cao:**
  1. **Trộn ngẫu nhiên** thứ tự câu hỏi và thứ tự đáp án cho từng thí sinh.
  2. **Cảnh báo chuyển tab** (`visibilitychange`) và ghi nhận số lần rời khỏi phòng thi (`tabSwitchCount`).
  3. **Import câu hỏi hàng loạt** từ file Excel (`.xlsx`) hoặc `.csv` kèm file mẫu tải về.
  4. **Biểu đồ phổ điểm** trực quan bằng **Recharts** kết hợp MongoDB Aggregation Pipeline (`$match`, `$group`, `$bucket`).

## 4. Link triển khai (Deployment)

> *Lưu ý: Sau khi deploy lên Render/Railway và Vercel/Netlify, bạn thay các đường dẫn mẫu bên dưới bằng link thật của nhóm.*

- **Frontend (Client - Vercel/Netlify):** `https://nhom6-ltw-cuoi-ky.vercel.app`
- **Backend (Server API - Render/Railway):** `https://nhom6-ltw-cuoiky.onrender.com`
- **Cơ sở dữ liệu:** MongoDB Atlas (Cloud)
- **Repository GitHub:** `https://github.com/hoangtrungdung2007/Nhom6_LTW_CuoiKy`

## 5. Hướng dẫn cài đặt và chạy ở máy local

### Yêu cầu môi trường
- **Node.js** >= 18.x
- **npm** >= 9.x
- **MongoDB** (cài local hoặc tài khoản **MongoDB Atlas**)

### Bước 1: Clone dự án
```bash
git clone https://github.com/hoangtrungdung2007/Nhom6_LTW_CuoiKy.git
cd Nhom6_LTW_CuoiKy
```

### Bước 2: Cài đặt thư viện
Mở 2 tab terminal (hoặc chạy lần lượt):

```bash
# Cài đặt Backend
cd server
npm install

# Cài đặt Frontend
cd ../client
npm install
```

### Bước 3: Cấu hình biến môi trường (`.env`)

1. **Ở thư mục `server/`:** Sao chép file `server/.env.example` thành `server/.env` và điền các giá trị thực tế:
   ```env
   PORT=5000
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<db_name>?retryWrites=true&w=majority
   JWT_SECRET=chuoi_bi_mat_jwt_cua_nhom
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   ```

2. **Ở thư mục `client/`:** Sao chép file `client/.env.example` thành `client/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

### Bước 4: Chạy script tạo dữ liệu mẫu (`seed`)
Đứng trong thư mục **`server/`**, chạy lệnh sau để khởi tạo tài khoản mẫu cho 3 vai trò và dữ liệu môn học cơ bản (script nằm tại `server/src/scripts/seed.ts`):

```bash
cd server
npm run seed
```

*(Tùy chọn: Nếu muốn tạo thêm câu hỏi và đề thi demo cho phòng thi, chạy thêm script `server/src/scripts/seedExamDemo.ts`:)*

```bash
npx tsx src/scripts/seedExamDemo.ts
```

### Bước 5: Khởi chạy ứng dụng

Mở **2 tab terminal** song song:

- **Tab 1 — Chạy Backend (`http://localhost:5000`):**
  ```bash
  cd server
  npm run dev
  ```
- **Tab 2 — Chạy Frontend (`http://localhost:5173`):**
  ```bash
  cd client
  npm run dev
  ```

Truy cập trình duyệt tại **`http://localhost:5173`**.

## 6. Tài khoản Demo theo từng vai trò

> *Lưu ý: Thay email/mật khẩu mẫu bên dưới đúng theo dữ liệu bạn đã khai báo trong `server/src/scripts/seed.ts` nếu có chỉnh sửa.*

| Vai trò | Email đăng nhập | Mật khẩu | Chức năng chính để kiểm thử |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@ptit.edu.vn` | `Password123!` | Quản lý tài khoản (`/admin/users`), Quản lý môn học (`/admin/subjects`) |
| **Giảng viên (`lecturer`)** | `lecturer@ptit.edu.vn` | `Password123!` | Ngân hàng câu hỏi (`/lecturer/questions`), Tạo/Quản lý đề thi (`/lecturer/exams`), Thống kê phổ điểm (`/lecturer/stats`) |
| **Thí sinh (`student`)** | `huy.student@ptit.edu.vn` | `Password123!` | Danh sách kỳ thi (`/student/exams`), Phòng thi (`/student/exam-room/:code`), Lịch sử thi (`/student/history`) |

## 7. Cấu trúc thư mục chính

```text
Nhom6_LTW_CuoiKy/
├── client/                 # Frontend (React + Vite + TypeScript + Tailwind CSS)
│   └── src/
│       ├── api/            # Cấu hình Axios & gọi API (examApi, questionApi, resultApi)
│       ├── components/     # UI dùng chung, guard, phòng thi, biểu đồ kết quả
│       ├── contexts/       # AuthContext, ThemeContext (Sáng/Tối)
│       ├── hooks/          # Custom hooks (useDebounce, useLocalStorage)
│       ├── layouts/        # MainLayout
│       ├── pages/          # Các trang auth, admin, lecturer, student, result
│       ├── routes/         # AppRouter
│       ├── store/          # Redux Toolkit (examSlice)
│       └── types/          # Kiểu dữ liệu TypeScript
└── server/                 # Backend (Node.js + Express + Mongoose + TypeScript)
    └── src/
        ├── config/         # Kết nối MongoDB
        ├── controllers/    # Xử lý nghiệp vụ (MVC)
        ├── middlewares/    # authMiddleware, errorHandler
        ├── models/         # 5 Collection: User, Subject, Question, Exam, Submission
        ├── routes/         # Định tuyến REST API
        ├── scripts/        # seed.ts, seedExamDemo.ts
        ├── utils/          # ApiError, ApiResponse
        └── server.ts       # Điểm khởi chạy Express server
```

## 8. Lệnh Build Production

```bash
# Kiểm tra & build Frontend
cd client
npm run build

# Kiểm tra & build Backend
cd ../server
npm run build
npm start
```