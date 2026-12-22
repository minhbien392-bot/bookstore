import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Trash2,
  TicketPercent,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Lock,
  X,
  Truck,
  Clock,
  RotateCcw,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import BookCover from '../components/BookCover';
import { useCartStore } from '../stores/useCartStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useToastStore } from '../stores/useToastStore';
import { formatVnd, getErrorMessage, ORDER_STATUS_META } from '../utils/format';

const DRAFT_STORAGE_KEY = 'hihi_checkout_draft';
const LAST_ORDER_KEY = 'hihi_last_created_order';

function readCheckoutDraft(defaultName = '') {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return { receiverName: defaultName, receiverPhone: '', shippingAddress: '', voucherInput: '' };
    const parsed = JSON.parse(raw);
    return {
      receiverName: parsed.receiverName || defaultName,
      receiverPhone: parsed.receiverPhone || '',
      shippingAddress: parsed.shippingAddress || '',
      voucherInput: parsed.voucherInput || '',
    };
  } catch {
    return { receiverName: defaultName, receiverPhone: '', shippingAddress: '', voucherInput: '' };
  }
}

function readSavedOrderReceipt() {
  try {
    const raw = sessionStorage.getItem(LAST_ORDER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function CartCheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { items, addItem, updateQuantity, removeItem, clearCart } = useCartStore();
  const { user, token } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const initialDraft = readCheckoutDraft(user?.fullName || '');

  const [receiverName, setReceiverName] = useState(initialDraft.receiverName);
  const [receiverPhone, setReceiverPhone] = useState(initialDraft.receiverPhone);
  const [shippingAddress, setShippingAddress] = useState(initialDraft.shippingAddress);

  const [voucherInput, setVoucherInput] = useState(initialDraft.voucherInput);
  const [voucherResult, setVoucherResult] = useState(null);
  const [voucherError, setVoucherError] = useState('');
  const [checkingVoucher, setCheckingVoucher] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [createdOrder, setCreatedOrder] = useState(() =>
    items.length === 0 ? readSavedOrderReceipt() : null
  );
  const [lastRemoved, setLastRemoved] = useState(null);
  const [syncAlerts, setSyncAlerts] = useState([]);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    if (user?.fullName && !receiverName) {
      setReceiverName(user.fullName);
    }
  }, [user?.fullName]);

  // Lưu bản nháp thông tin nhận hàng để không bị mất khi chuyển sang trang Đăng nhập
  useEffect(() => {
    if (items.length === 0) return;
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ receiverName, receiverPhone, shippingAddress, voucherInput })
      );
    } catch {
      // Bỏ qua lỗi bộ nhớ phiên
    }
  }, [items.length, receiverName, receiverPhone, shippingAddress, voucherInput]);

  // Xóa receipt cũ nếu khách đã thêm sản phẩm mới vào giỏ
  useEffect(() => {
    if (items.length > 0 && createdOrder) {
      setCreatedOrder(null);
      try {
        sessionStorage.removeItem(LAST_ORDER_KEY);
      } catch {
        // noop
      }
    }
  }, [items.length, createdOrder]);

  // Kiểm tra đồng bộ giá và tồn kho thực tế từ máy chủ khi mở giỏ hàng
  useEffect(() => {
    if (items.length === 0) return;
    let ignore = false;

    Promise.allSettled(items.map((item) => axiosClient.get(`/books/${item.bookId}`))).then(
      (results) => {
        if (ignore) return;
        const notices = [];
        results.forEach((res, idx) => {
          if (res.status !== 'fulfilled') return;
          const liveBook = res.value.data;
          const cartItem = items[idx];
          if (!liveBook || !cartItem) return;

          const liveStock = Number(liveBook.Stock ?? 0);
          if (liveStock <= 0) {
            notices.push(`"${cartItem.title}" hiện tạm hết hàng. Vui lòng xóa khỏi giỏ trước khi đặt.`);
          } else if (cartItem.quantity > liveStock) {
            updateQuantity(cartItem.bookId, liveStock);
            notices.push(`Số lượng "${cartItem.title}" đã được điều chỉnh về tối đa còn lại (${liveStock} cuốn).`);
          }
          if (Number(liveBook.Price) !== Number(cartItem.price)) {
            notices.push(
              `Giá bán "${cartItem.title}" đã cập nhật từ ${formatVnd(cartItem.price)} thành ${formatVnd(liveBook.Price)}.`
            );
          }
        });
        setSyncAlerts(notices);
      }
    );

    return () => {
      ignore = true;
    };
  }, [items.length]);

  // Xóa preview/lỗi voucher cũ nếu giỏ hàng thay đổi tổng tiền
  useEffect(() => {
    if (voucherResult && voucherResult.subtotal !== subtotal) {
      setVoucherResult(null);
    }
    if (voucherError) {
      setVoucherError('');
    }
  }, [subtotal]);

  const handleApplyVoucher = async () => {
    const code = voucherInput.trim().toUpperCase();
    setVoucherError('');
    setVoucherResult(null);

    if (!code) {
      setVoucherError('Vui lòng nhập mã voucher');
      return;
    }
    if (!token) {
      setVoucherError('Vui lòng đăng nhập để kiểm tra và áp dụng mã voucher');
      return;
    }

    setCheckingVoucher(true);
    try {
      const { data } = await axiosClient.post('/vouchers/preview', {
        voucherCode: code,
        subtotal,
      });
      setVoucherResult(data);
      setVoucherInput(data.code);
      showToast(`Áp dụng mã ${data.code} thành công!`, 'success');
    } catch (err) {
      setVoucherError(getErrorMessage(err, 'Mã voucher không hợp lệ'));
    } finally {
      setCheckingVoucher(false);
    }
  };

  const handleClearVoucher = () => {
    setVoucherInput('');
    setVoucherResult(null);
    setVoucherError('');
  };

  const handleRemoveCartItem = (item) => {
    setLastRemoved(item);
    removeItem(item.bookId);
    showToast(`Đã xóa "${item.title}" khỏi giỏ hàng`, 'info');
  };

  const handleUndoRemove = () => {
    if (!lastRemoved) return;
    addItem(
      {
        Id: lastRemoved.bookId,
        Title: lastRemoved.title,
        Price: lastRemoved.price,
        Stock: lastRemoved.stock,
        CoverUrl: lastRemoved.coverUrl,
        Authors: { Name: lastRemoved.authorName },
      },
      lastRemoved.quantity
    );
    setLastRemoved(null);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setOrderError('');

    if (!token || !user) {
      showToast('Vui lòng đăng nhập để tiếp tục đặt hàng (thông tin đã được giữ lại)', 'warning');
      navigate('/login', { state: { from: location } });
      return;
    }

    const cleanPhone = receiverPhone.trim().replace(/\s+/g, '');
    if (!/^(0|\+84)\d{8,10}$/.test(cleanPhone)) {
      setOrderError('Số điện thoại chưa đúng định dạng (VD: 0901234567)');
      return;
    }

    const typedVoucher = voucherInput.trim().toUpperCase();
    if (typedVoucher && (!voucherResult || voucherResult.code !== typedVoucher)) {
      setOrderError('Bạn đã nhập mã voucher nhưng chưa bấm Áp dụng. Hãy bấm Áp dụng hoặc xóa mã trước khi đặt hàng.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        receiverName: receiverName.trim(),
        receiverPhone: cleanPhone,
        shippingAddress: shippingAddress.trim(),
        items: items.map((item) => ({
          bookId: item.bookId,
          quantity: item.quantity,
        })),
      };

      if (voucherResult?.code) {
        payload.voucherCode = voucherResult.code;
      }

      const { data } = await axiosClient.post('/orders', payload);
      clearCart();
      setLastRemoved(null);
      try {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(data));
      } catch {
        // noop
      }
      setCreatedOrder(data);
      showToast(`Đặt hàng #${data.Id} thành công!`, 'success');
    } catch (err) {
      setOrderError(getErrorMessage(err, 'Không thể tạo đơn hàng'));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    const statusMeta = ORDER_STATUS_META[createdOrder.Status] || {
      label: createdOrder.Status,
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    };

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="hh-surface-card p-6 sm:p-10 text-center space-y-6">
          <div className="inline-flex p-4 rounded-full bg-emerald-50 text-success border border-emerald-200 mx-auto">
            <CheckCircle2 className="w-12 h-12" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-base-content">
              Đặt hàng thành công!
            </h1>
            <p className="text-sm text-[#44403C] leading-relaxed max-w-md mx-auto">
              Đơn hàng{' '}
              <strong className="font-mono text-base-content">#{createdOrder.Id}</strong> đã được ghi nhận với trạng thái{' '}
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{statusMeta.label}</span>
              </span>
              . Email xác nhận đang được gửi tới hộp thư của bạn.
            </p>
          </div>

          <div className="bg-base-200/80 border border-base-300 rounded-2xl p-4 sm:p-5 text-sm space-y-2.5 text-left">
            <div className="flex justify-between gap-2">
              <span className="text-[#5E574E]">Người nhận:</span>
              <strong className="text-base-content text-right">
                {createdOrder.ReceiverName} ({createdOrder.ReceiverPhone})
              </strong>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#5E574E]">Địa chỉ giao:</span>
              <span className="text-base-content text-right max-w-xs">
                {createdOrder.ShippingAddress}
              </span>
            </div>
            <div className="flex justify-between gap-2 pt-2 border-t border-base-300">
              <span className="text-[#5E574E]">Tạm tính:</span>
              <span className="tabular-nums">{formatVnd(createdOrder.Subtotal)}</span>
            </div>
            <div className="flex justify-between gap-2 text-[color:var(--hh-success-ink)] font-semibold">
              <span>Giảm giá voucher:</span>
              <span className="tabular-nums">-{formatVnd(createdOrder.DiscountAmount)}</span>
            </div>
            <div className="flex justify-between gap-2 text-base font-bold pt-2 border-t border-base-300">
              <span>Tổng thanh toán:</span>
              <span className="font-sans text-lg font-extrabold text-secondary tabular-nums">
                {formatVnd(createdOrder.TotalAmount)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link to="/orders" className="btn btn-primary rounded-xl px-5 font-semibold">
              Xem lịch sử đơn hàng
            </Link>
            <Link
              to="/books"
              onClick={() => {
                try {
                  sessionStorage.removeItem(LAST_ORDER_KEY);
                } catch {
                  // noop
                }
              }}
              className="btn btn-outline rounded-xl px-5 border-base-300"
            >
              Tiếp tục chọn sách
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 space-y-4">
        {lastRemoved && (
          <div className="hh-surface-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm bg-base-100">
            <span className="text-[color:var(--hh-ink-700)]">
              Đã xóa <strong>"{lastRemoved.title}"</strong> khỏi giỏ hàng.
            </span>
            <button
              type="button"
              onClick={handleUndoRemove}
              className="btn btn-outline btn-primary btn-sm rounded-xl gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Hoàn tác
            </button>
          </div>
        )}
        <div className="hh-surface-card p-8 sm:p-10 text-center space-y-4">
          <ShoppingBag className="w-10 h-10 text-primary mx-auto" strokeWidth={1.5} aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-base-content">
            Giỏ hàng của bạn đang trống
          </h1>
          <p className="text-sm text-[color:var(--hh-ink-500)] max-w-md mx-auto">
            Hãy dạo qua tủ sách HiHIBookstore, chọn những đầu sách yêu thích và thêm vào giỏ hàng để đặt mua.
          </p>
          <div className="pt-1">
            <Link to="/books" className="btn btn-primary rounded-xl px-6 gap-2 font-semibold">
              <span>Khám phá tủ sách</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const discountAmount = voucherResult?.discountAmount || 0;
  const totalAmount = Math.max(0, subtotal - discountAmount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-base-300">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-base-content">
            Giỏ hàng & Thanh toán
          </h1>
          <p className="text-sm text-[#5E574E] mt-1 tabular-nums">
            Hiện có {totalQuantity} cuốn sách trong giỏ hàng của bạn
          </p>
        </div>
        <Link to="/books" className="btn btn-ghost btn-sm text-primary gap-1.5 rounded-xl">
          <span>Chọn thêm sách</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Danh sách sản phẩm trong giỏ */}
        <div className="lg:col-span-7 space-y-3">
          {lastRemoved && (
            <div className="hh-surface-card px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm bg-base-100">
              <span className="text-[color:var(--hh-ink-700)]">
                Đã xóa <strong>"{lastRemoved.title}"</strong> khỏi giỏ.
              </span>
              <button
                type="button"
                onClick={handleUndoRemove}
                className="btn btn-outline btn-primary btn-xs min-h-8 rounded-lg gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Hoàn tác
              </button>
            </div>
          )}

          {syncAlerts.length > 0 && (
            <div
              role="alert"
              className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 space-y-1"
            >
              {syncAlerts.map((msg, i) => (
                <p key={i} className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                  <span>{msg}</span>
                </p>
              ))}
            </div>
          )}

          {items.map((item) => (
            <div
              key={item.bookId}
              className="hh-surface-card p-3.5 sm:p-4 flex gap-4 items-start sm:items-center"
            >
              <Link to={`/books/${item.bookId}`} className="shrink-0">
                <BookCover
                  src={item.coverUrl}
                  alt={item.title}
                  compact
                  className="w-16 sm:w-20 aspect-[2/3] rounded-lg border border-base-300"
                />
              </Link>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={`/books/${item.bookId}`}
                      className="font-display font-semibold text-base leading-snug line-clamp-2 hover:text-primary transition-colors"
                    >
                      {item.title}
                    </Link>
                    {item.authorName && (
                      <p className="text-xs text-[color:var(--hh-ink-500)] truncate mt-0.5">
                        {item.authorName}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveCartItem(item)}
                    className="btn btn-ghost btn-sm min-h-9 min-w-9 p-0 text-error hover:bg-red-50 rounded-lg shrink-0"
                    aria-label={`Xóa "${item.title}" khỏi giỏ hàng`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-[color:var(--hh-ink-500)] tabular-nums">
                  Đơn giá: {formatVnd(item.price)} • Kho còn: {item.stock}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="join border border-base-300 rounded-lg bg-base-100">
                    <button
                      type="button"
                      aria-label={`Giảm số lượng ${item.title}`}
                      className="btn btn-ghost btn-sm h-9 min-w-9 px-2.5 join-item"
                      onClick={() => updateQuantity(item.bookId, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      aria-label={`Số lượng ${item.title}`}
                      min={1}
                      max={item.stock}
                      value={item.quantity}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (Number.isFinite(val)) {
                          updateQuantity(item.bookId, Math.max(1, Math.min(val, item.stock || 1)));
                        }
                      }}
                      className="input input-ghost input-sm h-9 join-item w-12 text-center font-semibold tabular-nums focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={`Tăng số lượng ${item.title}`}
                      className="btn btn-ghost btn-sm h-9 min-w-9 px-2.5 join-item"
                      onClick={() => updateQuantity(item.bookId, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                    >
                      +
                    </button>
                  </div>

                  <span className="font-sans font-bold text-base text-secondary tabular-nums">
                    {formatVnd(item.price * item.quantity)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Form đặt hàng & áp Voucher */}
        <form
          onSubmit={handlePlaceOrder}
          className="lg:col-span-5 hh-surface-card p-5 sm:p-6 space-y-4 lg:sticky lg:top-22"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-base-300">
            <Truck className="w-5 h-5 text-primary" aria-hidden="true" />
            <h2 className="font-display font-bold text-lg text-base-content">
              Thông tin giao hàng
            </h2>
          </div>

          {!token && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-950">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">Bạn chưa đăng nhập</p>
                <p>
                  Vui lòng{' '}
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="underline font-bold text-primary"
                  >
                    đăng nhập
                  </Link>{' '}
                  để kiểm tra mã Voucher và hoàn tất đặt hàng.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="checkout-name" className="block text-xs font-semibold text-base-content">
              Tên người nhận *
            </label>
            <input
              id="checkout-name"
              type="text"
              autoComplete="name"
              required
              value={receiverName}
              onChange={(e) => setReceiverName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="input input-bordered input-sm h-10 w-full bg-base-100 rounded-xl"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="checkout-phone" className="block text-xs font-semibold text-base-content">
              Số điện thoại *
            </label>
            <input
              id="checkout-phone"
              type="tel"
              autoComplete="tel"
              required
              maxLength={20}
              value={receiverPhone}
              onChange={(e) => setReceiverPhone(e.target.value)}
              placeholder="0901234567"
              className="input input-bordered input-sm h-10 w-full bg-base-100 rounded-xl tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="checkout-address" className="block text-xs font-semibold text-base-content">
              Địa chỉ nhận hàng *
            </label>
            <textarea
              id="checkout-address"
              rows={2}
              autoComplete="street-address"
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành..."
              className="textarea textarea-bordered textarea-sm w-full bg-base-100 rounded-xl"
            />
          </div>

          {/* Mã giảm giá Voucher */}
          <div className="pt-3 border-t border-base-300 space-y-2">
            <label
              htmlFor="checkout-voucher"
              className="flex items-center gap-1.5 text-xs font-semibold text-base-content"
            >
              <TicketPercent className="w-4 h-4 text-secondary" aria-hidden="true" />
              Mã giảm giá (Voucher)
            </label>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  id="checkout-voucher"
                  type="text"
                  value={voucherInput}
                  onChange={(e) => {
                    setVoucherInput(e.target.value);
                    setVoucherResult(null);
                    setVoucherError('');
                  }}
                  placeholder="VD: GIAM20K"
                  className="input input-bordered input-sm h-10 w-full font-mono uppercase bg-base-100 rounded-xl pr-9"
                />
                {(voucherInput || voucherResult) && (
                  <button
                    type="button"
                    onClick={handleClearVoucher}
                    aria-label="Xóa mã voucher"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-7 min-h-7 inline-flex items-center justify-center text-[color:var(--hh-ink-500)] hover:text-base-content rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleApplyVoucher}
                disabled={checkingVoucher}
                className="btn btn-outline btn-primary btn-sm h-10 px-4 rounded-xl font-semibold shrink-0"
              >
                {checkingVoucher ? 'Đang kiểm...' : 'Áp dụng'}
              </button>
            </div>

            {voucherError && (
              <p role="alert" className="text-xs text-error font-medium flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{voucherError}</span>
              </p>
            )}

            {voucherResult && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 space-y-0.5">
                <div className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
                  <span>
                    Đã áp dụng mã <code className="font-mono font-bold">{voucherResult.code}</code>
                  </span>
                </div>
                <p className="text-emerald-800 pl-5 tabular-nums">
                  {voucherResult.discountType === 'PERCENT'
                    ? `Giảm ${voucherResult.discountValue}%${
                        voucherResult.maxDiscount
                          ? ` (tối đa ${formatVnd(voucherResult.maxDiscount)})`
                          : ''
                      }`
                    : `Giảm trực tiếp ${formatVnd(voucherResult.discountValue)}`}
                  {' — '}Tiết kiệm {formatVnd(voucherResult.discountAmount)}
                </p>
              </div>
            )}
          </div>

          {/* Tóm tắt thanh toán */}
          <div className="bg-base-200/80 border border-base-300 rounded-2xl p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[color:var(--hh-ink-500)]">Tạm tính ({totalQuantity} cuốn):</span>
              <span className="font-medium tabular-nums">{formatVnd(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[color:var(--hh-success-ink)] font-semibold">
              <span>Giảm giá voucher:</span>
              <span className="tabular-nums">-{formatVnd(discountAmount)}</span>
            </div>
            <div className="flex justify-between items-baseline text-base font-bold pt-2.5 border-t border-base-300">
              <span>Tổng thanh toán:</span>
              <span className="font-sans text-xl font-extrabold text-secondary tabular-nums">
                {formatVnd(totalAmount)}
              </span>
            </div>
          </div>

          {orderError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
              <span>{orderError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary w-full h-11 rounded-xl font-semibold text-base"
          >
            {submitting ? 'Đang tạo đơn hàng...' : 'Xác nhận đặt hàng'}
          </button>
        </form>
      </div>
    </div>
  );
}
