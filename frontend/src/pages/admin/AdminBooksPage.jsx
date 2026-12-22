import { useEffect, useId, useRef, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  AlertCircle,
  BookOpen,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import BookCover from '../../components/BookCover';
import BookCoverUpload from '../../components/BookCoverUpload';
import Pagination from '../../components/Pagination';
import SearchableCatalogSelect from '../../components/SearchableCatalogSelect';
import { useToastStore } from '../../stores/useToastStore';
import { formatVnd, getErrorMessage } from '../../utils/format';

const EMPTY_FORM = {
  Title: '',
  ISBN: '',
  PublishYear: new Date().getFullYear(),
  Price: '',
  Stock: 10,
  AuthorId: '',
  PublisherId: '',
  CategoryId: '',
  CoverUrl: '',
  Description: '',
};

export default function AdminBooksPage() {
  const showToast = useToastStore((s) => s.showToast);
  const formModalRef = useRef(null);
  const deleteModalRef = useRef(null);
  const fieldIds = {
    title: useId(),
    isbn: useId(),
    year: useId(),
    price: useId(),
    stock: useId(),
    desc: useId(),
  };

  const [booksData, setBooksData] = useState({ books: [], total: 0, page: 1, pages: 1 });
  const [catalogs, setCatalogs] = useState({ authors: [], publishers: [], categories: [] });
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [editingBook, setEditingBook] = useState(null);
  const [modalKey, setModalKey] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [initialFormSnapshot, setInitialFormSnapshot] = useState(JSON.stringify(EMPTY_FORM));
  const [discardNotice, setDiscardNotice] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const isDirty = JSON.stringify(form) !== initialFormSnapshot;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCatalogs = async () => {
    try {
      const [authRes, pubRes, catRes] = await Promise.all([
        axiosClient.get('/authors'),
        axiosClient.get('/publishers'),
        axiosClient.get('/categories'),
      ]);
      setCatalogs({
        authors: authRes.data || [],
        publishers: pubRes.data || [],
        categories: catRes.data || [],
      });
    } catch {
      // handled on form submit if missing
    }
  };

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 12 };
      if (debouncedSearch) params.search = debouncedSearch;
      const { data } = await axiosClient.get('/books', { params });
      setBooksData(data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Không tải được danh sách sách'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalogs();
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [page, debouncedSearch]);

  const openCreateModal = () => {
    const cleanForm = { ...EMPTY_FORM };
    setEditingBook(null);
    setModalKey((k) => k + 1);
    setForm(cleanForm);
    setInitialFormSnapshot(JSON.stringify(cleanForm));
    setDiscardNotice(false);
    setFormError('');
    setUploadingCover(false);
    formModalRef.current?.showModal();
  };

  const openEditModal = (book) => {
    const editForm = {
      Title: book.Title,
      ISBN: book.ISBN,
      PublishYear: book.PublishYear,
      Price: book.Price,
      Stock: book.Stock,
      AuthorId: book.AuthorId,
      PublisherId: book.PublisherId,
      CategoryId: book.CategoryId,
      CoverUrl: book.CoverUrl || '',
      Description: book.Description || '',
    };
    setEditingBook(book);
    setModalKey((k) => k + 1);
    setForm(editForm);
    setInitialFormSnapshot(JSON.stringify(editForm));
    setDiscardNotice(false);
    setFormError('');
    setUploadingCover(false);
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

  const appendCatalogOption = (key) => (newItem) => {
    setCatalogs((prev) => {
      const exists = prev[key].some((item) => item.Id === newItem.Id);
      if (exists) return prev;
      return { ...prev, [key]: [...prev[key], newItem] };
    });
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    if (!form.AuthorId || !form.PublisherId || !form.CategoryId) {
      setFormError('Vui lòng chọn đầy đủ Tác giả, Nhà xuất bản và Thể loại');
      return;
    }
    setSaving(true);
    setFormError('');

    const payload = {
      Title: form.Title.trim(),
      ISBN: form.ISBN.trim(),
      PublishYear: Number(form.PublishYear),
      Price: Number(form.Price),
      Stock: Number(form.Stock),
      AuthorId: Number(form.AuthorId),
      PublisherId: Number(form.PublisherId),
      CategoryId: Number(form.CategoryId),
      CoverUrl: form.CoverUrl.trim() || null,
      Description: form.Description.trim() || null,
    };

    try {
      if (editingBook) {
        await axiosClient.put(`/books/${editingBook.Id}`, payload);
        showToast('Cập nhật sách thành công', 'success');
      } else {
        await axiosClient.post('/books', payload);
        showToast('Thêm sách mới thành công', 'success');
      }
      forceCloseFormModal();
      await fetchBooks();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Không thể lưu thông tin sách'));
    } finally {
      setSaving(false);
    }
  };

  const openDeleteModal = (book) => {
    setDeleteTarget(book);
    setDeleteError('');
    deleteModalRef.current?.showModal();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await axiosClient.delete(`/books/${deleteTarget.Id}`);
      showToast('Đã xóa sách', 'success');
      deleteModalRef.current?.close();
      await fetchBooks();
    } catch (err) {
      const msg = getErrorMessage(err, 'Không thể xóa sách');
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
          Kho Sách ({booksData.total})
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--hh-ink-500)] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tên sách / ISBN..."
              aria-label="Tìm tên sách hoặc mã ISBN"
              className="input input-bordered input-sm h-9 pl-9 pr-8 w-56 bg-base-100 rounded-xl"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedSearch('');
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
            <span>Thêm sách</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : booksData.books.length === 0 ? (
        <div className="py-10 text-center space-y-2 text-[#5E574E]">
          <BookOpen className="w-8 h-8 mx-auto opacity-60" aria-hidden="true" />
          <p className="text-sm font-medium">Chưa có cuốn sách nào khớp với tìm kiếm.</p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-base-300 rounded-xl">
          <table className="table table-sm">
            <thead className="bg-base-200/80 text-[#44403C]">
              <tr>
                <th>Sách / ISBN</th>
                <th>Tác giả / NXB / Thể loại</th>
                <th>Giá bán</th>
                <th>Tồn kho</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {booksData.books.map((book) => (
                <tr key={book.Id} className="hover:bg-base-200/40">
                  <td>
                    <div className="flex items-center gap-3">
                      <BookCover
                        src={book.CoverUrl}
                        alt={book.Title}
                        compact
                        className="w-10 aspect-[2/3] rounded-md shrink-0 border border-base-300"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm line-clamp-2 leading-snug">
                          {book.Title}
                        </div>
                        <div className="text-xs font-mono text-[color:var(--hh-ink-500)]">
                          #{book.Id} • ISBN: {book.ISBN} • {book.PublishYear}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="text-xs space-y-0.5 text-[#44403C]">
                    <div>
                      <span className="text-[#5E574E]">TG:</span> {book.Authors?.Name}
                    </div>
                    <div>
                      <span className="text-[#5E574E]">NXB:</span> {book.Publishers?.Name}
                    </div>
                    <div>
                      <span className="text-[#5E574E]">TL:</span> {book.Categories?.Name}
                    </div>
                  </td>
                  <td className="font-semibold text-secondary tabular-nums whitespace-nowrap">
                    {formatVnd(book.Price)}
                  </td>
                  <td>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                        book.Stock === 0
                          ? 'bg-red-100 text-red-900 border-red-300'
                          : book.Stock <= 5
                          ? 'bg-amber-100 text-amber-900 border-amber-300'
                          : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      }`}
                    >
                      {book.Stock === 0 ? 'Hết (0)' : `Còn ${book.Stock}`}
                    </span>
                  </td>
                  <td>
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(book)}
                        title="Sửa sách"
                        className="btn btn-ghost btn-xs h-8 min-w-8 rounded-lg hover:bg-base-200"
                        aria-label={`Sửa sách ${book.Title}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(book)}
                        title="Xóa sách"
                        className="btn btn-ghost btn-xs h-8 min-w-8 rounded-lg text-error hover:bg-red-50"
                        aria-label={`Xóa sách ${book.Title}`}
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
        page={booksData.page}
        totalPages={booksData.pages}
        onPageChange={setPage}
        ariaLabel="Phân trang kho sách"
        className="pt-2"
      />

      {/* Modal Thêm / Sửa Sách (giữ nguyên + Thêm nhanh và upload ảnh bìa Cloudinary) */}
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
        <div className="modal-box max-w-2xl max-h-[90dvh] rounded-2xl border border-base-300 bg-base-100 p-0 flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-base-300 flex items-center justify-between gap-3 bg-base-100 shrink-0">
            <h3 className="font-display font-bold text-lg">
              {editingBook ? `Cập nhật sách #${editingBook.Id}` : 'Thêm sách mới'}
            </h3>
            <button
              type="button"
              onClick={requestCloseFormModal}
              aria-label="Đóng hộp thoại sách"
              className="btn btn-ghost btn-sm min-w-8 min-h-8 p-0 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveBook} className="flex flex-col flex-1 min-h-0">
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {discardNotice && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs sm:text-sm text-amber-950"
                >
                  <span className="font-medium">
                    Bạn có thay đổi chưa lưu. Xác nhận đóng và hủy thay đổi?
                  </span>
                  <div className="flex gap-1.5 shrink-0">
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
                      Đóng & Bỏ lưu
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor={fieldIds.title} className="block text-xs font-semibold">
                    Tên sách *
                  </label>
                  <input
                    id={fieldIds.title}
                    type="text"
                    required
                    value={form.Title}
                    onChange={(e) => setForm({ ...form, Title: e.target.value })}
                    className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={fieldIds.isbn} className="block text-xs font-semibold">
                    Mã ISBN *
                  </label>
                  <input
                    id={fieldIds.isbn}
                    type="text"
                    required
                    maxLength={20}
                    value={form.ISBN}
                    onChange={(e) => setForm({ ...form, ISBN: e.target.value })}
                    className="input input-bordered input-sm h-9 w-full font-mono bg-base-100 rounded-xl"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={fieldIds.year} className="block text-xs font-semibold">
                    Năm xuất bản *
                  </label>
                  <input
                    id={fieldIds.year}
                    type="number"
                    required
                    min={1000}
                    max={new Date().getFullYear() + 1}
                    value={form.PublishYear}
                    onChange={(e) => setForm({ ...form, PublishYear: e.target.value })}
                    className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={fieldIds.price} className="block text-xs font-semibold">
                    Giá bán (VNĐ) *
                  </label>
                  <input
                    id={fieldIds.price}
                    type="number"
                    required
                    min={0}
                    value={form.Price}
                    onChange={(e) => setForm({ ...form, Price: e.target.value })}
                    className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={fieldIds.stock} className="block text-xs font-semibold">
                    Số lượng tồn kho *
                  </label>
                  <input
                    id={fieldIds.stock}
                    type="number"
                    required
                    min={0}
                    value={form.Stock}
                    onChange={(e) => setForm({ ...form, Stock: e.target.value })}
                    className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl tabular-nums"
                  />
                </div>

                <div className="sm:col-span-2">
                  <SearchableCatalogSelect
                    key={`author-${modalKey}`}
                    label="Tác giả"
                    entityLabel="tác giả"
                    endpoint="/authors"
                    placeholder="-- Chọn tác giả --"
                    maxLength={150}
                    hasBio
                    options={catalogs.authors}
                    value={form.AuthorId}
                    onChange={(id) => setForm((prev) => ({ ...prev, AuthorId: id }))}
                    onItemCreated={appendCatalogOption('authors')}
                  />
                </div>

                <div className="sm:col-span-2">
                  <SearchableCatalogSelect
                    key={`publisher-${modalKey}`}
                    label="Nhà xuất bản"
                    entityLabel="nhà xuất bản"
                    endpoint="/publishers"
                    placeholder="-- Chọn NXB --"
                    maxLength={150}
                    options={catalogs.publishers}
                    value={form.PublisherId}
                    onChange={(id) => setForm((prev) => ({ ...prev, PublisherId: id }))}
                    onItemCreated={appendCatalogOption('publishers')}
                  />
                </div>

                <div className="sm:col-span-2">
                  <SearchableCatalogSelect
                    key={`category-${modalKey}`}
                    label="Thể loại"
                    entityLabel="thể loại"
                    endpoint="/categories"
                    placeholder="-- Chọn thể loại --"
                    maxLength={100}
                    options={catalogs.categories}
                    value={form.CategoryId}
                    onChange={(id) => setForm((prev) => ({ ...prev, CategoryId: id }))}
                    onItemCreated={appendCatalogOption('categories')}
                  />
                </div>

                <div className="sm:col-span-2">
                  <BookCoverUpload
                    key={`cover-${modalKey}`}
                    value={form.CoverUrl}
                    onChange={(url) => setForm((prev) => ({ ...prev, CoverUrl: url }))}
                    onUploadingChange={setUploadingCover}
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor={fieldIds.desc} className="block text-xs font-semibold">
                    Mô tả
                  </label>
                  <textarea
                    id={fieldIds.desc}
                    rows={3}
                    value={form.Description}
                    onChange={(e) => setForm({ ...form, Description: e.target.value })}
                    className="textarea textarea-bordered textarea-sm w-full bg-base-100 rounded-xl"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-base-300 bg-base-100 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={requestCloseFormModal}
                className="btn btn-ghost btn-sm rounded-xl"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving || uploadingCover}
                className="btn btn-primary btn-sm rounded-xl"
              >
                {saving ? 'Đang lưu...' : uploadingCover ? 'Đang tải ảnh...' : 'Lưu thông tin'}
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

      {/* Modal xác nhận xóa sách */}
      <dialog
        ref={deleteModalRef}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError('');
        }}
        className="modal"
      >
        <div className="modal-box rounded-2xl border border-base-300 bg-base-100 space-y-3">
          <h3 className="font-display font-bold text-lg text-error">Xác nhận xóa sách</h3>
          <p className="text-sm text-[color:var(--hh-ink-700)]">
            Bạn có chắc muốn xóa cuốn <strong>{deleteTarget?.Title}</strong> không?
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
