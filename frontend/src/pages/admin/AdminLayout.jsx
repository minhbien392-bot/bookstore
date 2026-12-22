import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import {
  ClipboardList,
  BookMarked,
  Users,
  Building2,
  Tags,
  TicketPercent,
  ArrowLeft,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';

const ADMIN_NAV = [
  { to: '/admin', end: true, label: 'Đơn hàng & Tổng quan', icon: ClipboardList },
  { to: '/admin/books', label: 'Quản lý Sách', icon: BookMarked },
  { to: '/admin/authors', label: 'Tác giả', icon: Users },
  { to: '/admin/publishers', label: 'Nhà xuất bản', icon: Building2 },
  { to: '/admin/categories', label: 'Thể loại', icon: Tags },
  { to: '/admin/vouchers', label: 'Voucher khuyến mãi', icon: TicketPercent },
];

export default function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarDialogRef = useRef(null);
  const sidebarBtnRef = useRef(null);

  useEffect(() => {
    const dialog = sidebarDialogRef.current;
    if (!dialog) return;
    if (sidebarOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [sidebarOpen]);

  const currentNav =
    ADMIN_NAV.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || ADMIN_NAV[0];

  const navContent = (
    <div className="flex flex-col h-full justify-between gap-6">
      <div className="space-y-4">
        <div className="px-3 py-2.5 rounded-xl bg-[#EFE8DA] border border-base-300 flex items-center gap-2.5">
          <span className="size-8 rounded-lg bg-primary text-primary-content flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-base-content truncate">Khu vực Quản trị</p>
            <p className="text-xs text-[color:var(--hh-ink-500)] truncate">
              {user?.fullName || 'Quản trị viên'}
            </p>
          </div>
        </div>

        <nav aria-label="Menu quản trị" className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-content font-semibold shadow-xs'
                      : 'text-[#44403C] hover:bg-base-200 hover:text-base-content'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-base-300">
        <Link
          to="/"
          className="btn btn-outline btn-sm w-full rounded-xl border-base-300 bg-base-100 hover:bg-base-200 gap-2 font-medium"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Về cửa hàng</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Desktop */}
        <aside className="hidden lg:block lg:col-span-3 hh-surface-card p-4 sticky top-22">
          {navContent}
        </aside>

        {/* Nội dung chính & Topbar */}
        <div className="lg:col-span-9 space-y-5 min-w-0">
          <div className="hh-surface-card px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                ref={sidebarBtnRef}
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-expanded={sidebarOpen}
                aria-controls="admin-mobile-drawer"
                aria-label="Mở menu quản trị"
                className="btn btn-ghost btn-sm h-9 w-9 p-0 rounded-xl border border-base-300 lg:hidden"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-base-content truncate">
                  {currentNav.label}
                </h1>
                <p className="text-xs text-[color:var(--hh-ink-500)] truncate">
                  Quản lý đơn hàng, kho sách, danh mục và voucher khuyến mãi
                </p>
              </div>
            </div>

            <Link
              to="/books"
              className="btn btn-ghost btn-xs sm:btn-sm rounded-xl text-primary hover:bg-[#E7F0EC] gap-1.5 shrink-0"
            >
              <span>Xem kệ sách công khai</span>
            </Link>
          </div>

          <Outlet />
        </div>
      </div>

      {/* Ngăn kéo Sidebar Mobile (<dialog> chuẩn Top Layer) */}
      <dialog
        id="admin-mobile-drawer"
        ref={sidebarDialogRef}
        onClose={() => {
          setSidebarOpen(false);
          setTimeout(() => sidebarBtnRef.current?.focus(), 0);
        }}
        className="modal modal-start lg:hidden"
        aria-label="Menu quản trị di động"
      >
        <div className="modal-box w-72 max-w-[85vw] h-full max-h-none rounded-none p-4 bg-base-100 flex flex-col">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-base-300">
            <span className="font-display font-bold text-base">Menu Quản trị</span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Đóng menu quản trị"
              className="btn btn-ghost btn-sm min-h-9 min-w-9 p-0 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">{navContent}</div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button type="submit" aria-label="Đóng menu quản trị">
            close
          </button>
        </form>
      </dialog>
    </div>
  );
}
