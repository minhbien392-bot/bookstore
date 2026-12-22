import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, AlertCircle, Eye, EyeOff, BookOpen, ShieldCheck, TicketPercent } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useToastStore } from '../stores/useToastStore';
import { getErrorMessage } from '../utils/format';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loading, user, token } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const redirectTo = location.state?.from?.pathname || '/';

  if (token && user) {
    return <Navigate to={user.role === 'ADMIN' && redirectTo === '/' ? '/admin' : redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const user = await login(email.trim(), password);
      showToast(`Chào mừng ${user.fullName}!`, 'success');
      navigate(user.role === 'ADMIN' && redirectTo === '/' ? '/admin' : redirectTo, {
        replace: true,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Đăng nhập thất bại'));
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="hh-surface-card overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Cột trái: Nhận diện hiệu sách */}
        <div className="md:col-span-5 bg-[#1B4D3E] text-[#FAF7F0] p-7 sm:p-9 flex flex-col justify-between gap-8">
          <div className="space-y-3">
            <BookOpen className="w-8 h-8 text-[#F5C16C]" aria-hidden="true" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
              Chào mừng trở lại HiHIBookstore
            </h1>
            <p className="text-sm text-[#D6E4DD] leading-relaxed">
              Đăng nhập để quản lý giỏ hàng, áp dụng mã giảm giá và theo dõi tình trạng từng đơn sách bạn đã đặt.
            </p>
          </div>

          <ul className="space-y-2.5 text-xs text-[#E2ECE7]">
            <li className="flex items-center gap-2">
              <TicketPercent className="w-4 h-4 text-[#F5C16C] shrink-0" aria-hidden="true" />
              <span>Kiểm tra & áp dụng Voucher trực tiếp khi thanh toán</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#F5C16C] shrink-0" aria-hidden="true" />
              <span>Gửi đánh giá xác thực cho đơn hàng đã hoàn tất</span>
            </li>
          </ul>
        </div>

        {/* Cột phải: Form đăng nhập */}
        <form onSubmit={handleSubmit} className="md:col-span-7 p-7 sm:p-10 space-y-5 bg-base-100">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-primary font-display font-bold text-xl">
              <LogIn className="w-5 h-5" aria-hidden="true" />
              <span>Đăng nhập tài khoản</span>
            </div>
            <p className="text-sm text-[#5E574E]">
              Nhập email và mật khẩu đã đăng ký tại HiHIBookstore.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-semibold text-base-content">
              Email *
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input input-bordered h-11 w-full bg-base-100 rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-semibold text-base-content">
              Mật khẩu *
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="input input-bordered h-11 w-full pr-11 bg-base-100 rounded-xl"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="btn btn-ghost btn-sm min-w-9 min-h-9 p-0 rounded-lg absolute right-1 top-1/2 -translate-y-1/2 text-[color:var(--hh-ink-500)]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full h-11 rounded-xl font-semibold text-base"
          >
            {loading ? 'Đang xử lý...' : 'Đăng nhập'}
          </button>

          <p className="text-center text-sm text-[#5E574E]">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="font-semibold text-primary hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
