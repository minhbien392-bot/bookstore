import { Link } from 'react-router-dom';
import { ShoppingCart, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import BookCover from './BookCover';
import StarRating from './StarRating';
import { formatVnd } from '../utils/format';
import { useCartStore } from '../stores/useCartStore';
import { useToastStore } from '../stores/useToastStore';

export default function BookCard({ book }) {
  const addItem = useCartStore((s) => s.addItem);
  const showToast = useToastStore((s) => s.showToast);

  const stockCount = Number(book.Stock ?? 0);
  const inStock = stockCount > 0;
  const lowStock = inStock && stockCount <= 5;
  const avgRating = Number(book.AvgRating || 0);
  const reviewCount = Number(book.ReviewCount || 0);

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = addItem(book, 1);
    showToast(res.message, res.ok ? 'success' : 'warning');
  };

  return (
    <article className="hh-surface-card hh-card-interactive group flex flex-col h-full overflow-hidden">
      {/* Khung bìa sách chuẩn 2:3 */}
      <Link
        to={`/books/${book.Id}`}
        className="block relative aspect-[2/3] w-full overflow-hidden bg-[#EFE8DA] border-b border-base-300"
      >
        <BookCover
          src={book.CoverUrl}
          alt={book.Title}
          className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />

        {/* Trạng thái tồn kho (Luôn kèm icon + text, không chỉ dựa vào màu) */}
        <span
          className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-xs border ${
            !inStock
              ? 'bg-red-50/95 text-red-800 border-red-200'
              : lowStock
              ? 'bg-amber-50/95 text-amber-900 border-amber-300'
              : 'bg-[#FFFEFA]/95 text-[#1B4D3E] border-[#1B4D3E]/20'
          }`}
        >
          {!inStock ? (
            <XCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
          ) : lowStock ? (
            <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
          )}
          <span className="tabular-nums">
            {!inStock ? 'Hết hàng' : lowStock ? `Sắp hết (${stockCount})` : `Còn ${stockCount}`}
          </span>
        </span>
      </Link>

      {/* Nội dung thẻ sách */}
      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
        <div className="space-y-1.5 min-w-0">
          {book.Categories?.Name && (
            <Link
              to={`/books?categoryId=${book.CategoryId}`}
              className="inline-block text-[11px] font-medium text-primary bg-[#E7F0EC] hover:bg-[#D7E7DF] px-2 py-0.5 rounded-md transition-colors truncate max-w-full"
            >
              {book.Categories.Name}
            </Link>
          )}

          <h3 className="font-display font-semibold text-sm sm:text-base leading-snug text-base-content">
            <Link
              to={`/books/${book.Id}`}
              className="line-clamp-2 hover:text-primary transition-colors"
            >
              {book.Title}
            </Link>
          </h3>

          <p className="text-xs text-[#5E574E] truncate">
            {book.Authors?.Name || 'Đang cập nhật tác giả'}
          </p>
        </div>

        <div className="space-y-2 pt-2 border-t border-base-300/80">
          <div className="flex items-center justify-between gap-1.5 text-xs">
            <div className="flex items-center gap-1 min-w-0">
              {reviewCount > 0 ? (
                <>
                  <StarRating rating={avgRating} size={13} />
                  <span className="font-medium text-base-content tabular-nums">
                    {avgRating.toFixed(1)}
                  </span>
                  <span className="text-[color:var(--hh-ink-500)] tabular-nums">
                    ({reviewCount})
                  </span>
                </>
              ) : (
                <span className="text-xs text-[color:var(--hh-ink-500)]">Chưa có đánh giá</span>
              )}
            </div>
            {book.Publishers?.Name && (
              <span className="text-xs text-[color:var(--hh-ink-500)] truncate max-w-[44%] hidden sm:inline">
                {book.Publishers.Name}
              </span>
            )}
          </div>

          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-1.5 pt-0.5">
            <span className="font-sans text-base sm:text-lg font-bold text-secondary tabular-nums whitespace-nowrap">
              {formatVnd(book.Price)}
            </span>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!inStock}
              aria-label={`Thêm "${book.Title}" vào giỏ hàng`}
              className={`btn btn-sm min-h-9 rounded-lg gap-1 font-medium shrink-0 px-3 ${
                inStock
                  ? 'btn-primary'
                  : 'bg-base-200 border border-base-300 text-[color:var(--hh-ink-700)] cursor-not-allowed hover:bg-base-200'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{inStock ? 'Thêm vào giỏ' : 'Hết hàng'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
