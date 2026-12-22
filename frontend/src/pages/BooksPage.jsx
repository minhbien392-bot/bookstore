import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  SlidersHorizontal,
  RotateCcw,
  Search,
  X,
  Star,
  BookOpen,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import BookCard from '../components/BookCard';
import BookCardSkeleton from '../components/BookCardSkeleton';
import Pagination from '../components/Pagination';
import { formatVnd, getErrorMessage } from '../utils/format';

const PRICE_PRESETS = [
  { id: 'under-100', label: 'Dưới 100.000 ₫', min: '', max: '100000' },
  { id: '100-250', label: '100.000 – 250.000 ₫', min: '100000', max: '250000' },
  { id: 'over-250', label: 'Trên 250.000 ₫', min: '250000', max: '' },
];

const RATING_OPTIONS = [
  { value: '', label: 'Tất cả mức sao' },
  { value: '4', label: 'Từ 4 sao trở lên' },
  { value: '3', label: 'Từ 3 sao trở lên' },
  { value: '2', label: 'Từ 2 sao trở lên' },
  { value: '1', label: 'Từ 1 sao trở lên' },
];

export default function BooksPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [catalogs, setCatalogs] = useState({ authors: [], categories: [], publishers: [] });
  const [catalogError, setCatalogError] = useState('');
  const [booksData, setBooksData] = useState({ books: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const mobileFilterDialogRef = useRef(null);
  const mobileFilterTriggerRef = useRef(null);

  useEffect(() => {
    const dialog = mobileFilterDialogRef.current;
    if (!dialog) return;
    if (mobileFilterOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [mobileFilterOpen]);

  // Đọc bộ lọc chuẩn trực tiếp từ URL query params
  const urlFilters = useMemo(
    () => ({
      search: searchParams.get('search') || '',
      categoryId: searchParams.get('categoryId') || '',
      authorId: searchParams.get('authorId') || '',
      publisherId: searchParams.get('publisherId') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      minRating: searchParams.get('minRating') || '',
      sortBy: searchParams.get('sortBy') || 'newest',
      page: Math.max(1, Number(searchParams.get('page')) || 1),
    }),
    [searchParams]
  );

  // State tạm cho ô gõ văn bản/giá để tránh lag khi gõ tiếng Việt (IME)
  const [searchInput, setSearchInput] = useState(urlFilters.search);
  const [minPriceInput, setMinPriceInput] = useState(urlFilters.minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(urlFilters.maxPrice);

  useEffect(() => {
    setSearchInput(urlFilters.search);
  }, [urlFilters.search]);

  useEffect(() => {
    setMinPriceInput(urlFilters.minPrice);
  }, [urlFilters.minPrice]);

  useEffect(() => {
    setMaxPriceInput(urlFilters.maxPrice);
  }, [urlFilters.maxPrice]);

  // Kiểm tra lỗi nhập khoảng giá trước khi gọi API
  const priceRangeError = useMemo(() => {
    const min = minPriceInput !== '' ? Number(minPriceInput) : null;
    const max = maxPriceInput !== '' ? Number(maxPriceInput) : null;
    if ((min !== null && (!Number.isFinite(min) || min < 0)) || (max !== null && (!Number.isFinite(max) || max < 0))) {
      return 'Giá sách phải là số không âm';
    }
    if (min !== null && max !== null && min > max) {
      return 'Giá tối thiểu không được lớn hơn giá tối đa';
    }
    return '';
  }, [minPriceInput, maxPriceInput]);

  // Hàm cập nhật URLSearchParams đồng bộ
  const applyParamsUpdate = (updates, { resetPage = true } = {}) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      const normalized = value === undefined || value === null ? '' : String(value).trim();
      if (!normalized || (key === 'sortBy' && normalized === 'newest') || (key === 'page' && normalized === '1')) {
        next.delete(key);
      } else {
        next.set(key, normalized);
      }
    });
    if (resetPage && !Object.prototype.hasOwnProperty.call(updates, 'page')) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  // Debounce từ khóa tìm kiếm -> cập nhật URL query param
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlFilters.search.trim()) return;
    const timer = setTimeout(() => {
      applyParamsUpdate({ search: trimmed });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Debounce khoảng giá -> cập nhật URL query param khi hợp lệ
  useEffect(() => {
    if (priceRangeError) return;
    if (minPriceInput === urlFilters.minPrice && maxPriceInput === urlFilters.maxPrice) return;
    const timer = setTimeout(() => {
      applyParamsUpdate({
        minPrice: minPriceInput,
        maxPrice: maxPriceInput,
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [minPriceInput, maxPriceInput, priceRangeError]);

  // Tải danh mục Thể loại, Tác giả, Nhà xuất bản
  const loadCatalogs = async (signalObj = { ignore: false }) => {
    setCatalogError('');
    try {
      const [catRes, authRes, pubRes] = await Promise.all([
        axiosClient.get('/categories'),
        axiosClient.get('/authors'),
        axiosClient.get('/publishers'),
      ]);
      if (!signalObj.ignore) {
        setCatalogs({
          categories: catRes.data || [],
          authors: authRes.data || [],
          publishers: pubRes.data || [],
        });
      }
    } catch {
      if (!signalObj.ignore) {
        setCatalogError('Không tải được danh mục lọc');
      }
    }
  };

  useEffect(() => {
    const signalObj = { ignore: false };
    loadCatalogs(signalObj);
    return () => {
      signalObj.ignore = true;
    };
  }, []);

  // Tải danh sách sách từ API theo URL params
  const fetchBooks = async (signalObj = { ignore: false }) => {
    if (priceRangeError) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    const params = {
      page: urlFilters.page,
      limit: 12,
      sortBy: urlFilters.sortBy,
    };
    if (urlFilters.search.trim()) params.search = urlFilters.search.trim();
    if (urlFilters.categoryId) params.categoryId = urlFilters.categoryId;
    if (urlFilters.authorId) params.authorId = urlFilters.authorId;
    if (urlFilters.publisherId) params.publisherId = urlFilters.publisherId;
    if (urlFilters.minPrice !== '') params.minPrice = urlFilters.minPrice;
    if (urlFilters.maxPrice !== '') params.maxPrice = urlFilters.maxPrice;
    if (urlFilters.minRating !== '') params.minRating = urlFilters.minRating;

    try {
      const { data } = await axiosClient.get('/books', { params });
      if (!signalObj.ignore) {
        setBooksData(data);
      }
    } catch (err) {
      if (!signalObj.ignore) {
        setError(getErrorMessage(err, 'Không tải được danh sách sách'));
      }
    } finally {
      if (!signalObj.ignore) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const signalObj = { ignore: false };
    fetchBooks(signalObj);
    return () => {
      signalObj.ignore = true;
    };
  }, [urlFilters, priceRangeError]);

  const handleResetFilters = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams({});
  };

  const handlePageChange = (nextPage) => {
    applyParamsUpdate({ page: nextPage }, { resetPage: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Danh sách chip bộ lọc đang bật để hiển thị và gỡ nhanh
  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (urlFilters.search) {
      chips.push({
        key: 'search',
        label: `Từ khóa: "${urlFilters.search}"`,
        onRemove: () => {
          setSearchInput('');
          applyParamsUpdate({ search: '' });
        },
      });
    }
    if (urlFilters.categoryId) {
      const cat = catalogs.categories.find((c) => String(c.Id) === String(urlFilters.categoryId));
      chips.push({
        key: 'categoryId',
        label: `Thể loại: ${cat?.Name || `#${urlFilters.categoryId}`}`,
        onRemove: () => applyParamsUpdate({ categoryId: '' }),
      });
    }
    if (urlFilters.authorId) {
      const author = catalogs.authors.find((a) => String(a.Id) === String(urlFilters.authorId));
      chips.push({
        key: 'authorId',
        label: `Tác giả: ${author?.Name || `#${urlFilters.authorId}`}`,
        onRemove: () => applyParamsUpdate({ authorId: '' }),
      });
    }
    if (urlFilters.publisherId) {
      const pub = catalogs.publishers.find((p) => String(p.Id) === String(urlFilters.publisherId));
      chips.push({
        key: 'publisherId',
        label: `NXB: ${pub?.Name || `#${urlFilters.publisherId}`}`,
        onRemove: () => applyParamsUpdate({ publisherId: '' }),
      });
    }
    if (urlFilters.minPrice !== '' || urlFilters.maxPrice !== '') {
      const fromText = urlFilters.minPrice !== '' ? formatVnd(urlFilters.minPrice) : '0 ₫';
      const toText = urlFilters.maxPrice !== '' ? formatVnd(urlFilters.maxPrice) : 'Trở lên';
      chips.push({
        key: 'price',
        label: `Giá: ${fromText} – ${toText}`,
        onRemove: () => {
          setMinPriceInput('');
          setMaxPriceInput('');
          applyParamsUpdate({ minPrice: '', maxPrice: '' });
        },
      });
    }
    if (urlFilters.minRating !== '') {
      chips.push({
        key: 'minRating',
        label: `Đánh giá: Từ ${urlFilters.minRating} sao`,
        onRemove: () => applyParamsUpdate({ minRating: '' }),
      });
    }
    return chips;
  }, [urlFilters, catalogs]);

  const renderFilterFormBody = ({ showHeaderReset = true } = {}) => (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-base-300">
        <h2 className="font-display font-bold text-base flex items-center gap-2 text-base-content">
          <SlidersHorizontal className="w-4 h-4 text-primary" aria-hidden="true" />
          Bộ lọc sách
        </h2>
        {showHeaderReset && activeFilterChips.length > 0 && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="btn btn-ghost btn-xs min-h-8 text-secondary hover:bg-red-50 gap-1 rounded-lg font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Xóa bộ lọc
          </button>
        )}
      </div>

      {catalogError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
        >
          <span>{catalogError}</span>
          <button
            type="button"
            onClick={() => loadCatalogs()}
            className="font-semibold underline hover:text-primary shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Từ khóa (Tên sách / ISBN) */}
      <div className="space-y-1.5">
        <label htmlFor="filter-search" className="block text-xs font-semibold text-base-content">
          Từ khóa (Tên sách / ISBN)
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyParamsUpdate({ search: searchInput.trim() });
          }}
          className="relative"
        >
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--hh-ink-500)] pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="filter-search"
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Nhập tên sách hoặc ISBN..."
            className="input input-bordered input-sm h-9 w-full pl-9 pr-9 bg-base-200/50 focus:bg-base-100 rounded-xl"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                applyParamsUpdate({ search: '' });
              }}
              aria-label="Xóa từ khóa"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-7 min-h-7 inline-flex items-center justify-center text-[color:var(--hh-ink-500)] hover:text-base-content rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>
      </div>

      {/* Thể loại */}
      <div className="space-y-1.5">
        <label htmlFor="filter-category" className="block text-xs font-semibold text-base-content">
          Thể loại
        </label>
        <select
          id="filter-category"
          value={urlFilters.categoryId}
          onChange={(e) => applyParamsUpdate({ categoryId: e.target.value })}
          className="select select-bordered select-sm h-9 w-full bg-base-100 rounded-xl"
        >
          <option value="">Tất cả thể loại</option>
          {catalogs.categories.map((cat) => (
            <option key={cat.Id} value={cat.Id}>
              {cat.Name}
            </option>
          ))}
        </select>
      </div>

      {/* Tác giả */}
      <div className="space-y-1.5">
        <label htmlFor="filter-author" className="block text-xs font-semibold text-base-content">
          Tác giả
        </label>
        <select
          id="filter-author"
          value={urlFilters.authorId}
          onChange={(e) => applyParamsUpdate({ authorId: e.target.value })}
          className="select select-bordered select-sm h-9 w-full bg-base-100 rounded-xl"
        >
          <option value="">Tất cả tác giả</option>
          {catalogs.authors.map((a) => (
            <option key={a.Id} value={a.Id}>
              {a.Name}
            </option>
          ))}
        </select>
      </div>

      {/* Nhà xuất bản */}
      <div className="space-y-1.5">
        <label htmlFor="filter-publisher" className="block text-xs font-semibold text-base-content">
          Nhà xuất bản
        </label>
        <select
          id="filter-publisher"
          value={urlFilters.publisherId}
          onChange={(e) => applyParamsUpdate({ publisherId: e.target.value })}
          className="select select-bordered select-sm h-9 w-full bg-base-100 rounded-xl"
        >
          <option value="">Tất cả nhà xuất bản</option>
          {catalogs.publishers.map((p) => (
            <option key={p.Id} value={p.Id}>
              {p.Name}
            </option>
          ))}
        </select>
      </div>

      {/* Khoảng giá (VNĐ) */}
      <details open className="group pt-1 border-t border-base-200 space-y-2.5">
        <summary className="list-none flex items-center justify-between cursor-pointer pt-2 text-xs font-semibold text-base-content select-none">
          <span>Khoảng giá (VNĐ)</span>
          <ChevronDown
            className="w-4 h-4 text-[color:var(--hh-ink-500)] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="filter-min-price" className="sr-only">
                Giá từ
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                step={1000}
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                placeholder="Từ (₫)"
                className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="filter-max-price" className="sr-only">
                Giá đến
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                step={1000}
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                placeholder="Đến (₫)"
                className="input input-bordered input-sm h-9 w-full bg-base-100 rounded-xl tabular-nums"
              />
            </div>
          </div>

          {priceRangeError && (
            <p role="alert" className="text-xs text-error font-medium">
              {priceRangeError}
            </p>
          )}

          {/* Mốc giá chọn nhanh */}
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {PRICE_PRESETS.map((preset) => {
              const isSelected = minPriceInput === preset.min && maxPriceInput === preset.max;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    if (isSelected) {
                      setMinPriceInput('');
                      setMaxPriceInput('');
                      applyParamsUpdate({ minPrice: '', maxPrice: '' });
                    } else {
                      setMinPriceInput(preset.min);
                      setMaxPriceInput(preset.max);
                      applyParamsUpdate({ minPrice: preset.min, maxPrice: preset.max });
                    }
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-primary-content border-primary'
                      : 'bg-base-200/70 text-[color:var(--hh-ink-700)] border-base-300 hover:bg-base-200'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </details>

      {/* Đánh giá tối thiểu */}
      <details open className="group pt-1 border-t border-base-200 space-y-2">
        <summary className="list-none flex items-center justify-between cursor-pointer pt-2 text-xs font-semibold text-base-content select-none">
          <span>Đánh giá tối thiểu</span>
          <ChevronDown
            className="w-4 h-4 text-[color:var(--hh-ink-500)] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="flex flex-col gap-1.5 pt-1">
          {RATING_OPTIONS.map((opt) => {
            const isSelected = urlFilters.minRating === opt.value;
            return (
              <button
                key={opt.value || 'all'}
                type="button"
                aria-pressed={isSelected}
                onClick={() => applyParamsUpdate({ minRating: opt.value })}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#E7F0EC] text-primary border-primary/40 font-semibold'
                    : 'bg-base-100 text-base-content border-base-300 hover:bg-base-200/60'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {opt.value ? (
                    <>
                      <span className="inline-flex items-center gap-0.5">
                        {Array.from({ length: Number(opt.value) }, (_, i) => (
                          <Star
                            key={i}
                            className="w-3.5 h-3.5 fill-[#E09F2D] text-[#C87D1A]"
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                      <span>{opt.label}</span>
                    </>
                  ) : (
                    <span>{opt.label}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </details>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header trang Sản phẩm & Breadcrumb */}
      <div className="space-y-2 pb-4 border-b border-base-300">
        <nav aria-label="Breadcrumb" className="text-xs text-[#5E574E] flex items-center gap-2">
          <Link to="/" className="hover:text-primary transition-colors">
            Trang chủ
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-base-content font-medium">Sản phẩm</span>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-base-content">
              Tủ sách HiHIBookstore
            </h1>
            <p className="text-sm text-[#5E574E] mt-1">
              Tìm kiếm theo tên sách, mã ISBN và kết hợp bộ lọc theo nhà xuất bản, tác giả, mức giá.
            </p>
          </div>

          <button
            ref={mobileFilterTriggerRef}
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            aria-expanded={mobileFilterOpen}
            aria-controls="mobile-books-filter-drawer"
            className="btn btn-outline btn-sm min-h-9 rounded-xl border-base-300 bg-base-100 gap-2 lg:hidden"
          >
            <SlidersHorizontal className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>Bộ lọc</span>
            {activeFilterChips.length > 0 && (
              <span className="badge badge-primary badge-xs tabular-nums">
                {activeFilterChips.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar bộ lọc trên Desktop */}
        <aside className="hidden lg:block lg:col-span-3 hh-surface-card p-5 sticky top-22">
          {renderFilterFormBody({ showHeaderReset: true })}
        </aside>

        {/* Khu vực danh sách sách bên phải */}
        <section aria-labelledby="books-results-heading" className="lg:col-span-9 space-y-5">
          {/* Thanh trạng thái kết quả & Sắp xếp */}
          <div className="hh-surface-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <h2
              id="books-results-heading"
              className="font-sans text-sm font-normal text-[color:var(--hh-ink-500)]"
            >
              Tìm thấy{' '}
              <strong className="text-base-content font-semibold tabular-nums">
                {booksData.total}
              </strong>{' '}
              đầu sách
              {urlFilters.page > 1 && (
                <span className="tabular-nums"> — Trang {booksData.page}/{booksData.pages}</span>
              )}
            </h2>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-books" className="text-xs text-[#5E574E] whitespace-nowrap">
                Sắp xếp:
              </label>
              <select
                id="sort-books"
                value={urlFilters.sortBy}
                onChange={(e) => applyParamsUpdate({ sortBy: e.target.value })}
                className="select select-bordered select-sm h-9 bg-base-100 rounded-xl"
              >
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá: Thấp đến cao</option>
                <option value="price_desc">Giá: Cao đến thấp</option>
                <option value="rating_desc">Đánh giá cao nhất</option>
              </select>
            </div>
          </div>

          {/* Các bộ lọc đang kích hoạt */}
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#E7F0EC] text-primary border border-primary/20 px-3 py-1 text-xs font-medium hover:bg-[#D7E7DF] transition-colors cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-secondary hover:underline px-2 py-1 cursor-pointer"
              >
                Xóa tất cả bộ lọc
              </button>
            </div>
          )}

          {/* Lỗi API */}
          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              <span className="flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-error" aria-hidden="true" />
                {error}
              </span>
              <button
                type="button"
                onClick={() => fetchBooks()}
                className="btn btn-xs bg-red-700 hover:bg-red-800 text-white border-none rounded-lg"
              >
                Tải lại
              </button>
            </div>
          )}

          {/* Lưới sản phẩm / Skeleton / Empty State */}
          {loading ? (
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-5">
              {Array.from({ length: 6 }, (_, i) => (
                <BookCardSkeleton key={i} />
              ))}
            </div>
          ) : booksData.books.length === 0 ? (
            <div className="hh-surface-card p-10 text-center space-y-4">
              <BookOpen className="w-9 h-9 text-primary mx-auto" strokeWidth={1.5} aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-base-content">
                  Không tìm thấy cuốn sách phù hợp
                </h2>
                <p className="text-sm text-[#5E574E] max-w-md mx-auto">
                  Thử nới rộng khoảng giá, đổi từ khóa hoặc xóa bớt tiêu chí lọc để xem thêm nhiều tựa sách hơn.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="btn btn-primary btn-sm rounded-xl gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-5">
                {booksData.books.map((book) => (
                  <BookCard key={book.Id} book={book} />
                ))}
              </div>

              {/* Phân trang dùng chung có thu gọn */}
              <Pagination
                page={booksData.page}
                totalPages={booksData.pages}
                onPageChange={handlePageChange}
                ariaLabel="Phân trang danh sách sách"
                className="pt-4"
              />
            </>
          )}
        </section>
      </div>

      {/* Ngăn kéo bộ lọc Mobile (<dialog> chuẩn Top Layer) */}
      <dialog
        id="mobile-books-filter-drawer"
        ref={mobileFilterDialogRef}
        onClose={() => {
          setMobileFilterOpen(false);
          setTimeout(() => mobileFilterTriggerRef.current?.focus(), 0);
        }}
        className="modal modal-end lg:hidden"
        aria-label="Bộ lọc tìm kiếm sách"
      >
        <div className="modal-box w-full max-w-sm h-full max-h-none rounded-none p-5 bg-base-100 flex flex-col justify-between gap-6 overflow-y-auto">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="font-display font-bold text-lg text-base-content">
                Bộ lọc tìm kiếm
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Đóng bộ lọc"
                className="btn btn-ghost btn-sm min-h-9 min-w-9 p-0 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderFilterFormBody({ showHeaderReset: false })}
          </div>

          <div className="sticky bottom-0 bg-base-100 pt-3 border-t border-base-300 flex gap-2">
            <button
              type="button"
              onClick={handleResetFilters}
              className="btn btn-outline btn-sm min-h-9 flex-1 rounded-xl"
            >
              Xóa bộ lọc
            </button>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="btn btn-primary btn-sm min-h-9 flex-1 rounded-xl"
            >
              Xem {booksData.total} sách
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button type="submit" aria-label="Đóng bộ lọc">
            close
          </button>
        </form>
      </dialog>
    </div>
  );
}
