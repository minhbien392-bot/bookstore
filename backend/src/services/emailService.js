const nodemailer = require('nodemailer');

/**
 * Định dạng số tiền nguyên VNĐ để hiển thị trong email.
 */
const formatVnd = (amount) => `${Number(amount || 0).toLocaleString('vi-VN')} VNĐ`;

/**
 * Escape ký tự HTML cơ bản tránh vỡ giao diện hoặc chèn markup từ dữ liệu người dùng.
 */
const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Tạo Nodemailer transporter từ biến môi trường nếu đã cấu hình đầy đủ SMTP.
 */
const createTransporter = () => {
  const host = process.env.SMTP_HOST;
  const parsedPort = Number(process.env.SMTP_PORT);
  const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: { user, pass },
  });
};

/**
 * Gửi email xác nhận đơn hàng bất đồng bộ.
 * Nếu chưa cấu hình SMTP hoặc gửi lỗi, chỉ log cảnh báo ra console để không làm hỏng API đặt hàng.
 */
const sendOrderConfirmationEmail = async (order) => {
  try {
    const recipientEmail = order?.Users?.Email;
    if (!recipientEmail) {
      console.warn(`[EmailService] Thiếu email người nhận cho đơn hàng #${order?.Id}`);
      return;
    }

    const items = Array.isArray(order.OrderItems) ? order.OrderItems : [];
    const transporter = createTransporter();

    if (!transporter) {
      console.warn(
        `[EmailService] Chưa cấu hình SMTP trong .env (SMTP_HOST/SMTP_USER/SMTP_PASS). Fallback log email xác nhận đơn hàng #${order.Id} tới ${recipientEmail} - Tổng tiền: ${formatVnd(order.TotalAmount)}`
      );
      return;
    }

    const itemRowsHtml = items
      .map(
        (item) =>
          `<tr>
            <td style="padding:6px 10px;border:1px solid #ddd;">${escapeHtml(item.Books?.Title || `Sách #${item.BookId}`)}</td>
            <td style="padding:6px 10px;border:1px solid #ddd;text-align:center;">${item.Quantity}</td>
            <td style="padding:6px 10px;border:1px solid #ddd;text-align:right;">${formatVnd(item.PriceAtPurchase)}</td>
          </tr>`
      )
      .join('');

    const itemLinesText = items
      .map(
        (item) =>
          `- ${item.Books?.Title || `Sách #${item.BookId}`} x${item.Quantity}: ${formatVnd(item.PriceAtPurchase)}`
      )
      .join('\n');

    const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER;

    await transporter.sendMail({
      from: `"HiHiBookstore" <${fromAddress}>`,
      to: recipientEmail,
      subject: `[HiHiBookstore] Xác nhận đơn hàng #${order.Id}`,
      text: [
        `Xin chào ${order.ReceiverName},`,
        `Đơn hàng #${order.Id} của bạn đã được tiếp nhận với trạng thái PENDING.`,
        '',
        'Chi tiết sản phẩm:',
        itemLinesText,
        '',
        `Tạm tính: ${formatVnd(order.Subtotal)}`,
        `Giảm giá: ${formatVnd(order.DiscountAmount)}`,
        `Tổng thanh toán: ${formatVnd(order.TotalAmount)}`,
        `Địa chỉ giao hàng: ${order.ShippingAddress}`,
        `Số điện thoại: ${order.ReceiverPhone}`,
      ].join('\n'),
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.5;color:#222;">
          <h2>Xác nhận đơn hàng #${order.Id}</h2>
          <p>Xin chào <strong>${escapeHtml(order.ReceiverName)}</strong>,</p>
          <p>Cảm ơn bạn đã đặt hàng tại <strong>HiHiBookstore</strong>. Đơn hàng của bạn đang ở trạng thái <strong>PENDING</strong>.</p>
          <table style="border-collapse:collapse;width:100%;max-width:600px;margin:12px 0;">
            <thead>
              <tr style="background:#f5f5f5;">
                <th style="padding:6px 10px;border:1px solid #ddd;text-align:left;">Sách</th>
                <th style="padding:6px 10px;border:1px solid #ddd;text-align:center;">SL</th>
                <th style="padding:6px 10px;border:1px solid #ddd;text-align:right;">Đơn giá</th>
              </tr>
            </thead>
            <tbody>${itemRowsHtml}</tbody>
          </table>
          <p><strong>Tạm tính:</strong> ${formatVnd(order.Subtotal)}</p>
          <p><strong>Giảm giá:</strong> ${formatVnd(order.DiscountAmount)}</p>
          <p><strong>Tổng thanh toán:</strong> ${formatVnd(order.TotalAmount)}</p>
          <p><strong>Địa chỉ giao hàng:</strong> ${escapeHtml(order.ShippingAddress)}</p>
          <p><strong>Số điện thoại:</strong> ${escapeHtml(order.ReceiverPhone)}</p>
        </div>
      `,
    });
  } catch (error) {
    console.warn(`[EmailService] Gửi email đơn hàng #${order?.Id} thất bại: ${error.message}`);
  }
};

module.exports = { sendOrderConfirmationEmail };
