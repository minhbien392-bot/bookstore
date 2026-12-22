import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, AlertCircle, Search, X } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import Pagination from '../../components/Pagination';
import { useToastStore } from '../../stores/useToastStore';
import { getErrorMessage } from '../../utils/format';

const RESOURCE_CONFIG = {
  authors: {
    title: 'Quản lý Tác giả',
    singular: 'tác giả',
    endpoint: '/authors',
    hasBio: true,
    maxNameLen: 150,
  },
  publishers: {
    title: 'Quản lý Nhà xuất bản',
    singular: 'nhà xuất bản',
    endpoint: '/publishers',
    hasBio: false,
    maxNameLen: 150,
  },
  categories: {
    title: 'Quản lý Thể loại',
    singular: 'thể loại',
    endpoint: '/categories',
    hasBio: false,
    maxNameLen: 100,
  },
};

export default function AdminCatalogPage({ resource }) {
  const config = RESOURCE_CONFIG[resource];
  const showToast = useToastStore((s) => s.showToast);
  const formModalRef = useRef(null);
  const deleteModalRef = useRef(null);
  const nameId = useId();
  const bioId = useId();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const [editingItem, setEditingItem] = useState(null);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [initialSnapshot, setInitialSnapshot] = useState(JSON.stringify({ name: '', bio: '' }));
  const [discardNotice, setDiscardNotice] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const isDirty = JSON.stringify({ name, bio }) !== initialSnapshot;
  const pageSize = 12;

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data } = await axiosClient.get(config.endpoint);
      setItems(data || []);
    } catch (err) {
      showToast(getErrorMessage(err, `Không tải được danh sách ${config.singular}`), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSearchTerm('');
    setPage(1);
    fetchItems();
  }, [resource]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        (item.Name || '').toLowerCase().includes(q) ||
        (item.Bio || '').toLowerCase().includes(q) ||
        String(item.Id) === q
    );
  }, [items, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(
    () => filteredItems.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredItems, safePage]
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setBio('');
    setInitialSnapshot(JSON.stringify({ name: '', bio: '' }));
    setDiscardNotice(false);
    setFormError('');
    formModalRef.current?.showModal();
  };

  const openEditModal = (item) => {
    const initName = item.Name || '';
    const initBio = item.Bio || '';
    setEditingItem(item);
    setName(initName);
    setBio(initBio);
    setInitialSnapshot(JSON.stringify({ name: initName, bio: initBio }));
    setDiscardNotice(false);
    setFormError('');
    formModalRef.current?.showModal();
  };

  const forceCloseFormModal = () => {
    setDiscardNotice(false);
    setFormError('');
    formModalRef.current?.close();
  };

  const requestCloseFormModal = () => {
    if (saving) return;
    if (isDirty) {
      setDiscardNotice(true);
      return;
    }
    forceCloseFormModal();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    const payload = { Name: name.trim() };
    if (config.hasBio) {
      payload.Bio = bio.trim() || null;
    }

    try {
      if (editingItem) {
        await axiosClient.put(`${config.endpoint}/${editingItem.Id}`, payload);
        showToast(`Cập nhật ${config.singular} thành công`, 'success');
      } else {
        await axiosClient.post(config.endpoint, payload);
        showToast(`Thêm ${config.singular} thành công`, 'success');
      }
      forceCloseFormModal();
      await fetchItems();
    } catch (err) {
      setFormError(getErrorMessage(err, `Không thể lưu ${config.singular}`));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await axiosClient.delete(`${config.endpoint}/${deleteTarget.Id}`);
      showToast(`Đã xóa ${config.singular}`, 'success');
      deleteModalRef.current?.close();
      await fetchItems();
    } catch (err) {
      const msg = getErrorMessage(err, `Không thể xóa ${config.singular}`);
      setDeleteError(msg);
      showToast(msg, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="hh-surface-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display font-bold text-lg text-base-content tabular-nums">
          {config.title} ({items.length})
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--hh-ink-500)] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder={`Tìm ${config.singular}...`}
              aria-label={`Tìm ${config.singular}`}
              className="input input-bordered input-sm h-9 pl-9 pr-8 w-52 bg-base-100 rounded-xl"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setPage(1);
                }}
                aria-label="Xóa từ khóa"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-6 min-h-6 inline-flex items-center justify-center text-[color:var(--hh-ink-500)] hover:text-base-content"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="btn btn-primary btn-sm h-9 rounded-xl gap-1.5 font-semibold"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Thêm {config.singular}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-10 text-center text-sm text-[color:var(--hh-ink-500)]">
          {items.length === 0
            ? `Chưa có ${config.singular} nào trong danh mục.`
            : `Không tìm thấy ${config.singular} phù hợp với "${searchTerm}".`}
        </div>
      ) : (
        <div className="overflow-x-auto border border-base-300 rounded-xl">
          <table className="table table-sm">
            <thead className="bg-base-200/80 text-[color:var(--hh-ink-700)]">
              <tr>
                <th>ID</th>
                <th>Tên {config.singular}</th>
                {config.hasBio && <th>Tiểu sử</th>}
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {pagedItems.map((item) => (
                <tr key={item.Id} className="hover:bg-base-200/40">
                  <td className="font-mono text-xs text-[color:var(--hh-ink-500)]">#{item.Id}</td>
                  <td className="font-semibold text-sm">{item.Name}</td>
                  {config.hasBio && (
                    <td className="text-xs text-[color:var(--hh-ink-500)] max-w-md">
                      <span className="line-clamp-2 leading-relaxed">{item.Bio || '—'}</span>
                    </td>
                  )}
                  <td>
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        title={`Sửa ${config.singular}`}
                        className="btn btn-ghost btn-xs h-8 min-w-8 rounded-lg hover:bg-base-200"
                        aria-label={`Sửa ${item.Name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteTarget(item);
                          setDeleteError('');
                          deleteModalRef.current?.showModal();
                        }}
                        title={`Xóa ${config.singular}`}
                        className="btn btn-ghost btn-xs h-8 min-w-8 rounded-lg text-error hover:bg-red-50"
                        aria-label={`Xóa ${item.Name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        ariaLabel={`Phân trang ${config.title}`}
        className="pt-2"
      />

      {/* Modal Thêm / Sửa */}
      <dialog
        ref={formModalRef}
        onCancel={(e) => {
          if (isDirty) {
            e.preventDefault();
            setDiscardNotice(true);
          }
        }}
        onClose={() => {
          setDiscardNotice(false);
          setFormError('');
        }}
        className="modal"
      >
        <div className="modal-box rounded-2xl border border-base-300 bg-base-100">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display font-bold text-lg">
              {editingItem ? `Cập nhật ${config.singular}` : `Thêm ${config.singular} mới`}
            </h3>
            <button
              type="button"
              onClick={requestCloseFormModal}
              aria-label="Đóng hộp thoại"
              className="btn btn-ghost btn-sm min-w-8 min-h-8 p-0 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSave} className="space-y-3.5">
            {discardNotice && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
              >
                <span className="font-medium">Thay đổi chưa lưu. Xác nhận đóng?</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDiscardNotice(false)}
                    className="btn btn-ghost btn-xs h-7 rounded-lg"
                  >
                    Tiếp tục sửa
                  </button>
                  <button
                    type="button"
                    onClick={forceCloseFormModal}
                    className="btn btn-warning btn-xs h-7 rounded-lg text-amber-950"
                  >
                    Bỏ lưu
                  </button>
                </div>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-error" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor={nameId} className="block text-xs font-semibold">
                Tên {config.singular} *
              </label>
              <input
                id={nameId}
                type="text"
                required
                maxLength={config.maxNameLen}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl"
              />
            </div>

            {config.hasBio && (
              <div className="space-y-1">
                <label htmlFor={bioId} className="block text-xs font-semibold">
                  Tiểu sử
                </label>
                <textarea
                  id={bioId}
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="textarea textarea-bordered textarea-sm w-full bg-base-100 rounded-xl"
                />
              </div>
            )}

            <div className="modal-action">
              <button
                type="button"
                onClick={requestCloseFormModal}
                className="btn btn-ghost btn-sm rounded-xl"
              >
                Hủy
              </button>
              <button type="submit" disabled={saving} className="btn btn-primary btn-sm rounded-xl">
                {saving ? 'Đang lưu...' : 'Lưu'}
              </button>
            </div>
          </form>
        </div>
        <div className="modal-backdrop">
          <button type="button" onClick={requestCloseFormModal} aria-label="Đóng hộp thoại">
            close
          </button>
        </div>
      </dialog>

      {/* Modal Xóa */}
      <dialog
        ref={deleteModalRef}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError('');
        }}
        className="modal"
      >
        <div className="modal-box rounded-2xl border border-base-300 bg-base-100 space-y-3">
          <h3 className="font-display font-bold text-lg text-error">
            Xác nhận xóa {config.singular}
          </h3>
          <p className="text-sm text-[color:var(--hh-ink-700)]">
            Bạn có chắc muốn xóa <strong>{deleteTarget?.Name}</strong> không?
          </p>
          {deleteError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900"
            >
              {deleteError}
            </div>
          )}
          <div className="modal-action">
            <button
              type="button"
              onClick={() => deleteModalRef.current?.close()}
              className="btn btn-ghost btn-sm rounded-xl"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className="btn btn-error btn-sm rounded-xl text-white"
            >
              {deleting ? 'Đang xóa...' : 'Xóa'}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button type="submit">close</button>
        </form>
      </dialog>
    </div>
  );
}
