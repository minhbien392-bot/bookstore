import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  AlertCircle,
  CheckCircle2,
  PauseCircle,
  Clock,
  Ban,
  Search,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import Pagination from '../../components/Pagination';
import { useToastStore } from '../../stores/useToastStore';
import {
  formatDateTime,
  formatVnd,
  getErrorMessage,
  toDatetimeLocal,
} from '../../utils/format';

function getVoucherStatusMeta(v) {
  if (!v.IsActive) {
    return {
      label: 'Tạm tắt',
      badgeClass: 'bg-base-200 text-[color:var(--hh-ink-500)] border-base-300',
      Icon: PauseCircle,
    };
  }
  const now = Date.now();
  const start = new Date(v.StartDate).getTime();
  const end = new Date(v.EndDate).getTime();
  if (Number.isFinite(end) && end < now) {
    return {
      label: 'Đã hết hạn',
      badgeClass: 'bg-red-100 text-red-900 border-red-300',
      Icon: Clock,
    };
  }
  if (Number.isFinite(start) && start > now) {
    return {
      label: 'Chưa bắt đầu',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      Icon: Clock,
    };
  }
  if (Number(v.UsedCount) >= Number(v.UsageLimit)) {
    return {
      label: 'Hết lượt dùng',
      badgeClass: 'bg-red-100 text-red-900 border-red-300',
      Icon: Ban,
    };
  }
  return {
    label: 'Hoạt động',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    Icon: CheckCircle2,
  };
}

const createDefaultForm = () => {
  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 86400000);
  return {
    Code: '',
    DiscountType: 'PERCENT',
    DiscountValue: 10,
    MinOrderValue: 0,
    MaxDiscount: '',
    StartDate: toDatetimeLocal(now),
    EndDate: toDatetimeLocal(nextMonth),
    UsageLimit: 50,
    IsActive: true,
  };
};

