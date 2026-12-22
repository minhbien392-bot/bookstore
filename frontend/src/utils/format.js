export const formatVnd = (amount) => {
  const num = Number(amount || 0);
  return `${num.toLocaleString('vi-VN')} ₫`;
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const toDatetimeLocal = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const getErrorMessage = (error, fallback = 'Đã có lỗi xảy ra, vui lòng thử lại') => {
  return error?.response?.data?.message || error?.message || fallback;
};

export const ORDER_STATUS_META = {
  PENDING: {
    label: 'Chờ xác nhận',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    description: 'Đơn hàng đã được tiếp nhận và giữ tồn kho, đang chờ cửa hàng xác nhận.',
    stepIndex: 0,
  },
  SHIPPING: {
    label: 'Đang giao hàng',
    badgeClass: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    description: 'Đơn hàng đang trên đường vận chuyển tới địa chỉ của bạn.',
    stepIndex: 1,
  },
  COMPLETED: {
    label: 'Hoàn thành',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    description: 'Giao hàng thành công. Bạn có thể gửi đánh giá cho các đầu sách trong đơn.',
    stepIndex: 2,
  },
  CANCELLED: {
    label: 'Đã hủy',
    badgeClass: 'bg-red-100 text-red-900 border-red-300',
    description: 'Đơn hàng đã hủy; tồn kho và lượt dùng voucher (nếu có) đã được hoàn lại.',
    stepIndex: -1,
  },
};
