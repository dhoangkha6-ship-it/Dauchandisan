# DANH MỤC KIỂM ĐỊNH BẢO MẬT — DẤU CHÂN DI SẢN V3.0
**Phạm vi:** Authentication, Password Recovery, Access Codes, Session Enforcement, RBAC & AI Privacy

---

## 1. Mật khẩu & Phiên làm việc
- [x] Mật khẩu băm bằng thuật toán `scrypt` với muối ngẫu nhiên (`server/security.ts`), so sánh bằng `timingSafeEqual`.
- [x] Phiên đăng nhập sử dụng token 32 byte ngẫu nhiên, lưu bản băm SHA-256 trong `sessions`, hỗ trợ `HttpOnly; SameSite=Lax` cookie và Bearer in-memory (không lưu mật khẩu hay token trong `localStorage`).
- [x] Rate limiting (`SlidingWindowRateLimiter`) áp dụng cho đăng nhập, đăng ký, kiểm tra mã truy cập, kích hoạt mã và yêu cầu quên mật khẩu.

## 2. Khôi phục Mật khẩu An toàn
- [x] `POST /api/auth/forgot-password` trả về **thông điệp giống hệt nhau** bất kể email có tồn tại hay không (chống Account Enumeration).
- [x] Token khôi phục chỉ lưu bản băm **SHA-256** trong `password_reset_tokens`, hết hạn sau 30 phút, bị vô hiệu hóa khi tạo yêu cầu mới và tiêu thụ duy nhất 1 lần (`used_at`).
- [x] Đặt lại mật khẩu thành công tự động thu hồi toàn bộ phiên đang chạy (`sessions.revoked_at`) và **không tự động khôi phục quyền truy cập đã bị thu hồi (`ACCESS_REVOKED`)**.
- [x] Tuyệt đối không trả token thô hay link đặt lại mật khẩu về HTTP response hoặc console log.

## 3. Kiểm soát Truy cập bằng Mã & Cô lập Dữ liệu
- [x] Mã truy cập gốc chỉ hiển thị 1 lần lúc tạo; CSDL chỉ lưu `code_hash` (SHA-256) và `masked_code`.
- [x] Transaction nguyên tử (`BEGIN IMMEDIATE`) ngăn vượt `max_uses` khi nhiều học sinh đăng ký song song cùng thời điểm.
- [x] `authenticateBearerRequest` kiểm tra `user_access_grants` trên **mọi yêu cầu được bảo vệ** — thu hồi quyền có hiệu lực ngay lập tức đối với phiên đang hoạt động.
- [x] RBAC chặt chẽ phía máy chủ: Học sinh và Giáo viên nhận `403` trên mọi route `/api/admin/*`; Giáo viên chỉ xem được học sinh thuộc lớp mình phụ trách (`403 FORBIDDEN_STUDENT` khi truy cập chéo lớp).
- [x] Super Admin cuối cùng được bảo vệ chống tự khóa (`LAST_SUPER_ADMIN_PROTECTED`), Bootstrap một lần tự động khóa vĩnh viễn sau khi hoàn tất.

## 4. Quản trị Bí mật (Secrets) & Quyền riêng tư AI
- [x] Tất cả khóa bí mật (`RESEND_API_KEY`, `BREVO_API_KEY`, `SMTP_RELAY_TOKEN`, `GEMINI_API_KEY`) chỉ đọc từ `process.env` ở phía máy chủ — không xuất hiện trong bundle `dist/`, mã nguồn hay API trả về trình duyệt.
- [x] Trợ lý AI Giáo viên (`POST /api/platform/ai/teacher-assist`) chỉ nhận ngữ cảnh sư phạm (trạm di sản, khối lớp, yêu cầu giáo viên) — **không gửi PII học sinh**, không tự xuất bản (bắt buộc lưu `DRAFT`), và báo trung thực `422 AI_KEY_NOT_CONFIGURED` khi thiếu khóa.