import { useEffect, useState, type FC, type FormEvent } from 'react';
import axiosClient from '../../api/axiosClient';
import type { ApiResponse, PaginationMeta, Subject } from '../../types';
import { Pagination } from '../../components/common/Pagination';
import { Modal } from '../../components/common/Modal';

export const SubjectManagementPage: FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 10, totalItems: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [form, setForm] = useState({ code: '', name: '', credits: 3, description: '' });

  const fetchSubjects = async (page = 1) => {
    const res = (await axiosClient.get('/subjects', { params: { page, limit: 10, search } })) as unknown as ApiResponse<Subject[]>;
    setSubjects(res.data);
    if (res.pagination) setMeta(res.pagination);
  };

  useEffect(() => {
    fetchSubjects(1);
  }, [search]);

  const openCreate = () => {
    setEditing(null);
    setForm({ code: '', name: '', credits: 3, description: '' });
    setModalOpen(true);
  };

  const openEdit = (sub: Subject) => {
    setEditing(sub);
    setForm({ code: sub.code, name: sub.name, credits: sub.credits, description: sub.description || '' });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (editing) {
      await axiosClient.put(`/subjects/${editing._id}`, form);
    } else {
      await axiosClient.post('/subjects', form);
    }
    setModalOpen(false);
    fetchSubjects(meta.page);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bạn có chắc muốn xóa môn học này?')) return;
    await axiosClient.delete(`/subjects/${id}`);
    fetchSubjects(meta.page);
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow dark:bg-gray-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold dark:text-white">Quản lý Môn học</h1>
        <button onClick={openCreate} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          + Thêm môn học
        </button>
      </div>

      <input
        placeholder="Tìm theo mã môn hoặc tên môn..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-4 w-full rounded-lg border p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white sm:w-80"
      />

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-gray-50 text-xs uppercase text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
            <tr>
              <th className="p-3">Mã môn</th>
              <th className="p-3">Tên môn học</th>
              <th className="p-3">Số tín chỉ</th>
              <th className="p-3">Mô tả</th>
              <th className="p-3">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y dark:divide-gray-700">
            {subjects.map((sub) => (
              <tr key={sub._id} className="dark:text-gray-200">
                <td className="p-3 font-semibold text-indigo-600 dark:text-indigo-400">{sub.code}</td>
                <td className="p-3">{sub.name}</td>
                <td className="p-3">{sub.credits}</td>
                <td className="p-3 text-gray-500">{sub.description}</td>
                <td className="flex gap-2 p-3">
                  <button onClick={() => openEdit(sub)} className="rounded bg-amber-50 px-2.5 py-1 text-xs text-amber-700">Sửa</button>
                  <button onClick={() => handleDelete(sub._id)} className="rounded bg-red-50 px-2.5 py-1 text-xs text-red-700">Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={fetchSubjects} />

      <Modal isOpen={modalOpen} title={editing ? 'Cập nhật Môn học' : 'Thêm Môn học mới'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-4">
          <input
            required
            placeholder="Mã môn (VD: INT1434)"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            className="w-full rounded-lg border p-2.5 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
          <input
            required
            placeholder="Tên môn học"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border p-2.5 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
          <input
            type="number"
            min={1}
            max={10}
            required
            value={form.credits}
            onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
            className="w-full rounded-lg border p-2.5 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
          <textarea
            placeholder="Mô tả môn học"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border p-2.5 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
          <button type="submit" className="w-full rounded-lg bg-indigo-600 py-2.5 font-medium text-white hover:bg-indigo-700">
            Lưu thông tin
          </button>
        </form>
      </Modal>
    </div>
  );
};
