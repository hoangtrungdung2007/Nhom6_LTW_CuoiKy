import { useEffect, useState, type FC } from 'react';
import axiosClient from '../../api/axiosClient';
import type { ApiResponse, PaginationMeta, User, UserRole } from '../../types';
import { Pagination } from '../../components/common/Pagination';
import { Spinner } from '../../components/common/Spinner';

export const UserManagementPage: FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 10, totalItems: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchUsers = async (page = 1) => {
    setLoading(true);
    try {
      const res = (await axiosClient.get('/users', {
        params: { page, limit: 10, search, role: roleFilter },
      })) as unknown as ApiResponse<User[]>;
      setUsers(res.data);
      if (res.pagination) setMeta(res.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(1);
  }, [search, roleFilter]);

  const handleRoleChange = async (id: string, role: UserRole) => {
    await axiosClient.patch(`/users/${id}/role`, { role });
    fetchUsers(meta.page);
  };

  const handleToggleStatus = async (id: string) => {
    await axiosClient.patch(`/users/${id}/status`);
    fetchUsers(meta.page);
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow dark:bg-gray-900">
      <h1 className="mb-4 text-xl font-bold dark:text-white">Quản lý Tài khoản & Phân quyền</h1>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <input
          placeholder="Tìm theo tên, email, mã SV..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-lg border p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        >
          <option value="">Tất cả vai trò</option>
          <option value="student">Thí sinh (Student)</option>
          <option value="lecturer">Giảng viên (Lecturer)</option>
          <option value="admin">Quản trị viên (Admin)</option>
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-xs uppercase text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
              <tr>
                <th className="p-3">Họ tên</th>
                <th className="p-3">Email</th>
                <th className="p-3">Vai trò</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-gray-700">
              {users.map((u) => {
                const uid = u._id || u.id;
                return (
                  <tr key={uid} className="dark:text-gray-200">
                    <td className="p-3 font-medium">{u.fullName}</td>
                    <td className="p-3">{u.email}</td>
                    <td className="p-3">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(uid, e.target.value as UserRole)}
                        className="rounded border px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-800"
                      >
                        <option value="student">student</option>
                        <option value="lecturer">lecturer</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => handleToggleStatus(uid)}
                        className="rounded bg-gray-100 px-3 py-1 text-xs font-medium hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700"
                      >
                        {u.isActive ? 'Khóa' : 'Mở khóa'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={fetchUsers} />
    </div>
  );
};
