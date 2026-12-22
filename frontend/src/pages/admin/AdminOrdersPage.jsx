import { useEffect, useRef, useState } from 'react';
import {
  Truck,
  CheckCircle2,
  XCircle,
  Eye,
  BookOpen,
  AlertTriangle,
  Clock,
  Wallet,
  X,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import Pagination from '../../components/Pagination';
import { useToastStore } from '../../stores/useToastStore';
import {
  formatDateTime,
  formatVnd,
  getErrorMessage,
  ORDER_STATUS_META,
} from '../../utils/format';

const STATUS_ICONS = {
  PENDING: Clock,
  SHIPPING: Truck,
  COMPLETED: CheckCircle2,
  CANCELLED: XCircle,
};

export default function AdminOrdersPage() {
  const showToast = useToastStore((s) => s.showToast);
  const detailModalRef = useRef(null);
  const cancelModalRef = useRef(null);

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [ordersData, setOrdersData] = useState({ orders: [], total: 0, page: 1, pages: 1 });
  const [kpi, setKpi] = useState({
    totalBooks: 0,
    lowStockBooks: 0,
    pendingOrders: 0,
    completedRevenue: 0,
    truncatedScope: false,
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelError, setCancelError] = useState('');

  const loadStats = async () => {
    setStatsLoading(true);
    try {
      const [booksRes, ordersAllRes] = await Promise.all([
        axiosClient.get('/books', { params: { limit: 100 } }),
        axiosClient.get('/orders', { params: { limit: 100 } }),
      ]);
      const books = booksRes.data?.books || [];
      const orders = ordersAllRes.data?.orders || [];

      setKpi({
        totalBooks: booksRes.data?.total ?? books.length,
        lowStockBooks: books.filter((b) => b.Stock <= 5).length,
        pendingOrders: orders.filter((o) => o.Status === 'PENDING').length,
        completedRevenue: orders
          .filter((o) => o.Status === 'COMPLETED')
          .reduce((sum, o) => sum + (o.TotalAmount || 0), 0),
        truncatedScope:
          (booksRes.data?.pages || 1) > 1 || (ordersAllRes.data?.pages || 1) > 1,
      });
    } catch {
      // Bỏ qua lỗi KPI phụ nếu bảng đơn hàng chính vẫn tải được
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (statusFilter) params.status = statusFilter;
      const { data } = await axiosClient.get('/orders', { params });
      setOrdersData(data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Không tải được danh sách đơn hàng'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, page]);

  const handleTransitionStatus = async (order, nextStatus) => {
    setUpdatingId(order.Id);
    setCancelError('');
    try {
      await axiosClient.patch(`/orders/${order.Id}/status`, { status: nextStatus });
      const nextLabel = ORDER_STATUS_META[nextStatus]?.label || nextStatus;
      showToast(`Đơn #${order.Id} đã chuyển sang "${nextLabel}"`, 'success');
      if (selectedOrder?.Id === order.Id) {
        setSelectedOrder((prev) => (prev ? { ...prev, Status: nextStatus } : null));
      }
      if (cancelTarget?.Id === order.Id) {
        cancelModalRef.current?.close();
        setCancelTarget(null);
      }
      await Promise.all([fetchOrders(), loadStats()]);
    } catch (err) {
      const message = getErrorMessage(err, 'Không thể cập nhật trạng thái đơn hàng');
      if (cancelTarget?.Id === order.Id) {
        setCancelError(message);
      }
      showToast(message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const openCancelConfirm = (order) => {
    setCancelTarget(order);
    setCancelError('');
    cancelModalRef.current?.showModal();
  };

  const openDetailModal = (order) => {
    setSelectedOrder(order);
    detailModalRef.current?.showModal();
  };

  return (
    <div className="space-y-5">
      {/* 4 Thẻ KPI Tổng quan */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="hh-surface-card p-4 flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-[color:var(--hh-ink-500)]">Tổng đầu sách</p>
              {statsLoading ? (
                <div className="skeleton h-7 w-16 rounded-md" />
              ) : (
                <p className="font-sans text-2xl font-bold text-base-content tabular-nums">
                  {kpi.totalBooks}
                </p>
              )}
            </div>
            <span className="size-10 rounded-xl bg-[#E7F0EC] text-primary flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>

          <div className="hh-surface-card p-4 flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-[color:var(--hh-ink-500)]">
                Sách sắp hết (≤ 5)
              </p>
              {statsLoading ? (
                <div className="skeleton h-7 w-16 rounded-md" />
              ) : (
                <p className="font-sans text-2xl font-bold text-[color:var(--hh-ochre-600)] tabular-nums">
                  {kpi.lowStockBooks}
                </p>
              )}
            </div>
            <span className="size-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>

          <div className="hh-surface-card p-4 flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-[color:var(--hh-ink-500)]">Đơn chờ xác nhận</p>
              {statsLoading ? (
                <div className="skeleton h-7 w-16 rounded-md" />
              ) : (
                <p className="font-sans text-2xl font-bold text-info tabular-nums">
                  {kpi.pendingOrders}
                </p>
              )}
            </div>
            <span className="size-10 rounded-xl bg-cyan-100 text-cyan-800 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>

          <div className="hh-surface-card p-4 flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-[color:var(--hh-ink-500)]">
                Doanh thu hoàn thành
              </p>
              {statsLoading ? (
                <div className="skeleton h-7 w-24 rounded-md" />
              ) : (
                <p className="font-sans text-xl font-bold text-[color:var(--hh-success-ink)] tabular-nums truncate">
                  {formatVnd(kpi.completedRevenue)}
                </p>
              )}
            </div>
            <span className="size-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>
        </div>
        {kpi.truncatedScope && (
          <p className="text-xs text-[color:var(--hh-ink-500)]">
            * Số liệu sắp hết, chờ duyệt và doanh thu được tổng hợp trên 100 bản ghi gần nhất.
          </p>
        )}
      </div>

      {/* Bộ lọc & Bảng Đơn hàng */}
      <div className="hh-surface-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-lg text-base-content tabular-nums">
            Danh sách Đơn hàng ({ordersData.total})
          </h2>
          <div className="flex items-center gap-2">
            <label
              htmlFor="admin-order-status"
              className="text-xs text-[color:var(--hh-ink-500)] whitespace-nowrap"
            >
              Trạng thái:
            </label>
            <select
              id="admin-order-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="select select-bordered select-sm h-9 bg-base-100 rounded-xl"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="PENDING">Chờ xác nhận</option>
              <option value="SHIPPING">Đang giao</option>
              <option value="COMPLETED">Hoàn thành</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-12 w-full rounded-xl" />
            ))}
          </div>
        ) : ordersData.orders.length === 0 ? (
          <div className="py-10 text-center space-y-2 text-[color:var(--hh-ink-500)]">
            <p className="text-sm font-medium">Không có đơn hàng nào phù hợp.</p>
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="md:hidden space-y-3">
              {ordersData.orders.map((order) => {
                const meta = ORDER_STATUS_META[order.Status] || {
                  label: order.Status,
                  badgeClass: 'bg-base-200 text-base-content border-base-300',
                };
                const StatusIcon = STATUS_ICONS[order.Status] || Clock;
                const isBusy = updatingId === order.Id;

                return (
                  <div
                    key={order.Id}
                    className="rounded-xl border border-base-300 bg-base-100 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-sm">Đơn #{order.Id}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        <StatusIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{meta.label}</span>
                      </span>
                    </div>
                    <div className="text-xs text-[color:var(--hh-ink-500)] space-y-0.5">
                      <div className="text-base-content font-medium">{order.Users?.FullName}</div>
                      <div>
                        Nhận: {order.ReceiverName} ({order.ReceiverPhone})
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span>{formatDateTime(order.CreatedAt)}</span>
                        <strong className="text-secondary text-sm tabular-nums">
                          {formatVnd(order.TotalAmount)}
                        </strong>
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5 pt-2 border-t border-base-200">
                      <button
                        type="button"
                        onClick={() => openDetailModal(order)}
                        className="btn btn-ghost btn-sm h-8 rounded-lg gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        Chi tiết
                      </button>
                      {order.Status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleTransitionStatus(order, 'SHIPPING')}
                            className="btn btn-info btn-sm h-8 rounded-lg text-white gap-1"
                          >
                            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                            Giao hàng
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openCancelConfirm(order)}
                            className="btn btn-error btn-sm h-8 rounded-lg text-white gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            Hủy
                          </button>
                        </>
                      )}
                      {order.Status === 'SHIPPING' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTransitionStatus(order, 'COMPLETED')}
                          className="btn btn-success btn-sm h-8 rounded-lg text-white gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Hoàn thành
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto border border-base-300 rounded-xl">
              <table className="table table-sm">
                <thead className="bg-base-200/80 text-[color:var(--hh-ink-700)]">
                  <tr>
                    <th>Mã ĐH</th>
                    <th>Khách hàng</th>
                    <th>Người nhận</th>
                    <th>Tổng tiền</th>
                    <th>Trạng thái</th>
                    <th>Ngày đặt</th>
                    <th className="text-right">Luồng xử lý</th>
                  </tr>
                </thead>
                <tbody>
                  {ordersData.orders.map((order) => {
                    const meta = ORDER_STATUS_META[order.Status] || {
                      label: order.Status,
                      badgeClass: 'bg-base-200 text-base-content border-base-300',
                    };
                    const StatusIcon = STATUS_ICONS[order.Status] || Clock;
                    const isBusy = updatingId === order.Id;

                    return (
                      <tr key={order.Id} className="hover:bg-base-200/40">
                        <td className="font-mono font-bold">#{order.Id}</td>
                        <td>
                          <div className="font-medium text-sm">{order.Users?.FullName}</div>
                          <div className="text-xs text-[color:var(--hh-ink-500)]">
                            {order.Users?.Email}
                          </div>
                        </td>
                        <td>
                          <div className="text-sm">{order.ReceiverName}</div>
                          <div className="text-xs text-[color:var(--hh-ink-500)] tabular-nums">
                            {order.ReceiverPhone}
                          </div>
                        </td>
                        <td className="font-semibold text-secondary tabular-nums whitespace-nowrap">
                          {formatVnd(order.TotalAmount)}
                        </td>
                        <td>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${meta.badgeClass}`}
                          >
                            <StatusIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{meta.label}</span>
                          </span>
                        </td>
                        <td className="text-xs text-[color:var(--hh-ink-500)] whitespace-nowrap">
                          {formatDateTime(order.CreatedAt)}
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openDetailModal(order)}
                              className="btn btn-ghost btn-xs h-8 px-2.5 rounded-lg gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              Chi tiết
                            </button>

                            {order.Status === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleTransitionStatus(order, 'SHIPPING')}
                                  className="btn btn-info btn-xs h-8 px-2.5 rounded-lg text-white gap-1"
                                >
                                  <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                                  Giao hàng
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => openCancelConfirm(order)}
                                  className="btn btn-error btn-xs h-8 px-2.5 rounded-lg text-white gap-1"
                                >
                                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                  Hủy
                                </button>
                              </>
                            )}

                            {order.Status === 'SHIPPING' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleTransitionStatus(order, 'COMPLETED')}
                                className="btn btn-success btn-xs h-8 px-2.5 rounded-lg text-white gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Hoàn thành
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <Pagination
          page={ordersData.page}
          totalPages={ordersData.pages}
          onPageChange={setPage}
          ariaLabel="Phân trang danh sách đơn hàng"
          className="pt-2"
        />
      </div>

      {/* Modal chi tiết đơn hàng */}
      <dialog ref={detailModalRef} onClose={() => setSelectedOrder(null)} className="modal">
        <div className="modal-box max-w-2xl rounded-2xl border border-base-300 bg-base-100">
          {selectedOrder && (() => {
            const detailMeta = ORDER_STATUS_META[selectedOrder.Status] || {
              label: selectedOrder.Status,
              badgeClass: 'bg-base-200 text-base-content border-base-300',
            };
            const DetailIcon = STATUS_ICONS[selectedOrder.Status] || Clock;
            const detailBusy = updatingId === selectedOrder.Id;

            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display font-bold text-lg">
                      Chi tiết đơn hàng <span className="font-mono">#{selectedOrder.Id}</span>
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${detailMeta.badgeClass}`}
                    >
                      <DetailIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{detailMeta.label}</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => detailModalRef.current?.close()}
                    aria-label="Đóng chi tiết đơn hàng"
                    className="btn btn-ghost btn-sm min-w-8 min-h-8 p-0 rounded-xl"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="bg-base-200/80 border border-base-300 rounded-xl p-3.5 text-sm space-y-1 break-words">
                  <p>
                    <strong>Khách hàng:</strong> {selectedOrder.Users?.FullName} (
                    {selectedOrder.Users?.Email})
                  </p>
                  <p>
                    <strong>Người nhận:</strong> {selectedOrder.ReceiverName} —{' '}
                    {selectedOrder.ReceiverPhone}
                  </p>
                  <p>
                    <strong>Địa chỉ:</strong> {selectedOrder.ShippingAddress}
                  </p>
                </div>

                <div className="overflow-x-auto border border-base-300 rounded-xl">
                  <table className="table table-xs">
                    <thead className="bg-base-200/80">
                      <tr>
                        <th>Sách</th>
                        <th className="text-center">SL</th>
                        <th className="text-right">Đơn giá</th>
                        <th className="text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.OrderItems?.map((item) => (
                        <tr key={item.Id}>
                          <td className="font-medium">{item.Books?.Title}</td>
                          <td className="text-center tabular-nums">{item.Quantity}</td>
                          <td className="text-right tabular-nums">
                            {formatVnd(item.PriceAtPurchase)}
                          </td>
                          <td className="text-right font-semibold tabular-nums">
                            {formatVnd(item.Quantity * item.PriceAtPurchase)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="text-sm text-right space-y-1 border-t border-base-300 pt-3 tabular-nums">
                  <div>Tạm tính: {formatVnd(selectedOrder.Subtotal)}</div>
                  <div className="text-[color:var(--hh-success-ink)] font-semibold">
                    Giảm giá {selectedOrder.Vouchers?.Code ? `(${selectedOrder.Vouchers.Code})` : ''}:
                    -{formatVnd(selectedOrder.DiscountAmount)}
                  </div>
                  <div className="text-base font-bold text-secondary">
                    Tổng thanh toán: {formatVnd(selectedOrder.TotalAmount)}
                  </div>
                </div>

                <div className="modal-action flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-base-200">
                  <div className="flex flex-wrap gap-2">
                    {selectedOrder.Status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          disabled={detailBusy}
                          onClick={() => handleTransitionStatus(selectedOrder, 'SHIPPING')}
                          className="btn btn-info btn-sm rounded-xl text-white gap-1.5"
                        >
                          <Truck className="w-4 h-4" aria-hidden="true" />
                          Chuyển Giao hàng
                        </button>
                        <button
                          type="button"
                          disabled={detailBusy}
                          onClick={() => openCancelConfirm(selectedOrder)}
                          className="btn btn-outline btn-error btn-sm rounded-xl gap-1.5"
                        >
                          <XCircle className="w-4 h-4" aria-hidden="true" />
                          Hủy đơn
                        </button>
                      </>
                    )}
                    {selectedOrder.Status === 'SHIPPING' && (
                      <button
                        type="button"
                        disabled={detailBusy}
                        onClick={() => handleTransitionStatus(selectedOrder, 'COMPLETED')}
                        className="btn btn-success btn-sm rounded-xl text-white gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Đánh dấu Hoàn thành
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => detailModalRef.current?.close()}
                    className="btn btn-ghost btn-sm rounded-xl"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
        <form method="dialog" className="modal-backdrop">
          <button type="submit">close</button>
        </form>
      </dialog>

      {/* Modal xác nhận hủy đơn hàng */}
      <dialog
        ref={cancelModalRef}
        onClose={() => {
          setCancelTarget(null);
          setCancelError('');
        }}
        className="modal"
      >
        <div className="modal-box rounded-2xl border border-base-300 bg-base-100 space-y-4">
          <h3 className="font-display font-bold text-lg flex items-center gap-2 text-error">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            Xác nhận hủy đơn hàng #{cancelTarget?.Id}
          </h3>
          <p className="text-sm text-[color:var(--hh-ink-700)] leading-relaxed">
            Bạn có chắc muốn hủy đơn hàng của <strong>{cancelTarget?.ReceiverName}</strong> không? Toàn bộ số lượng tồn kho sách và lượt sử dụng voucher (nếu có) sẽ được hoàn lại tự động.
          </p>
          {cancelError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900"
            >
              {cancelError}
            </div>
          )}
          <div className="modal-action">
            <button
              type="button"
              onClick={() => cancelModalRef.current?.close()}
              disabled={updatingId === cancelTarget?.Id}
              className="btn btn-ghost btn-sm rounded-xl"
            >
              Giữ lại đơn
            </button>
            <button
              type="button"
              onClick={() => cancelTarget && handleTransitionStatus(cancelTarget, 'CANCELLED')}
              disabled={updatingId === cancelTarget?.Id}
              className="btn btn-error btn-sm rounded-xl text-white"
            >
              {updatingId === cancelTarget?.Id ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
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