export default function AdminVouchersPage() {
  const showToast = useToastStore((s) => s.showToast);
  const formModalRef = useRef(null);
  const deleteModalRef = useRef(null);
  const fieldIds = {
    code: useId(),
    type: useId(),
    value: useId(),
    minOrder: useId(),
    maxDiscount: useId(),
    limit: useId(),
    startDate: useId(),
    endDate: useId(),
    active: useId(),
  };

  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const [editingVoucher, setEditingVoucher] = useState(null);
  const [form, setForm] = useState(createDefaultForm);
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [discardNotice, setDiscardNotice] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const isDirty = Boolean(initialSnapshot) && JSON.stringify(form) !== initialSnapshot;
  const pageSize = 12;

  const fetchVouchers = async () => {
    setLoading(true);
    try {
      const { data } = await axiosClient.get('/vouchers');
      setVouchers(data || []);
    } catch (err) {
      showToast(getErrorMessage(err, 'Không tải được danh sách voucher'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVouchers();
  }, []);

  const filteredVouchers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return vouchers;
    return vouchers.filter((v) => (v.Code || '').toLowerCase().includes(q));
  }, [vouchers, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredVouchers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedVouchers = useMemo(
    () => filteredVouchers.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredVouchers, safePage]
  );

  const openCreateModal = () => {
    const nextForm = createDefaultForm();
    setEditingVoucher(null);
    setForm(nextForm);
    setInitialSnapshot(JSON.stringify(nextForm));
    setDiscardNotice(false);
    setFormError('');
    formModalRef.current?.showModal();
  };

  const openEditModal = (v) => {
    const editForm = {
      Code: v.Code,
      DiscountType: v.DiscountType,
      DiscountValue: v.DiscountValue,
      MinOrderValue: v.MinOrderValue,
      MaxDiscount: v.MaxDiscount ?? '',
      StartDate: toDatetimeLocal(v.StartDate),
      EndDate: toDatetimeLocal(v.EndDate),
      UsageLimit: v.UsageLimit,
      IsActive: Boolean(v.IsActive),
    };
    setEditingVoucher(v);
    setForm(editForm);
    setInitialSnapshot(JSON.stringify(editForm));
    setDiscardNotice(false);
    setFormError('');
    formModalRef.current?.showModal();
  };

  const forceCloseFormModal = () => {
    setDiscardNotice(false);
    setFormError('');
    setInitialSnapshot('');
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
    setFormError('');

    const code = form.Code.trim().toUpperCase();
    if (!code) {
      setFormError('Mã voucher không được để trống');
      return;
    }

    const discountVal = Number(form.DiscountValue);
    if (!Number.isFinite(discountVal) || discountVal <= 0) {
      setFormError('Giá trị giảm giá phải lớn hơn 0');
      return;
    }
    if (form.DiscountType === 'PERCENT' && discountVal > 100) {
      setFormError('Phần trăm giảm giá không được vượt quá 100%');
      return;
    }

    const usageLimit = Number(form.UsageLimit);
    if (!Number.isFinite(usageLimit) || usageLimit < 1) {
      setFormError('Giới hạn lượt dùng phải ít nhất là 1');
      return;
    }

    const startDate = new Date(form.StartDate);
    const endDate = new Date(form.EndDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setFormError('Ngày bắt đầu hoặc ngày kết thúc không hợp lệ');
      return;
    }
    if (endDate <= startDate) {
      setFormError('Ngày kết thúc phải sau ngày bắt đầu');
      return;
    }

    setSaving(true);
    const payload = {
      Code: code,
      DiscountType: form.DiscountType,
      DiscountValue: discountVal,
      MinOrderValue: Number(form.MinOrderValue || 0),
      MaxDiscount:
        form.DiscountType === 'PERCENT' && form.MaxDiscount !== ''
          ? Number(form.MaxDiscount)
          : null,
      StartDate: startDate.toISOString(),
      EndDate: endDate.toISOString(),
      UsageLimit: usageLimit,
      IsActive: Boolean(form.IsActive),
    };

    try {
      if (editingVoucher) {
        await axiosClient.put(`/vouchers/${editingVoucher.Id}`, payload);
        showToast('Cập nhật voucher thành công', 'success');
      } else {
        await axiosClient.post('/vouchers', payload);
        showToast('Tạo voucher mới thành công', 'success');
      }
      forceCloseFormModal();
      await fetchVouchers();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Không thể lưu voucher'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await axiosClient.delete(`/vouchers/${deleteTarget.Id}`);
      showToast('Đã xóa voucher', 'success');
      deleteModalRef.current?.close();
      await fetchVouchers();
    } catch (err) {
      const msg = getErrorMessage(err, 'Không thể xóa voucher');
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
          Quản lý Voucher ({vouchers.length})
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
              placeholder="Tìm mã voucher..."
              aria-label="Tìm mã voucher"
              className="input input-bordered input-sm h-9 pl-9 pr-8 w-48 bg-base-100 rounded-xl"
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
            <span>Thêm Voucher</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : filteredVouchers.length === 0 ? (
        <div className="py-10 text-center text-sm text-[color:var(--hh-ink-500)]">
          {vouchers.length === 0
            ? 'Chưa có mã khuyến mãi nào được tạo.'
            : `Không tìm thấy voucher nào khớp với "${searchTerm}".`}
        </div>
      ) : (
        <div className="overflow-x-auto border border-base-300 rounded-xl">
          <table className="table table-sm">
            <thead className="bg-base-200/80 text-[color:var(--hh-ink-700)]">
              <tr>
                <th>Mã Code</th>
                <th>Mức giảm</th>
                <th>Đơn tối thiểu</th>
                <th>Thời gian hiệu lực</th>
                <th>Lượt dùng</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {pagedVouchers.map((v) => {
                const statusMeta = getVoucherStatusMeta(v);
                const StatusIcon = statusMeta.Icon;

                return (
                  <tr key={v.Id} className="hover:bg-base-200/40">
                    <td>
                      <code className="font-mono font-bold text-primary bg-[#E7F0EC] px-2 py-0.5 rounded-md">
                        {v.Code}
                      </code>
                    </td>
                    <td className="tabular-nums">
                      {v.DiscountType === 'PERCENT' ? (
                        <div>
                          <span className="font-semibold">{v.DiscountValue}%</span>
                          {v.MaxDiscount ? (
                            <span className="text-xs text-[color:var(--hh-ink-500)] block">
                              Tối đa {formatVnd(v.MaxDiscount)}
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <span className="font-semibold">{formatVnd(v.DiscountValue)}</span>
                      )}
                    </td>
                    <td className="tabular-nums">{formatVnd(v.MinOrderValue)}</td>
                    <td className="text-xs text-[color:var(--hh-ink-500)] whitespace-nowrap">
                      <div>Từ: {formatDateTime(v.StartDate)}</div>
                      <div>Đến: {formatDateTime(v.EndDate)}</div>
                    </td>
                    <td className="font-medium tabular-nums">
                      {v.UsedCount} / {v.UsageLimit}
                    </td>
                    <td>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${statusMeta.badgeClass}`}
                      >
                        <StatusIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{statusMeta.label}</span>
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(v)}
                          title={`Sửa voucher ${v.Code}`}
                          className="btn btn-ghost btn-xs h-8 min-w-8 rounded-lg hover:bg-base-200"
                          aria-label={`Sửa voucher ${v.Code}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget(v);
                            setDeleteError('');
                            deleteModalRef.current?.showModal();
                          }}
                          title={`Xóa voucher ${v.Code}`}
                          className="btn btn-ghost btn-xs h-8 min-w-8 rounded-lg text-error hover:bg-red-50"
                          aria-label={`Xóa voucher ${v.Code}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        ariaLabel="Phân trang danh sách Voucher"
        className="pt-2"
      />

      {/* Modal Thêm / Sửa Voucher */}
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
          setInitialSnapshot('');
        }}
        className="modal"
      >
        <div className="modal-box max-w-xl max-h-[90dvh] rounded-2xl border border-base-300 bg-base-100 p-0 flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-base-300 flex items-center justify-between gap-2 shrink-0">
            <h3 className="font-display font-bold text-lg">
              {editingVoucher ? `Cập nhật Voucher ${editingVoucher.Code}` : 'Thêm Voucher mới'}
            </h3>
            <button
              type="button"
              onClick={requestCloseFormModal}
              aria-label="Đóng hộp thoại voucher"
              className="btn btn-ghost btn-sm min-w-8 min-h-8 p-0 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0">
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {discardNotice && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label htmlFor={fieldIds.code} className="block text-xs font-semibold">
                    Mã Voucher *
                  </label>
                  <input
                    id={fieldIds.code}
                    type="text"
                    required
                    maxLength={50}
                    value={form.Code}
                    onChange={(e) => setForm({ ...form, Code: e.target.value })}
                    placeholder="SALE20"
                    className="input input-bordered input-sm h-9 w-full uppercase font-mono bg-base-100 rounded-xl"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={fieldIds.type} className="block text-xs font-semibold">
                    Loại giảm giá *
                  </label>
                  <select
                    id={fieldIds.type}
                    value={form.DiscountType}
                    onChange={(e) => setForm({ ...form, DiscountType: e.target.value })}
                    className="select select-bordered select-sm h-9 w-full bg-base-100 rounded-xl"
                  >
                    <option value="PERCENT">Phần trăm (%)</option>
                    <option value="FIXED">Số tiền cố định (VNĐ)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor={fieldIds.value} className="block text-xs font-semibold">
                    {form.DiscountType === 'PERCENT' ? 'Phần trăm giảm (1–100) *' : 'Số tiền giảm (VNĐ) *'}
                  </label>
                  <input
                    id={fieldIds.value}
                    type="number"
                    required
                    min={1}
                    max={form.DiscountType === 'PERCENT' ? 100 : undefined}
                    value={form.DiscountValue}
                    onChange={(e) => setForm({ ...form, DiscountValue: e.target.value })}
                    className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={fieldIds.minOrder} className="block text-xs font-semibold">
                    Giá trị đơn tối thiểu (VNĐ)
                  </label>
                  <input
                    id={fieldIds.minOrder}
                    type="number"
                    min={0}
                    value={form.MinOrderValue}
                    onChange={(e) => setForm({ ...form, MinOrderValue: e.target.value })}
                    className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl tabular-nums"
                  />
                </div>

                {form.DiscountType === 'PERCENT' && (
                  <div className="space-y-1">
                    <label htmlFor={fieldIds.maxDiscount} className="block text-xs font-semibold">
                      Giảm tối đa (VNĐ)
                    </label>
                    <input
                      id={fieldIds.maxDiscount}
                      type="number"
                      min={0}
                      value={form.MaxDiscount}
                      onChange={(e) => setForm({ ...form, MaxDiscount: e.target.value })}
                      placeholder="Không giới hạn"
                      className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl tabular-nums"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor={fieldIds.limit} className="block text-xs font-semibold">
                    Giới hạn lượt dùng *
                  </label>
                  <input
                    id={fieldIds.limit}
                    type="number"
                    required
                    min={1}
                    value={form.UsageLimit}
                    onChange={(e) => setForm({ ...form, UsageLimit: e.target.value })}
                    className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={fieldIds.startDate} className="block text-xs font-semibold">
                    Ngày bắt đầu *
                  </label>
                  <input
                    id={fieldIds.startDate}
                    type="datetime-local"
                    required
                    value={form.StartDate}
                    onChange={(e) => setForm({ ...form, StartDate: e.target.value })}
                    className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={fieldIds.endDate} className="block text-xs font-semibold">
                    Ngày kết thúc *
                  </label>
                  <input
                    id={fieldIds.endDate}
                    type="datetime-local"
                    required
                    value={form.EndDate}
                    onChange={(e) => setForm({ ...form, EndDate: e.target.value })}
                    className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl"
                  />
                </div>

                <div className="sm:col-span-2 pt-1">
                  <label htmlFor={fieldIds.active} className="inline-flex items-center gap-2.5 cursor-pointer">
                    <input
                      id={fieldIds.active}
                      type="checkbox"
                      checked={form.IsActive}
                      onChange={(e) => setForm({ ...form, IsActive: e.target.checked })}
                      className="checkbox checkbox-primary checkbox-sm"
                    />
                    <span className="text-sm font-medium">Kích hoạt voucher</span>
                  </label>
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
              <button type="submit" disabled={saving} className="btn btn-primary btn-sm rounded-xl">
                {saving ? 'Đang lưu...' : 'Lưu Voucher'}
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
          <h3 className="font-display font-bold text-lg text-error">Xác nhận xóa Voucher</h3>
          <p className="text-sm text-[color:var(--hh-ink-700)]">
            Bạn có chắc muốn xóa voucher <strong>{deleteTarget?.Code}</strong> không?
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
