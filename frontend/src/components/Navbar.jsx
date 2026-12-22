import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShoppingCart,
  Search,
  User,
  LogOut,
  Package,
  ShieldCheck,
  Menu,
  X,
  Home,
  Library,
  ChevronDown,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuthStore } from '../stores/useAuthStore';
import { useCartStore } from '../stores/useCartStore';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, logout } = useAuthStore();
  const items = useCartStore((s) => s.items);

  const [keyword, setKeyword] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const accountDropdownRef = useRef(null);
  const accountBtnRef = useRef(null);
  const mobileDialogRef = useRef(null);
  const mobileBtnRef = useRef(null);

  const isAdminRoute = location.pathname.startsWith('/admin');
  const totalCartItems = items.reduce((sum, item) => sum + item.quantity, 0);

  // Đồng bộ ô tìm kiếm khi đang ở trang Sản phẩm (/books) và xóa khi rời khỏi
  useEffect(() => {
    if (location.pathname === '/books') {
      setKeyword(searchParams.get('search') || '');
    } else {
      setKeyword('');
    }
  }, [location.pathname, searchParams]);

  // Đóng mọi menu khi chuyển trang
  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [location.pathname, location.search]);

  // Quản lý dropdown tài khoản (bấm ngoài & Escape)
  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleOutside = (e) => {
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setAccountMenuOpen(false);
        accountBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [accountMenuOpen]);

  // Quản lý mobile drawer bằng native <dialog> (có bẫy focus, Escape và khóa cuộn nền)
  useEffect(() => {
    const dialog = mobileDialogRef.current;
    if (!dialog) return;
    if (mobileMenuOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [mobileMenuOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = keyword.trim();
    navigate(trimmed ? `/books?search=${encodeURIComponent(trimmed)}` : '/books');
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-[#E7F0EC] text-primary font-semibold'
        : 'text-base-content/80 hover:text-base-content hover:bg-base-200'
    }`;

  const userInitial = (user?.fullName || 'U').trim().charAt(0).toUpperCase();
  const roleLabel = user?.role === 'ADMIN' ? 'Quản trị viên' : 'Khách hàng';

  return (
    <header className="sticky top-0 z-40 bg-base-100/95 backdrop-blur-md border-b border-base-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[var(--hh-header-height)] flex items-center justify-between gap-3">
        {/* Logo + Nav chính */}
        <div className="flex items-center gap-6 shrink-0">
          <Link to="/" aria-label="Trang chủ HiHIBookstore" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden md:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Trang chủ
            </NavLink>
            <NavLink to="/books" className={navLinkClass}>
              Sản phẩm
            </NavLink>
          </nav>
        </div>

        {/* Thanh tìm kiếm trung tâm (Desktop — ẩn khi đang ở khu vực Quản trị) */}
        {!isAdminRoute && (
          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Tìm kiếm sách"
            className="hidden lg:flex flex-1 max-w-md mx-2"
          >
            <div className="relative flex w-full items-center">
              <Search
                className="w-4 h-4 text-[color:var(--hh-ink-500)] absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm tên sách hoặc mã ISBN..."
                aria-label="Tìm theo tên sách hoặc mã ISBN"
                className="input input-bordered input-sm w-full h-10 pl-10 pr-20 bg-base-200/70 focus:bg-base-100 border-base-300 rounded-xl text-sm"
              />
              <button
                type="submit"
                className="btn btn-primary btn-xs h-7 px-3 rounded-lg absolute right-1.5 font-medium"
              >
                Tìm
              </button>
            </div>
          </form>
        )}

        {/* Actions bên phải */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Giỏ hàng (ẩn ở Admin để tập trung tác vụ quản trị) */}
          {!isAdminRoute && (
            <Link
              to="/cart"
              aria-label={`Giỏ hàng, hiện có ${totalCartItems} cuốn sách`}
              className="btn btn-ghost btn-sm h-10 px-3 rounded-xl gap-2 border border-transparent hover:border-base-300 hover:bg-base-200/70"
            >
              <span className="relative inline-flex">
                <ShoppingCart className="w-5 h-5 text-base-content" aria-hidden="true" />
                {totalCartItems > 0 && (
                  <span className="absolute -top-2 -right-2.5 min-w-[1.15rem] h-[1.15rem] px-1 rounded-full bg-secondary text-secondary-content text-[11px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                    {totalCartItems > 99 ? '99+' : totalCartItems}
                  </span>
                )}
              </span>
              <span className="hidden sm:inline text-sm font-medium">Giỏ hàng</span>
            </Link>
          )}

          {/* Menu Tài khoản / Admin */}
          {user ? (
            <div className="hidden md:flex items-center gap-2">
              {user.role === 'ADMIN' && !isAdminRoute && (
                <Link
                  to="/admin"
                  className="btn btn-outline btn-primary btn-sm h-10 rounded-xl gap-1.5 font-semibold"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Quản trị</span>
                </Link>
              )}

              <div ref={accountDropdownRef} className="relative">
                <button
                  ref={accountBtnRef}
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  className="btn btn-ghost btn-sm h-10 px-2.5 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 gap-2 font-medium"
                >
                  <span className="size-6 rounded-full bg-primary text-primary-content text-xs font-bold flex items-center justify-center shrink-0">
                    {userInitial}
                  </span>
                  <span className="max-w-28 truncate text-sm">{user.fullName}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[color:var(--hh-ink-500)] transition-transform ${
                      accountMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {accountMenuOpen && (
                  <ul
                    role="menu"
                    aria-label="Menu tài khoản"
                    className="menu bg-base-100 rounded-2xl z-50 w-64 p-2 shadow-lg border border-base-300 mt-2 space-y-0.5 absolute right-0 top-full"
                  >
                    <li role="presentation" className="px-3 py-2 border-b border-base-200 mb-1 pointer-events-none">
                      <span className="text-xs font-semibold text-base-content block truncate p-0">
                        {user.fullName}
                      </span>
                      <span className="text-xs text-[color:var(--hh-ink-500)] block truncate p-0">
                        {user.email} • {roleLabel}
                      </span>
                    </li>
                    <li role="none">
                      <Link
                        role="menuitem"
                        to="/orders"
                        onClick={() => setAccountMenuOpen(false)}
                        className="rounded-lg"
                      >
                        <Package className="w-4 h-4 text-primary" aria-hidden="true" />
                        Lịch sử đơn hàng
                      </Link>
                    </li>
                    {user.role === 'ADMIN' && (
                      <li role="none">
                        <Link
                          role="menuitem"
                          to="/admin"
                          onClick={() => setAccountMenuOpen(false)}
                          className="rounded-lg text-primary font-semibold"
                        >
                          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          Bảng điều khiển quản trị
                        </Link>
                      </li>
                    )}
                    <li role="none">
                      <button
                        role="menuitem"
                        type="button"
                        onClick={handleLogout}
                        className="rounded-lg text-error hover:bg-red-50"
                      >
                        <LogOut className="w-4 h-4" aria-hidden="true" />
                        Đăng xuất
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-1.5">
              <Link to="/login" className="btn btn-ghost btn-sm h-10 rounded-xl font-medium">
                Đăng nhập
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm h-10 rounded-xl px-4 font-semibold">
                Đăng ký
              </Link>
            </div>
          )}

          {/* Nút mở menu Mobile */}
          <button
            ref={mobileBtnRef}
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
            className="btn btn-ghost btn-sm h-10 w-10 p-0 rounded-xl md:hidden border border-base-300"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Thanh tìm kiếm gọn cho Tablet (md..lg — ẩn ở khu vực Quản trị) */}
      {!isAdminRoute && (
        <div className="hidden md:block lg:hidden border-t border-base-200 px-4 sm:px-6 py-2.5 bg-base-100">
          <form onSubmit={handleSearch} role="search" className="max-w-xl mx-auto relative flex items-center">
            <Search
              className="w-4 h-4 text-[color:var(--hh-ink-500)] absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo tên sách hoặc mã ISBN..."
              aria-label="Tìm theo tên sách hoặc mã ISBN"
              className="input input-bordered input-sm w-full h-9 pl-10 pr-16 bg-base-200/70 rounded-xl"
            />
            <button type="submit" className="btn btn-primary btn-xs h-7 px-3 rounded-lg absolute right-1">
              Tìm
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer (<dialog> chuẩn Top Layer) */}
      <dialog
        id="mobile-nav-drawer"
        ref={mobileDialogRef}
        onClose={() => {
          setMobileMenuOpen(false);
          setTimeout(() => mobileBtnRef.current?.focus(), 0);
        }}
        className="modal modal-end md:hidden"
        aria-label="Menu điều hướng di động"
      >
        <div className="modal-box w-80 max-w-[88vw] h-full max-h-none rounded-none p-4 space-y-4 overflow-y-auto bg-base-100">
          <div className="flex items-center justify-between pb-3 border-b border-base-300">
            <BrandLogo />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="btn btn-ghost btn-sm min-h-9 min-w-9 p-0 rounded-xl"
              aria-label="Đóng menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {!isAdminRoute && (
            <form onSubmit={handleSearch} role="search" className="relative flex items-center">
              <Search
                className="w-4 h-4 text-[color:var(--hh-ink-500)] absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm tên sách hoặc ISBN..."
                aria-label="Tìm tên sách hoặc ISBN"
                className="input input-bordered input-sm w-full h-10 pl-10 pr-16 bg-base-200/70 rounded-xl"
              />
              <button type="submit" className="btn btn-primary btn-xs h-7 px-3 rounded-lg absolute right-1.5">
                Tìm
              </button>
            </form>
          )}

          <nav aria-label="Điều hướng di động" className="flex flex-col gap-1.5">
            <NavLink to="/" end className={navLinkClass}>
              <Home className="w-4 h-4" aria-hidden="true" />
              Trang chủ
            </NavLink>
            <NavLink to="/books" className={navLinkClass}>
              <Library className="w-4 h-4" aria-hidden="true" />
              Sản phẩm
            </NavLink>
            {!isAdminRoute && (
              <Link
                to="/cart"
                className="inline-flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-base-content/85 hover:bg-base-200"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  Giỏ hàng
                </span>
                {totalCartItems > 0 && (
                  <span className="badge badge-secondary badge-sm font-bold tabular-nums">
                    {totalCartItems}
                  </span>
                )}
              </Link>
            )}
          </nav>

          {user ? (
            <div className="pt-3 border-t border-base-200 space-y-2">
              <div className="flex items-center gap-2.5 px-1">
                <span className="size-8 rounded-full bg-primary text-primary-content text-xs font-bold flex items-center justify-center shrink-0">
                  {userInitial}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{user.fullName}</p>
                  <p className="text-xs text-[color:var(--hh-ink-500)] truncate">{user.email}</p>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <Link to="/orders" className="btn btn-ghost btn-sm min-h-9 justify-start gap-2 rounded-lg">
                  <Package className="w-4 h-4 text-primary" aria-hidden="true" />
                  Lịch sử đơn hàng
                </Link>
                {user.role === 'ADMIN' && (
                  <Link
                    to="/admin"
                    className="btn btn-ghost btn-sm min-h-9 justify-start gap-2 rounded-lg text-primary font-semibold"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    Bảng điều khiển quản trị
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-ghost btn-sm min-h-9 justify-start gap-2 rounded-lg text-error"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Đăng xuất
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-3 border-t border-base-200 grid grid-cols-2 gap-2">
              <Link to="/login" className="btn btn-outline btn-sm h-10 rounded-xl">
                <User className="w-4 h-4" aria-hidden="true" />
                Đăng nhập
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm h-10 rounded-xl">
                Đăng ký
              </Link>
            </div>
          )}
        </div>
        <form method="dialog" className="modal-backdrop">
          <button type="submit" aria-label="Đóng menu điều hướng">
            close
          </button>
        </form>
      </dialog>
    </header>
  );
}
