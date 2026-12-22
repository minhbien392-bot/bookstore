import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { UserPlus, AlertCircle, Eye, EyeOff, BookOpen } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useToastStore } from '../stores/useToastStore';
import { getErrorMessage } from '../utils/format';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, loading, user, token } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  if (token && user) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/'} replace />;
  }

  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }

    try {
      await register(fullName.trim(), email.trim(), password);
      showToast('Đăng ký tài khoản thành công! Vui lòng đăng nhập.', 'success');
      navigate('/login');
    } catch (err) {
      setError(getErrorMessage(err, 'Đăng ký thất bại'));
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="hh-surface-card overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5 bg-[#1B4D3E] text-[#FAF7F0] p-7 sm:p-9 flex flex-col justify-between gap-8">
          <div className="space-y-3">
            <BookOpen className="w-8 h-8 text-[#F5C16C]" aria-hidden="true" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
              Tạo tài khoản độc giả HiHIBookstore
            </h1>
            <p className="text-sm text-[#D6E4DD] leading-relaxed">
              Chỉ mất một phút để đăng ký và bắt đầu đặt sách, lưu lịch sử đơn hàng và nhận thông báo xác nhận qua email.
            </p>
          </div>
          <p className="text-xs text-[#E2ECE7]">
            Tài khoản mới mặc định có vai trò Khách hàng với đầy đủ tính năng mua sắm, theo dõi đơn và đánh giá sách đã mua.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="md:col-span-7 p-7 sm:p-10 space-y-4 bg-base-100">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-primary font-display font-bold text-xl">
              <UserPlus className="w-5 h-5" aria-hidden="true" />
              <span>Đăng ký thành viên</span>
            </div>
            <p className="text-sm text-[#5E574E]">Điền đầy đủ thông tin bên dưới để tạo tài khoản.</p>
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
            <label htmlFor="reg-fullname" className="block text-xs font-semibold text-base-content">
              Họ và tên *
            </label>
            <input
              id="reg-fullname"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="input input-bordered h-11 w-full bg-base-100 rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs font-semibold text-base-content">
              Email *
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input input-bordered h-11 w-full bg-base-100 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="block text-xs font-semibold text-base-content">
                Mật khẩu (tối thiểu 6 ký tự) *
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="input input-bordered h-11 w-full pr-10 bg-base-100 rounded-xl"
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
              {password.length > 0 && password.length < 6 && (
                <p className="text-xs text-error">Mật khẩu cần ít nhất 6 ký tự.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-confirm" className="block text-xs font-semibold text-base-content">
                Xác nhận mật khẩu *
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu"
                aria-invalid={passwordMismatch}
                className={`input input-bordered h-11 w-full bg-base-100 rounded-xl ${
                  passwordMismatch ? 'input-error' : ''
                }`}
              />
              {passwordMismatch && (
                <p className="text-xs text-error">Mật khẩu xác nhận chưa khớp.</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full h-11 rounded-xl font-semibold text-base mt-2"
          >
            {loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
          </button>

          <p className="text-center text-sm text-[#5E574E]">
            Đã có tài khoản?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Đăng nhập
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
