import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Xây dựng danh sách trang có thu gọn dấu ba chấm (...) khi tổng số trang > 7
 */
function buildPageItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const items = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) {
    items.push('ellipsis-left');
  }

  for (let page = left; page <= right; page += 1) {
    items.push(page);
  }

  if (right < totalPages - 1) {
    items.push('ellipsis-right');
  }

  items.push(totalPages);
  return items;
}

/**
 * Thành phần phân trang dùng chung cho trang Sách, Đơn hàng và Admin
 */
export default function Pagination({
  page = 1,
  totalPages = 1,
  onPageChange,
  ariaLabel = 'Phân trang danh sách',
  size = 'sm',
  className = '',
}) {
  if (totalPages <= 1) return null;

  const currentPage = Math.max(1, Math.min(Number(page) || 1, totalPages));
  const items = buildPageItems(currentPage, totalPages);
  const btnSizeClass = size === 'sm' ? 'min-w-9 h-9 px-2.5 text-xs' : 'min-w-10 h-10 px-3 text-sm';

  return (
    <nav aria-label={ariaLabel} className={`flex flex-wrap items-center justify-center gap-1.5 ${className}`}>
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        aria-label="Trang trước"
        className={`btn btn-ghost border border-base-300 bg-base-100 rounded-lg font-medium disabled:opacity-45 ${btnSizeClass}`}
      >
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        <span className="hidden sm:inline">Trước</span>
      </button>

      {items.map((item) => {
        if (typeof item === 'string') {
          return (
            <span
              key={item}
              aria-hidden="true"
              className="px-1.5 text-xs text-[color:var(--hh-ink-500)] select-none"
            >
              …
            </span>
          );
        }

        const isActive = item === currentPage;
        return (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-label={`Trang ${item}`}
            aria-current={isActive ? 'page' : undefined}
            className={`btn rounded-lg font-medium tabular-nums ${btnSizeClass} ${
              isActive
                ? 'btn-primary shadow-xs'
                : 'btn-ghost border border-base-300 bg-base-100 hover:bg-base-200'
            }`}
          >
            {item}
          </button>
        );
      })}

      <button
        type="button"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        aria-label="Trang sau"
        className={`btn btn-ghost border border-base-300 bg-base-100 rounded-lg font-medium disabled:opacity-45 ${btnSizeClass}`}
      >
        <span className="hidden sm:inline">Sau</span>
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
