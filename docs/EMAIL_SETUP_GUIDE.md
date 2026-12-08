# HƯỚNG DẪN CẤU HÌNH EMAIL THỰC TẾ (PASSWORD RECOVERY & LIFECYCLE EMAILS)
**Hệ thống:** DẤU CHÂN DI SẢN V3.0 — AI Educamp 2027

---

## 1. Nguyên tắc hoạt động trung thực
- Dịch vụ gửi email (`server/emailService.ts`) chạy hoàn toàn ở phía máy chủ và **không bao giờ lưu khóa API trong mã nguồn hoặc trình duyệt**.
- Khi chưa thiết lập biến môi trường, hệ thống **không giả lập gửi thành công**: mọi lệnh gửi được ghi nhận rõ ràng với trạng thái `NOT_CONFIGURED` trong bảng `email_delivery_logs` và hiển thị minh bạch tại `/admin/email-settings`.

## 2. Chọn một trong 3 nhà cung cấp được hỗ trợ

### Phương án A — Resend API (Khuyên dùng)
1. Tạo tài khoản tại [resend.com](https://resend.com) và xác minh tên miền gửi (ví dụ `dauchandisan.edu.vn`) bằng bản ghi DNS **SPF** và **DKIM**.
2. Tạo API Key có quyền *Sending access*.
3. Thiết lập trong tệp `.env` phía máy chủ:
   ```env
   RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxx
   EMAIL_FROM=no-reply@dauchandisan.edu.vn
   APP_BASE_URL=https://dauchandisan.edu.vn
   ```

### Phương án B — Brevo Transactional API
1. Tạo tài khoản tại [brevo.com](https://www.brevo.com), xác minh tên miền / địa chỉ người gửi và lấy SMTP/API v3 key.
2. Thiết lập trong `.env`:
   ```env
   BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxxxxxxxxx
   EMAIL_FROM=no-reply@dauchandisan.edu.vn
   APP_BASE_URL=https://dauchandisan.edu.vn
   ```

### Phương án C — Custom SMTP Relay Webhook
Nếu nhà trường có dịch vụ relay nội bộ nhận JSON (`fromName`, `fromEmail`, `to`, `subject`, `html`, `text`):
```env
SMTP_RELAY_URL=https://mail-relay.school.edu.vn/api/send
SMTP_RELAY_TOKEN=your_secret_bearer_token
EMAIL_FROM=no-reply@school.edu.vn
```

## 3. Kiểm thử thực tế sau khi cấu hình
1. Khởi động lại máy chủ Node/Express để nạp biến môi trường mới.
2. Đăng nhập Super Admin → truy cập `/admin/email-settings`.
3. Xác nhận thẻ **Nhà cung cấp Email** hiển thị `RESEND` / `BREVO` / `SMTP_RELAY` với nhãn *Đã cấu hình khóa máy chủ*.
4. Nhập địa chỉ email thực của bạn vào ô **Gửi Email kiểm tra thực tế** và nhấn *Gửi thử*.
5. Kiểm tra hộp thư đến (và Spam nếu tên miền mới) và xác nhận trạng thái `ACCEPTED` kèm `providerMessageId` trong bảng **Nhật ký gửi Email**.
6. Kiểm tra thêm luồng **Quên mật khẩu** tại `/auth/forgot-password` để xác nhận liên kết `https://<APP_BASE_URL>/auth/reset-password?token=...` hoạt động hoàn chỉnh.