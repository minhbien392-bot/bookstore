import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { setUnauthorizedHandler } from './api/axiosClient';
import { useAuthStore } from './stores/useAuthStore';
import { useToastStore } from './stores/useToastStore';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ToastContainer from './components/ToastContainer';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import BooksPage from './pages/BooksPage';
import BookDetailPage from './pages/BookDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CartCheckoutPage from './pages/CartCheckoutPage';
import MyOrdersPage from './pages/MyOrdersPage';

import AdminLayout from './pages/admin/AdminLayout';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminBooksPage from './pages/admin/AdminBooksPage';
import AdminCatalogPage from './pages/admin/AdminCatalogPage';
import AdminVouchersPage from './pages/admin/AdminVouchersPage';

const ROUTE_TITLES = [
  { match: (p) => p === '/', title: 'HiHIBookstore — Nhà sách trực tuyến' },
  { match: (p) => p === '/books', title: 'Tủ sách HiHIBookstore — Sản phẩm' },
  { match: (p) => p.startsWith('/books/'), title: 'Chi tiết sách — HiHIBookstore' },
  { match: (p) => p === '/cart', title: 'Giỏ hàng & Thanh toán — HiHIBookstore' },
  { match: (p) => p === '/orders', title: 'Lịch sử đơn hàng — HiHIBookstore' },
  { match: (p) => p === '/login', title: 'Đăng nhập — HiHIBookstore' },
  { match: (p) => p === '/register', title: 'Đăng ký — HiHIBookstore' },
  { match: (p) => p === '/admin', title: 'Quản trị đơn hàng — HiHIBookstore' },
  { match: (p) => p.startsWith('/admin/books'), title: 'Quản lý Sách — HiHIBookstore' },
  { match: (p) => p.startsWith('/admin/authors'), title: 'Quản lý Tác giả — HiHIBookstore' },
  { match: (p) => p.startsWith('/admin/publishers'), title: 'Quản lý Nhà xuất bản — HiHIBookstore' },
  { match: (p) => p.startsWith('/admin/categories'), title: 'Quản lý Thể loại — HiHIBookstore' },
  { match: (p) => p.startsWith('/admin/vouchers'), title: 'Quản lý Voucher — HiHIBookstore' },
];

function RouteEffects() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const matched = ROUTE_TITLES.find((item) => item.match(pathname));
    document.title = matched ? matched.title : 'Không tìm thấy trang — HiHIBookstore';

    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return null;
}

function NotFoundView() {
  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5">
      <div className="hh-surface-card p-8 sm:p-10 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-secondary">404</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-base-content">
          Trang bạn tìm không tồn tại
        </h1>
        <p className="text-sm text-[color:var(--hh-ink-500)] leading-relaxed">
          Đường dẫn có thể đã thay đổi hoặc nhập sai địa chỉ. Hãy quay về trang chủ hoặc dạo qua tủ sách HiHIBookstore.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link to="/" className="btn btn-primary h-10 rounded-xl px-5 font-semibold">
            Về trang chủ
          </Link>
          <Link to="/books" className="btn btn-outline h-10 rounded-xl px-5 font-semibold">
            Xem tủ sách
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { token, refreshProfile, logout } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      showToast('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại', 'warning');
    });
  }, [logout, showToast]);

  useEffect(() => {
    if (token) {
      refreshProfile();
    }
  }, []);

  return (
    <BrowserRouter>
      <RouteEffects />
      <div className="min-h-dvh flex flex-col bg-base-200 text-base-content">
        <a
          href="#main-content"
          className="fixed top-3 left-3 z-[100] px-4 py-2.5 rounded-xl bg-primary text-primary-content text-sm font-semibold shadow-lg -translate-y-24 opacity-0 pointer-events-none focus:translate-y-0 focus:opacity-100 focus:pointer-events-auto transition-transform duration-150"
        >
          Bỏ qua tới nội dung chính
        </a>
        <Navbar />
        <ToastContainer />
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/books" element={<BooksPage />} />
            <Route path="/books/:id" element={<BookDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/cart" element={<CartCheckoutPage />} />
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <MyOrdersPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminOrdersPage />} />
              <Route path="books" element={<AdminBooksPage />} />
              <Route path="authors" element={<AdminCatalogPage resource="authors" />} />
              <Route path="publishers" element={<AdminCatalogPage resource="publishers" />} />
              <Route path="categories" element={<AdminCatalogPage resource="categories" />} />
              <Route path="vouchers" element={<AdminVouchersPage />} />
            </Route>

            <Route path="*" element={<NotFoundView />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
