import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, token } = useAuthStore();
  const location = useLocation();

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && user.role !== 'ADMIN') {
    return (
      <div className="max-w-lg mx-auto my-16 px-4">
        <div className="hh-surface-card p-8 text-center space-y-4">
          <div className="inline-flex p-3.5 rounded-2xl bg-red-50 text-error border border-red-200">
            <ShieldAlert className="w-10 h-10" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-bold text-base-content">
            Không có quyền truy cập (403)
          </h1>
          <p className="text-sm text-[#5E574E] leading-relaxed">
            Khu vực này chỉ dành cho tài khoản quản trị viên (ADMIN). Vui lòng quay lại trang cửa hàng.
          </p>
          <div className="pt-1">
            <Link to="/" className="btn btn-primary btn-sm rounded-xl gap-1.5">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Quay về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
