import { Link } from 'react-router-dom';
import { ShieldCheck, TicketPercent, PackageCheck } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="bg-base-100 border-t border-base-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-base-300/80">
          <div className="md:col-span-5 space-y-3">
            <Link to="/" className="inline-block">
              <BrandLogo />
            </Link>
            <p className="text-sm text-[#5E574E] leading-relaxed max-w-md">
              Nhà sách trực tuyến HiHIBookstore — nơi bạn tra cứu sách theo tên, mã ISBN, tác giả, nhà xuất bản và theo dõi hành trình đơn hàng minh bạch.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h2 className="font-display font-semibold text-sm text-base-content">
              Khám phá
            </h2>
            <ul className="space-y-1.5 text-sm text-[#5E574E]">
              <li>
                <Link to="/" className="hover:text-primary transition-colors">
                  Trang chủ
                </Link>
              </li>
              <li>
                <Link to="/books" className="hover:text-primary transition-colors">
                  Tất cả sản phẩm
                </Link>
              </li>
              <li>
                <Link to="/books?sortBy=rating_desc" className="hover:text-primary transition-colors">
                  Sách đánh giá cao
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-primary transition-colors">
                  Giỏ hàng & Thanh toán
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-primary transition-colors">
                  Lịch sử đơn hàng
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h2 className="font-display font-semibold text-sm text-base-content">
              Cam kết vận hành
            </h2>
            <ul className="space-y-2 text-xs text-[#5E574E]">
              <li className="flex items-start gap-2">
                <PackageCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <span>Giữ và cập nhật tồn kho tự động theo thời gian thực khi đặt hàng.</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <span>Đánh giá có kiểm chứng từ tài khoản đã hoàn tất đơn hàng.</span>
              </li>
              <li className="flex items-start gap-2">
                <TicketPercent className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                <span>Kiểm tra điều kiện và mức giảm Voucher minh bạch trước khi đặt.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5E574E]">
          <span>© {new Date().getFullYear()} HiHIBookstore. Tủ sách trực tuyến.</span>
          <span>Mọi đơn giá hiển thị bằng VNĐ (₫).</span>
        </div>
      </div>
    </footer>
  );
}
