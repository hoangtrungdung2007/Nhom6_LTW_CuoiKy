import { useState, type FC, type FormEvent } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axiosClient from '../../api/axiosClient';

export const ProfilePage: FC = () => {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [studentCode, setStudentCode] = useState(user?.studentCode || '');
  const [msg, setMsg] = useState('');

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    await axiosClient.put('/auth/profile', { fullName, studentCode });
    await refreshUser();
    setMsg('Cập nhật hồ sơ thành công!');
  };

  return (
    <div className="mx-auto max-w-xl rounded-xl bg-white p-6 shadow dark:bg-gray-900">
      <h1 className="mb-4 text-xl font-bold dark:text-white">Hồ sơ cá nhân</h1>
      {msg && <div className="mb-4 rounded bg-green-50 p-3 text-sm text-green-700">{msg}</div>}
      <form onSubmit={handleUpdate} className="space-y-4">
        <div>
          <label className="block text-sm font-medium dark:text-gray-300">Email</label>
          <input disabled value={user?.email || ''} className="w-full rounded-lg border bg-gray-100 p-2.5 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400" />
        </div>
        <div>
          <label className="block text-sm font-medium dark:text-gray-300">Họ và tên</label>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg border p-2.5 dark:border-gray-700 dark:bg-gray-800 dark:text-white" />
        </div>
        {user?.role === 'student' && (
          <div>
            <label className="block text-sm font-medium dark:text-gray-300">Mã sinh viên</label>
            <input value={studentCode} onChange={(e) => setStudentCode(e.target.value)} className="w-full rounded-lg border p-2.5 dark:border-gray-700 dark:bg-gray-800 dark:text-white" />
          </div>
        )}
        <button type="submit" className="rounded-lg bg-indigo-600 px-5 py-2.5 text-white hover:bg-indigo-700">
          Lưu thay đổi
        </button>
      </form>
    </div>
  );
};
