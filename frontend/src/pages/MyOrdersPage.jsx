import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  XCircle,
  Star,
  AlertTriangle,
  Clock,
  Truck,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import BookCover from '../components/BookCover';
import Pagination from '../components/Pagination';
import { useToastStore } from '../stores/useToastStore';
import {
  formatDateTime,
  formatVnd,
  getErrorMessage,
  ORDER_STATUS_META,
} from '../utils/format';

const STATUS_TABS = [
  { key: '', label: 'Tất cả' },
  { key: 'PENDING', label: 'Chờ xác nhận' },
  { key: 'SHIPPING', label: 'Đang giao' },
  { key: 'COMPLETED', label: 'Hoàn thành' },
  { key: 'CANCELLED', label: 'Đã hủy' },
];

const FLOW_STEPS = [
  { key: 'PENDING', label: 'Chờ xác nhận', icon: Clock },
  { key: 'SHIPPING', label: 'Đang giao hàng', icon: Truck },
  { key: 'COMPLETED', label: 'Hoàn thành', icon: CheckCircle2 },
];

function OrderProgressBar({ status }) {
  if (status === 'CANCELLED') {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-900">
        <XCircle className="w-4 h-4 text-error shrink-0" aria-hidden="true" />
        <span>
          <strong>Đơn hàng đã hủy.</strong> Tồn kho sách và lượt sử dụng voucher đã được hoàn lại.
        </span>
      </div>
    );
  }

  const activeIdx = ORDER_STATUS_META[status]?.stepIndex ?? 0;

  return (
    <div className="bg-base-200/70 border border-base-300 rounded-xl px-4 py-3">
      <ol
        aria-label="Tiến trình giao hàng"
        className="flex flex-col gap-2.5 sm:grid sm:grid-cols-3 sm:gap-3"
      >
        {FLOW_STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isCompleted = idx < activeIdx || (status === 'COMPLETED' && idx === 2);
          const isCurrent = idx === activeIdx && status !== 'COMPLETED';

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? 'step' : undefined}
              className="flex items-center gap-2.5 min-w-0"
            >
              <span
                className={`size-7 rounded-full flex items-center justify-center shrink-0 border text-xs font-bold ${
                  isCompleted
                    ? 'bg-primary text-primary-content border-primary'
                    : isCurrent
                    ? 'bg-amber-100 text-amber-900 border-amber-400'
                    : 'bg-base-100 text-[color:var(--hh-ink-500)] border-base-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span
                className={`text-xs leading-snug ${
                  isCompleted || isCurrent
                    ? 'font-semibold text-base-content'
                    : 'text-[color:var(--hh-ink-500)]'
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const STATUS_ICONS = {
  PENDING: Clock,
  SHIPPING: Truck,
  COMPLETED: CheckCircle2,
  CANCELLED: XCircle,
};

export default function MyOrdersPage() {
  const showToast = useToastStore((s) => s.showToast);
  const cancelModalRef = useRef(null);

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [ordersData, setOrdersData] = useState({ orders: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      const { data } = await axiosClient.get('/orders/my-orders', { params });
      setOrdersData(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được lịch sử đơn hàng'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, page]);

  const openCancelModal = (order) => {
    setCancelTarget(order);
    cancelModalRef.current?.showModal();
  };

  const closeCancelModal = () => {
    cancelModalRef.current?.close();
    setCancelTarget(null);
  };

  const confirmCancelOrder = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await axiosClient.patch(`/orders/${cancelTarget.Id}/cancel`);
      showToast(`Đã hủy đơn hàng #${cancelTarget.Id} và hoàn lại tồn kho`, 'success');
      closeCancelModal();
      await fetchOrders();
    } catch (err) {
      showToast(getErrorMessage(err, 'Không thể hủy đơn hàng'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-base-300">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2.5 text-base-content">
            <Package className="w-7 h-7 text-primary" aria-hidden="true" />
            <span>Lịch sử đơn hàng của tôi</span>
          </h1>
          <p className="text-sm text-[#5E574E] mt-1">
            Theo dõi tiến trình vận chuyển, hủy đơn đang chờ xác nhận hoặc gửi đánh giá khi hoàn thành.
          </p>
        </div>

        <Link to="/books" className="btn btn-outline btn-sm rounded-xl border-base-300 bg-base-100 gap-1.5">
          <span>Tiếp tục mua sách</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Tabs lọc trạng thái */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo trạng thái đơn hàng">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key || 'ALL'}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStatusFilter(tab.key);
                setPage(1);
              }}
              className={`btn btn-sm rounded-xl font-medium ${
                active
                  ? 'btn-primary font-semibold'
                  : 'bg-base-100 border border-base-300 hover:bg-base-200 text-base-content'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchOrders}
            className="btn btn-xs bg-red-700 hover:bg-red-800 text-white border-none rounded-lg gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Thử lại
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="hh-surface-card p-5 space-y-4">
              <div className="skeleton h-6 w-48 rounded-md" />
              <div className="skeleton h-12 w-full rounded-xl" />
              <div className="skeleton h-20 w-full rounded-xl" />
            </div>
          ))}
        </div>
      ) : ordersData.orders.length === 0 ? (
        <div className="hh-surface-card p-10 text-center space-y-4">
          <Package className="w-9 h-9 text-primary mx-auto" strokeWidth={1.5} aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-base-content">
              Chưa có đơn hàng nào trong mục này
            </h2>
            <p className="text-sm text-[color:var(--hh-ink-500)]">
              Hãy khám phá tủ sách và đặt đơn hàng đầu tiên của bạn.
            </p>
          </div>
          <Link to="/books" className="btn btn-primary btn-sm rounded-xl">
            Mua sắm ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {ordersData.orders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.Status] || {
              label: order.Status,
              badgeClass: 'bg-base-200 text-base-content border-base-300',
            };
            const StatusIcon = STATUS_ICONS[order.Status] || Clock;

            return (
              <article key={order.Id} className="hh-surface-card p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-base-300">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display font-bold text-lg text-base-content">
                        Đơn hàng <span className="font-mono">#{order.Id}</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{statusMeta.label}</span>
                      </span>
                    </div>
                    <p className="text-xs text-[color:var(--hh-ink-500)] break-words">
                      Đặt lúc: {formatDateTime(order.CreatedAt)} • Giao tới:{' '}
                      <strong className="text-base-content">{order.ReceiverName}</strong> (
                      {order.ReceiverPhone}) — {order.ShippingAddress}
                    </p>
                  </div>

                  {order.Status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => openCancelModal(order)}
                      className="btn btn-outline btn-error btn-sm min-h-9 px-3 rounded-lg gap-1 shrink-0"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Hủy đơn
                    </button>
                  )}
                </div>

                {/* Thanh tiến trình trạng thái */}
                <OrderProgressBar status={order.Status} />

                <div className="divide-y divide-base-300/70">
                  {order.OrderItems?.map((item) => (
                    <div
                      key={item.Id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <Link to={`/books/${item.BookId}`} className="shrink-0">
                          <BookCover
                            src={item.Books?.CoverUrl}
                            alt={item.Books?.Title}
                            compact
                            className="w-12 aspect-[2/3] rounded-md border border-base-300"
                          />
                        </Link>
                        <div className="min-w-0 space-y-0.5">
                          <Link
                            to={`/books/${item.BookId}`}
                            className="font-semibold text-sm hover:text-primary line-clamp-1 transition-colors"
                          >
                            {item.Books?.Title || `Sách #${item.BookId}`}
                          </Link>
                          <p className="text-xs text-[#5E574E] tabular-nums">
                            SL: {item.Quantity} × {formatVnd(item.PriceAtPurchase)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-sm tabular-nums">
                          {formatVnd(item.Quantity * item.PriceAtPurchase)}
                        </span>
                        {order.Status === 'COMPLETED' && (
                          <Link
                            to={`/books/${item.BookId}#reviews`}
                            className="btn btn-outline btn-sm min-h-9 rounded-lg border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 gap-1"
                          >
                            <Star
                              className="w-3.5 h-3.5 fill-[#E09F2D] text-[#C87D1A]"
                              aria-hidden="true"
                            />
                            Đánh giá
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-base-300 text-sm">
                  <div className="text-[color:var(--hh-ink-500)]">
                    {order.Vouchers?.Code && (
                      <span>
                        Voucher:{' '}
                        <code className="font-mono font-semibold text-primary bg-[#E7F0EC] px-2 py-0.5 rounded-md text-xs">
                          {order.Vouchers.Code}
                        </code>{' '}
                        <span className="text-[color:var(--hh-success-ink)] font-semibold tabular-nums">
                          (-{formatVnd(order.DiscountAmount)})
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-4 tabular-nums">
                    <span className="text-xs text-[color:var(--hh-ink-500)]">
                      Tạm tính: {formatVnd(order.Subtotal)}
                    </span>
                    <span className="font-sans font-bold text-lg text-secondary">
                      Tổng: {formatVnd(order.TotalAmount)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}

          <Pagination
            page={ordersData.page}
            totalPages={ordersData.pages}
            onPageChange={setPage}
            ariaLabel="Phân trang lịch sử đơn hàng"
            className="pt-2"
          />
        </div>
      )}

      {/* Modal xác nhận hủy đơn PENDING */}
      <dialog ref={cancelModalRef} onClose={() => setCancelTarget(null)} className="modal">
        <div className="modal-box rounded-2xl border border-base-300 bg-base-100">
          <h3 className="font-display font-bold text-lg flex items-center gap-2 text-error">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            Xác nhận hủy đơn hàng #{cancelTarget?.Id}
          </h3>
          <p className="py-4 text-sm text-[#44403C] leading-relaxed">
            Bạn có chắc muốn hủy đơn hàng này không? Tồn kho sách và lượt sử dụng voucher (nếu có) sẽ được hoàn lại tự động.
          </p>
          <div className="modal-action">
            <button
              type="button"
              onClick={closeCancelModal}
              className="btn btn-ghost btn-sm rounded-xl"
            >
              Giữ lại đơn
            </button>
            <button
              type="button"
              onClick={confirmCancelOrder}
              disabled={cancelling}
              className="btn btn-error btn-sm rounded-xl text-white"
            >
              {cancelling ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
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
