import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ShoppingCart,
  Zap,
  MessageSquarePlus,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  BookOpen,
  Building2,
  Calendar,
  Hash,
  UserCheck,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import BookCover from '../components/BookCover';
import BookCard from '../components/BookCard';
import StarRating from '../components/StarRating';
import { formatDateTime, formatVnd, getErrorMessage } from '../utils/format';
import { useCartStore } from '../stores/useCartStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useToastStore } from '../stores/useToastStore';

export default function BookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const addItem = useCartStore((s) => s.addItem);
  const cartItems = useCartStore((s) => s.items);
  const showToast = useToastStore((s) => s.showToast);
  const user = useAuthStore((s) => s.user);

  const [book, setBook] = useState(null);
  const [relatedBooks, setRelatedBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [quantityInput, setQuantityInput] = useState('1');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState(null);
  const [reviewEligibility, setReviewEligibility] = useState('guest'); // 'guest' | 'checking' | 'eligible' | 'ineligible' | 'unknown'

  const fetchBookDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axiosClient.get(`/books/${id}`);
      setBook(data);

      // Tải sách liên quan cùng thể loại
      if (data?.CategoryId) {
        axiosClient
          .get('/books', { params: { categoryId: data.CategoryId, limit: 5 } })
          .then((relRes) => {
            const items = (relRes.data?.books || []).filter((item) => item.Id !== data.Id);
            setRelatedBooks(items.slice(0, 4));
          })
          .catch(() => setRelatedBooks([]));
      } else {
        setRelatedBooks([]);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Không tìm thấy thông tin sách'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookDetail();
    setQuantity(1);
    setQuantityInput('1');
    setReviewFeedback(null);
  }, [id]);

  useEffect(() => {
    if (book?.Title) {
      document.title = `${book.Title} — HiHIBookstore`;
    }
  }, [book?.Title]);

  // Kiểm tra quyền đánh giá trước để tránh người dùng nhập rồi mới gặp lỗi 403
  useEffect(() => {
    let ignore = false;
    if (!user || !book?.Id) {
      setReviewEligibility(user ? 'checking' : 'guest');
      return;
    }
    setReviewEligibility('checking');
    axiosClient
      .get('/orders/my-orders', { params: { status: 'COMPLETED', limit: 100 } })
      .then(({ data }) => {
        if (ignore) return;
        const orders = data?.orders || [];
        const hasCompletedBook = orders.some((order) =>
          (order.OrderItems || []).some((item) => Number(item.BookId) === Number(book.Id))
        );
        setReviewEligibility(hasCompletedBook ? 'eligible' : 'ineligible');
      })
      .catch(() => {
        if (!ignore) setReviewEligibility('unknown');
      });

    return () => {
      ignore = true;
    };
  }, [user, book?.Id]);

  // Cuộn mượt tới khu vực đánh giá khi đi từ link #reviews (ví dụ từ Lịch sử đơn hàng)
  useEffect(() => {
    if (!loading && book && location.hash === '#reviews') {
      const target = document.getElementById('reviews');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [loading, book, location.hash]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="skeleton h-5 w-52 rounded-md" />
        <div className="hh-surface-card p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4">
            <div className="skeleton aspect-[2/3] w-full rounded-xl" />
          </div>
          <div className="md:col-span-8 space-y-4">
            <div className="skeleton h-6 w-28 rounded-md" />
            <div className="skeleton h-9 w-4/5 rounded-md" />
            <div className="skeleton h-5 w-44 rounded-md" />
            <div className="skeleton h-10 w-36 rounded-md" />
            <div className="skeleton h-28 w-full rounded-xl" />
            <div className="skeleton h-12 w-72 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-5">
        <div className="hh-surface-card p-8 space-y-4">
          <AlertCircle className="w-9 h-9 text-error mx-auto" strokeWidth={1.5} aria-hidden="true" />
          <h1 className="font-display text-xl font-bold text-base-content">
            {error || 'Không tìm thấy sách'}
          </h1>
          <p className="text-sm text-[#5E574E]">
            Cuốn sách bạn tìm có thể đã được gỡ khỏi danh mục hoặc đường dẫn không tồn tại.
          </p>
          <div className="flex justify-center gap-3 pt-1">
            <Link to="/books" className="btn btn-primary btn-sm rounded-xl gap-1.5">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Về trang Sản phẩm
            </Link>
            <Link to="/" className="btn btn-outline btn-sm rounded-xl">
              Trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stockCount = Number(book.Stock ?? 0);
  const inStock = stockCount > 0;
  const lowStock = inStock && stockCount <= 5;
  const avgRating = Number(book.AvgRating || 0);
  const existingCartItem = cartItems.find((item) => Number(item.bookId) === Number(book.Id));
  const inCartQty = Number(existingCartItem?.quantity || 0);
  const remainingAddable = Math.max(0, stockCount - inCartQty);

  const commitQuantity = (rawValue) => {
    const maxCap = Math.max(1, remainingAddable || stockCount || 1);
    const parsed = parseInt(String(rawValue), 10);
    const clamped = Number.isFinite(parsed) ? Math.max(1, Math.min(parsed, maxCap)) : 1;
    setQuantity(clamped);
    setQuantityInput(String(clamped));
    return clamped;
  };

  const handleAddToCart = (redirectToCart = false) => {
    const safeQty = commitQuantity(quantityInput);
    const res = addItem(book, safeQty);
    showToast(res.message, res.ok ? 'success' : 'warning');
    if (res.ok && redirectToCart) {
      navigate('/cart');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewSubmitting(true);
    setReviewFeedback(null);

    try {
      await axiosClient.post('/reviews', {
        bookId: book.Id,
        rating,
        comment: comment.trim() || undefined,
      });
      setComment('');
      setReviewFeedback({
        ok: true,
        message: 'Cảm ơn bạn đã gửi đánh giá! Điểm trung bình của sách đã được cập nhật.',
      });
      await fetchBookDetail();
    } catch (err) {
      setReviewFeedback({
        ok: false,
        message: getErrorMessage(err, 'Không thể gửi đánh giá'),
      });
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Breadcrumb điều hướng */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#5E574E]">
        <Link to="/" className="hover:text-primary transition-colors">
          Trang chủ
        </Link>
        <span aria-hidden="true">/</span>
        <Link to="/books" className="hover:text-primary transition-colors">
          Sản phẩm
        </Link>
        {book.Categories?.Name && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              to={`/books?categoryId=${book.CategoryId}`}
              className="hover:text-primary transition-colors"
            >
              {book.Categories.Name}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="text-base-content font-medium line-clamp-1">{book.Title}</span>
      </nav>

      {/* Thông tin chi tiết sách */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Ảnh bìa lớn chuẩn 2:3 */}
        <div className="md:col-span-5 lg:col-span-4">
          <div className="max-w-xs mx-auto md:max-w-none aspect-[2/3] rounded-lg overflow-hidden hh-book-shadow bg-[#EFE8DA]">
            <BookCover src={book.CoverUrl} alt={book.Title} className="w-full h-full" />
          </div>
        </div>

        {/* Thông tin & hành động */}
        <div className="md:col-span-7 lg:col-span-8 flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              {book.Categories?.Name && (
                <Link
                  to={`/books?categoryId=${book.CategoryId}`}
                  className="inline-flex items-center rounded-lg bg-[#E7F0EC] text-primary hover:bg-[#D7E7DF] px-3 py-1 text-xs font-semibold transition-colors"
                >
                  {book.Categories.Name}
                </Link>
              )}

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
                  !inStock
                    ? 'bg-red-50 text-red-800 border-red-200'
                    : lowStock
                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                    : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                }`}
              >
                {!inStock ? (
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                ) : lowStock ? (
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span className="tabular-nums">
                  {inStock ? `Còn ${stockCount} cuốn trong kho` : 'Tạm hết hàng'}
                </span>
              </span>
            </div>

            <div className="space-y-2.5">
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight text-base-content">
                {book.Title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <StarRating rating={avgRating} size={17} />
                  <span className="font-semibold text-base-content tabular-nums">
                    {avgRating > 0 ? avgRating.toFixed(2) : '0.00'} / 5
                  </span>
                </div>
                <a
                  href="#reviews"
                  className="text-[#5E574E] hover:text-primary underline underline-offset-4 tabular-nums"
                >
                  ({book.ReviewCount || 0} đánh giá có kiểm chứng)
                </a>
              </div>
            </div>

            <div className="font-sans text-3xl sm:text-4xl font-extrabold text-secondary tabular-nums">
              {formatVnd(book.Price)}
            </div>

            {/* Bảng thông số xuất bản */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-base-100 border border-base-300 rounded-2xl p-4">
              <div className="flex items-start gap-2.5 min-w-0">
                <UserCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs text-[color:var(--hh-ink-500)]">Tác giả</dt>
                  <dd className="font-semibold text-base-content break-words">
                    {book.Authors?.Name ? (
                      <Link
                        to={`/books?authorId=${book.AuthorId}`}
                        className="hover:text-primary hover:underline"
                      >
                        {book.Authors.Name}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 min-w-0">
                <Building2 className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs text-[color:var(--hh-ink-500)]">Nhà xuất bản</dt>
                  <dd className="font-semibold text-base-content break-words">
                    {book.Publishers?.Name ? (
                      <Link
                        to={`/books?publisherId=${book.PublisherId}`}
                        className="hover:text-primary hover:underline"
                      >
                        {book.Publishers.Name}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 min-w-0">
                <Hash className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs text-[color:var(--hh-ink-500)]">Mã ISBN</dt>
                  <dd className="font-mono font-semibold text-base-content break-all">{book.ISBN}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 min-w-0">
                <Calendar className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs text-[color:var(--hh-ink-500)]">Năm xuất bản</dt>
                  <dd className="font-semibold text-base-content tabular-nums">{book.PublishYear}</dd>
                </div>
              </div>
            </dl>

            {/* Chọn số lượng & Đặt mua */}
            <div className="space-y-2.5 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center border border-base-300 rounded-xl bg-base-100">
                  <button
                    type="button"
                    aria-label="Giảm số lượng"
                    className="btn btn-ghost btn-sm h-11 min-w-10 px-3 rounded-l-xl rounded-r-none"
                    onClick={() => commitQuantity(quantity - 1)}
                    disabled={!inStock || quantity <= 1}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    aria-label="Số lượng sách muốn mua"
                    min={1}
                    max={Math.max(1, remainingAddable || stockCount)}
                    value={quantityInput}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setQuantityInput(raw);
                      const parsed = parseInt(raw, 10);
                      if (Number.isFinite(parsed) && parsed >= 1) {
                        const cap = Math.max(1, remainingAddable || stockCount || 1);
                        setQuantity(Math.min(parsed, cap));
                      }
                    }}
                    onBlur={(e) => commitQuantity(e.target.value)}
                    disabled={!inStock || remainingAddable === 0}
                    className="input input-ghost input-sm h-11 w-14 text-center font-semibold tabular-nums rounded-none focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Tăng số lượng"
                    className="btn btn-ghost btn-sm h-11 min-w-10 px-3 rounded-r-xl rounded-l-none"
                    onClick={() => commitQuantity(quantity + 1)}
                    disabled={!inStock || remainingAddable === 0 || quantity >= remainingAddable}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!inStock || remainingAddable === 0}
                  onClick={() => handleAddToCart(false)}
                  className="btn btn-outline btn-primary h-11 px-5 rounded-xl gap-2 font-semibold"
                >
                  <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {!inStock
                      ? 'Tạm hết hàng'
                      : remainingAddable === 0
                      ? 'Đã tối đa trong giỏ'
                      : 'Thêm vào giỏ'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!inStock}
                  onClick={() => (remainingAddable === 0 ? navigate('/cart') : handleAddToCart(true))}
                  className="btn btn-secondary h-11 px-6 rounded-xl gap-2 font-semibold shadow-xs"
                >
                  <Zap className="w-4 h-4" aria-hidden="true" />
                  <span>{remainingAddable === 0 && inCartQty > 0 ? 'Thanh toán ngay' : 'Mua ngay'}</span>
                </button>
              </div>

              {inCartQty > 0 && (
                <p className="text-xs text-[color:var(--hh-ink-700)] flex flex-wrap items-center gap-2">
                  <span>
                    Hiện bạn đã có <strong className="tabular-nums">{inCartQty}</strong> cuốn trong giỏ hàng.
                  </span>
                  <Link to="/cart" className="text-primary font-semibold hover:underline">
                    Xem giỏ hàng
                  </Link>
                </p>
              )}

              {!inStock && (
                <p className="text-xs text-[color:var(--hh-ink-500)] flex flex-wrap items-center gap-1.5">
                  <span>Sách hiện tạm hết hàng.</span>
                  {book.CategoryId && (
                    <Link
                      to={`/books?categoryId=${book.CategoryId}`}
                      className="text-primary font-semibold hover:underline"
                    >
                      Xem sách cùng thể loại {book.Categories?.Name}
                    </Link>
                  )}
                </p>
              )}
            </div>

            {/* Mô tả nội dung */}
            <div className="pt-4 border-t border-base-300 space-y-2">
              <h2 className="font-display font-bold text-base text-base-content flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" aria-hidden="true" />
                Giới thiệu nội dung
              </h2>
              {book.Description ? (
                <p className="text-sm leading-relaxed text-[color:var(--hh-ink-700)] max-w-[68ch] whitespace-pre-line break-words">
                  {book.Description}
                </p>
              ) : (
                <p className="text-sm text-[color:var(--hh-ink-500)] italic">
                  Nội dung giới thiệu cho cuốn sách này đang được cập nhật.
                </p>
              )}
            </div>
        </div>
      </section>

      {/* Khu vực Đánh giá có kiểm chứng */}
      <section id="reviews" className="pt-8 border-t border-base-300 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 pb-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold flex items-center gap-2 text-base-content">
              <MessageSquarePlus className="w-5 h-5 text-primary" aria-hidden="true" />
              <span>Đánh giá từ độc giả ({book.ReviewCount || 0})</span>
            </h2>
            <p className="text-xs text-[#5E574E]">
              Điểm trung bình hiện tại:{' '}
              <strong className="text-base-content tabular-nums">
                {avgRating > 0 ? avgRating.toFixed(2) : '0.00'} / 5
              </strong>
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7F0EC] text-primary border border-primary/20 px-3 py-1.5 text-xs font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            Chỉ khách đã hoàn tất đơn hàng chứa sách này mới được đánh giá
          </span>
        </div>

        {user ? (
          reviewEligibility === 'ineligible' ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-base-200/80 border border-base-300 px-4 py-3.5 text-sm">
              <div className="flex items-start gap-2.5 text-[color:var(--hh-ink-700)]">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Tài khoản của bạn chưa có đơn hàng đã hoàn tất chứa cuốn sách này, nên chưa thể gửi đánh giá mới.
                </span>
              </div>
              <Link to="/orders" className="btn btn-outline btn-primary btn-sm rounded-xl shrink-0">
                Kiểm tra đơn hàng của tôi
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitReview}
              className="bg-base-200/75 border border-base-300 p-4 sm:p-5 rounded-2xl space-y-3.5"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-base-content">Đánh giá của bạn:</span>
                <StarRating rating={rating} size={22} interactive onChange={setRating} />
                <span className="text-sm font-semibold text-[color:var(--hh-ochre-600)] tabular-nums">
                  {rating}/5 sao
                </span>
              </div>

              <div>
                <label htmlFor="review-comment" className="sr-only">
                  Nhận xét về cuốn sách
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Chia sẻ cảm nhận về nội dung, chất lượng in ấn hoặc trải nghiệm đọc..."
                  className="textarea textarea-bordered w-full bg-base-100 rounded-xl text-sm"
                />
              </div>

              {reviewFeedback && (
                <div
                  role="alert"
                  className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
                    reviewFeedback.ok
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-amber-50 text-amber-900 border-amber-300'
                  }`}
                >
                  <span className="flex items-start gap-2.5">
                    {reviewFeedback.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-success" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-warning" aria-hidden="true" />
                    )}
                    <span>{reviewFeedback.message}</span>
                  </span>
                  {!reviewFeedback.ok && (
                    <Link to="/orders" className="text-xs font-semibold text-primary underline shrink-0">
                      Xem đơn hàng
                    </Link>
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={reviewSubmitting || reviewEligibility === 'checking'}
                  className="btn btn-primary btn-sm h-10 px-5 rounded-xl font-semibold"
                >
                  {reviewSubmitting
                    ? 'Đang gửi...'
                    : reviewEligibility === 'checking'
                    ? 'Đang kiểm tra...'
                    : 'Gửi đánh giá'}
                </button>
              </div>
            </form>
          )
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-base-200/80 border border-base-300 px-4 py-3.5 text-sm">
            <span className="text-[#44403C]">
              Đăng nhập để gửi đánh giá sau khi bạn hoàn tất đơn hàng chứa cuốn sách này.
            </span>
            <Link
              to="/login"
              state={{ from: location }}
              className="btn btn-primary btn-sm rounded-xl"
            >
              Đăng nhập ngay
            </Link>
          </div>
        )}

        {!book.Reviews || book.Reviews.length === 0 ? (
          <p className="text-sm text-[#5E574E] text-center py-6">
            Chưa có đánh giá nào cho cuốn sách này. Hãy là người đầu tiên chia sẻ cảm nhận sau khi nhận hàng.
          </p>
        ) : (
          <div className="divide-y divide-base-300">
            {book.Reviews.map((rev) => {
              const reviewerName = rev.Users?.FullName || 'Độc giả';
              const initial = reviewerName.trim().charAt(0).toUpperCase();
              return (
                <article key={rev.Id} className="py-4 first:pt-1 last:pb-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="size-8 rounded-full bg-[#E7F0EC] text-primary font-bold text-xs flex items-center justify-center shrink-0"
                      >
                        {initial}
                      </span>
                      <div>
                        <span className="font-semibold text-sm text-base-content block leading-tight">
                          {reviewerName}
                        </span>
                        <StarRating rating={rev.Rating} size={13} />
                      </div>
                    </div>
                    <span className="text-xs text-[#5E574E]">
                      {formatDateTime(rev.CreatedAt)}
                    </span>
                  </div>
                  {rev.Comment && (
                    <p className="text-sm text-[color:var(--hh-ink-700)] leading-relaxed max-w-[68ch] pl-10 break-words">
                      {rev.Comment}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Sách liên quan cùng thể loại */}
      {relatedBooks.length > 0 && (
        <section aria-labelledby="related-books-heading" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="related-books-heading"
              className="font-display text-2xl font-bold text-base-content"
            >
              Sách liên quan cùng thể loại
            </h2>
            {book.CategoryId && (
              <Link
                to={`/books?categoryId=${book.CategoryId}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                <span>Xem thêm</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {relatedBooks.map((rel) => (
              <BookCard key={rel.Id} book={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
