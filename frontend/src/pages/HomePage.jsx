import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Star,
  Sparkles,
  ShieldCheck,
  PackageCheck,
  TicketPercent,
  RefreshCw,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import BookCard from '../components/BookCard';
import BookCardSkeleton from '../components/BookCardSkeleton';
import BookCover from '../components/BookCover';
import StarRating from '../components/StarRating';
import { formatVnd, getErrorMessage } from '../utils/format';

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [newestBooks, setNewestBooks] = useState([]);
  const [topRatedBooks, setTopRatedBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHomepageData = async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, newestRes, topRatedRes] = await Promise.all([
        axiosClient.get('/categories'),
        axiosClient.get('/books', { params: { sortBy: 'newest', limit: 4 } }),
        axiosClient.get('/books', { params: { sortBy: 'rating_desc', limit: 4 } }),
      ]);
      setCategories(catRes.data || []);
      setNewestBooks(newestRes.data?.books || []);
      setTopRatedBooks(topRatedRes.data?.books || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể tải dữ liệu cửa hàng lúc này'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomepageData();
  }, []);

  const ratedBooks = topRatedBooks.filter((b) => Number(b.AvgRating || 0) > 0);
  const heroSpotlight = (ratedBooks.length > 0 ? ratedBooks : newestBooks).slice(0, 3);
  const newestGridCols =
    newestBooks.length > 0 && newestBooks.length <= 3 ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4';
  const ratedGridCols =
    ratedBooks.length > 0 && ratedBooks.length <= 3 ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4';

  return (
    <div className="space-y-14 pb-6">
      {/* Hero Banner — Banner Design (Editorial Deep Bookcloth Forest + Live Spotlight) */}
      <section className="relative overflow-hidden bg-[#1B4D3E] text-[#FAF7F0] border-b border-[#143B2F]">
        {/* Architectural warm glow accent */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, rgba(224, 159, 45, 0.35), transparent 45%), radial-gradient(circle at 12% 90%, rgba(184, 74, 39, 0.3), transparent 40%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Trái: Thông điệp chính & CTA rõ ràng */}
            <div className="lg:col-span-7 space-y-6">
              <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold leading-[1.08] tracking-[-0.025em] text-[#FAF7F0] max-w-2xl">
                Những trang sách xứng đáng nằm trên giá đọc của bạn.
              </h1>

              <p className="text-base sm:text-lg text-[#E2ECE7] leading-relaxed max-w-[54ch]">
                Tra cứu nhanh theo tên sách hoặc mã ISBN, lọc theo thể loại, tác giả, nhà xuất bản và lựa chọn dựa trên những đánh giá đã kiểm chứng từ người mua thật.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/books"
                  className="btn bg-[#B84A27] hover:bg-[#9A3B1D] text-white border-none h-12 px-6 rounded-xl font-semibold text-base gap-2 shadow-md transition-colors"
                >
                  <span>Khám phá tủ sách</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  to="/books?sortBy=rating_desc"
                  className="btn btn-ghost text-[#FAF7F0] hover:bg-white/10 border border-white/50 h-12 px-5 rounded-xl font-medium text-sm gap-2"
                >
                  <Star className="w-4 h-4 text-[#F5C16C] fill-[#F5C16C]" aria-hidden="true" />
                  <span>Sách đánh giá cao</span>
                </Link>
              </div>
            </div>

            {/* Phải: Kệ Sách tuyển chọn trực tiếp từ API */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#143B2F]/85 border border-white/20 p-4 sm:p-5 backdrop-blur-xs space-y-3.5 shadow-xl">
                <div className="flex items-center justify-between text-xs font-medium text-[#D6E4DD]">
                  <h2 className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D6E4DD] font-sans">
                    <Sparkles className="w-3.5 h-3.5 text-[#F5C16C]" aria-hidden="true" />
                    Sách nổi bật trên kệ
                  </h2>
                  <Link
                    to="/books"
                    className="hover:text-white underline underline-offset-4 transition-colors"
                  >
                    Xem toàn bộ
                  </Link>
                </div>

                {loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3.5 p-2.5 rounded-xl bg-white/5 border border-white/10"
                      >
                        <div className="w-12 aspect-[2/3] rounded-md bg-white/15 animate-pulse shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-3.5 w-3/4 bg-white/15 rounded animate-pulse" />
                          <div className="h-3 w-1/2 bg-white/10 rounded animate-pulse" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : heroSpotlight.length === 0 ? (
                  <div className="py-10 text-center space-y-2 text-[#D6E4DD]">
                    <BookOpen className="w-10 h-10 mx-auto text-[#F5C16C]" aria-hidden="true" />
                    <p className="text-sm font-medium">Kho sách đang được cập nhật</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {heroSpotlight.map((book) => (
                      <Link
                        key={book.Id}
                        to={`/books/${book.Id}`}
                        className="group flex items-center gap-3.5 p-2.5 rounded-xl bg-white/7 hover:bg-white/14 border border-white/10 hover:border-[#F5C16C]/50 transition-colors"
                      >
                        <BookCover
                          src={book.CoverUrl}
                          alt={book.Title}
                          compact
                          className="w-12 aspect-[2/3] rounded-md shrink-0 shadow-sm"
                        />
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <h3 className="font-display font-semibold text-sm text-[#FAF7F0] truncate group-hover:text-[#F5C16C] transition-colors">
                            {book.Title}
                          </h3>
                          <p className="text-xs text-[#C7D8D0] truncate">
                            {book.Authors?.Name || 'Đang cập nhật tác giả'}
                          </p>
                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <span className="text-xs font-bold text-[#F5C16C] tabular-nums">
                              {formatVnd(book.Price)}
                            </span>
                            {Number(book.ReviewCount || 0) > 0 ? (
                              <span className="inline-flex items-center gap-1 text-xs text-[#E2ECE7] tabular-nums">
                                <Star className="w-3 h-3 fill-[#F5C16C] text-[#F5C16C]" aria-hidden="true" />
                                {Number(book.AvgRating).toFixed(1)}
                              </span>
                            ) : (
                              book.Categories?.Name && (
                                <span className="text-xs text-[#C7D8D0] truncate max-w-28">
                                  {book.Categories.Name}
                                </span>
                              )
                            )}
                          </div>
                        </div>
                        <ArrowRight
                          className="w-4 h-4 text-[#C7D8D0] group-hover:text-[#F5C16C] group-hover:translate-x-0.5 transition-all shrink-0"
                          aria-hidden="true"
                        />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
        {/* Thông báo lỗi nếu tải dữ liệu thất bại */}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-900"
          >
            <span className="text-sm font-medium">{error}</span>
            <button
              type="button"
              onClick={loadHomepageData}
              className="btn btn-sm bg-red-700 hover:bg-red-800 text-white border-none rounded-lg gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Thử lại
            </button>
          </div>
        )}

        {/* Khối Thể loại nổi bật -> Dẫn sang /books?categoryId=... */}
        <section aria-labelledby="categories-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="categories-heading"
                className="font-display text-2xl sm:text-3xl font-bold text-base-content"
              >
                Thể loại nổi bật
              </h2>
              <p className="text-sm text-[#5E574E] mt-1">
                Chọn nhanh chủ đề bạn quan tâm để lọc tủ sách tương ứng.
              </p>
            </div>
            <Link
              to="/books"
              className="btn btn-outline btn-primary btn-sm rounded-xl gap-1.5 font-semibold"
            >
              <span>Tất cả sản phẩm</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="flex flex-wrap gap-3">
              {Array.from({ length: 6 }, (_, idx) => (
                <div key={idx} className="skeleton h-11 w-28 sm:w-32 rounded-2xl" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="hh-surface-card p-6 text-sm text-[#5E574E]">
              Chưa có danh mục thể loại nào được tạo.
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {categories.map((cat) => (
                <Link
                  key={cat.Id}
                  to={`/books?categoryId=${cat.Id}`}
                  className="hh-surface-card hh-card-interactive group px-4 py-3 flex items-center gap-3 hover:bg-[#E7F0EC]/55"
                >
                  <span className="font-medium text-sm text-base-content group-hover:text-primary whitespace-nowrap">
                    {cat.Name}
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#5E574E] group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Kệ Sách mới phát hành */}
        <section aria-labelledby="newest-books-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-base-300 pb-4">
            <div>
              <h2
                id="newest-books-heading"
                className="font-display text-2xl sm:text-3xl font-bold text-base-content"
              >
                Sách mới lên kệ
              </h2>
              <p className="text-sm text-[#5E574E] mt-1">
                Những tựa sách vừa được bổ sung vào kho HiHIBookstore.
              </p>
            </div>
            <Link
              to="/books?sortBy=newest"
              className="btn btn-outline btn-primary btn-sm rounded-xl gap-1.5 font-semibold"
            >
              <span>Xem tất cả sản phẩm</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {Array.from({ length: 4 }, (_, i) => (
                <BookCardSkeleton key={i} />
              ))}
            </div>
          ) : newestBooks.length === 0 ? (
            <div className="hh-surface-card p-10 text-center space-y-3">
              <p className="font-medium text-base-content">Hiện chưa có sách nào trên kệ.</p>
              <Link to="/books" className="btn btn-primary btn-sm rounded-xl">
                Đi tới trang Sản phẩm
              </Link>
            </div>
          ) : (
            <div className={`grid ${newestGridCols} gap-3.5 sm:gap-5`}>
              {newestBooks.map((book) => (
                <BookCard key={book.Id} book={book} />
              ))}
            </div>
          )}
        </section>

        {/* Kệ Sách đánh giá cao (chỉ hiển thị kệ xếp hạng khi đã có sách được đánh giá) */}
        <section aria-labelledby="top-rated-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-base-300 pb-4">
            <div>
              <h2
                id="top-rated-heading"
                className="font-display text-2xl sm:text-3xl font-bold text-base-content"
              >
                {ratedBooks.length > 0 ? 'Độc giả đánh giá cao' : 'Góc đánh giá từ độc giả'}
              </h2>
              <p className="text-sm text-[color:var(--hh-ink-500)] mt-1">
                {ratedBooks.length > 0
                  ? 'Xếp hạng từ đánh giá có kiểm chứng của khách hàng đã hoàn tất đơn hàng.'
                  : 'Mọi nhận xét và chấm sao trên HiHIBookstore đều đến từ độc giả đã mua và nhận sách thành công.'}
              </p>
            </div>
            <Link
              to="/books?sortBy=rating_desc"
              className="btn btn-outline btn-primary btn-sm rounded-xl gap-1.5 font-semibold"
            >
              <span>{ratedBooks.length > 0 ? 'Xem bảng xếp hạng' : 'Khám phá tủ sách'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {Array.from({ length: 4 }, (_, i) => (
                <BookCardSkeleton key={i} />
              ))}
            </div>
          ) : ratedBooks.length === 0 ? (
            <div className="hh-surface-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-base-100">
              <div className="space-y-1">
                <p className="font-display font-semibold text-base text-base-content">
                  Chưa có đầu sách nào có lượt đánh giá công khai
                </p>
                <p className="text-sm text-[color:var(--hh-ink-500)] max-w-2xl">
                  Sau khi hoàn tất đơn hàng, bạn có thể vào trang chi tiết sách để chấm sao và chia sẻ cảm nhận đầu tiên cho cộng đồng.
                </p>
              </div>
              <Link
                to="/books"
                className="btn btn-primary btn-sm rounded-xl px-4 font-semibold shrink-0"
              >
                Xem sách trên kệ
              </Link>
            </div>
          ) : (
            <div className={`grid ${ratedGridCols} gap-3.5 sm:gap-5`}>
              {ratedBooks.map((book) => (
                <BookCard key={book.Id} book={book} />
              ))}
            </div>
          )}
        </section>

        {/* Dải cam kết dịch vụ & CTA chuyển sang trang Sản phẩm */}
        <section aria-labelledby="trust-pillars-heading" className="hh-surface-card overflow-hidden">
          <h2 id="trust-pillars-heading" className="sr-only">
            Cam kết dịch vụ tại HiHIBookstore
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-8 p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-6 bg-base-100">
              <div className="space-y-2">
                <PackageCheck className="w-5 h-5 text-primary" aria-hidden="true" />
                <h3 className="font-display font-bold text-base text-base-content">
                  Tồn kho chính xác
                </h3>
                <p className="text-xs text-[color:var(--hh-ink-500)] leading-relaxed">
                  Mỗi đơn hàng đều kiểm tra và giữ tồn kho tức thì khi đặt, đảm bảo không bán vượt số lượng thực tế.
                </p>
              </div>
              <div className="space-y-2">
                <ShieldCheck className="w-5 h-5 text-primary" aria-hidden="true" />
                <h3 className="font-display font-bold text-base text-base-content">
                  Đánh giá kiểm chứng
                </h3>
                <p className="text-xs text-[color:var(--hh-ink-500)] leading-relaxed">
                  Chỉ tài khoản đã nhận đơn hàng hoàn tất mới có quyền chấm sao và nhận xét cho cuốn sách đã mua.
                </p>
              </div>
              <div className="space-y-2">
                <TicketPercent className="w-5 h-5 text-secondary" aria-hidden="true" />
                <h3 className="font-display font-bold text-base text-base-content">
                  Voucher minh bạch
                </h3>
                <p className="text-xs text-[color:var(--hh-ink-500)] leading-relaxed">
                  Kiểm tra ngay mức giảm, điều kiện đơn tối thiểu và trần giảm giá trước khi xác nhận đặt hàng.
                </p>
              </div>
            </div>

            <div className="lg:col-span-4 p-6 sm:p-8 bg-[#EFE8DA] border-t lg:border-t-0 lg:border-l border-base-300 flex flex-col justify-center items-start gap-4">
              <div className="space-y-1.5">
                <h3 className="font-display text-xl font-bold text-base-content">
                  Tìm đúng cuốn sách bạn cần
                </h3>
                <p className="text-sm text-[color:var(--hh-ink-700)]">
                  Sử dụng bộ lọc kết hợp theo nhà xuất bản, tác giả, khoảng giá và số sao.
                </p>
              </div>
              <Link
                to="/books"
                className="btn btn-primary rounded-xl px-5 gap-2 font-semibold"
              >
                <span>Xem tất cả sản phẩm</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
