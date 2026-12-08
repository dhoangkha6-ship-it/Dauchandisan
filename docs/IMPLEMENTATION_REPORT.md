# BÁO CÁO TRIỂN KHAI HỆ THỐNG — DẤU CHÂN DI SẢN V3.0
**Dự án:** DẤU CHÂN DI SẢN — AI Educamp 2027  
**Phiên bản:** Admin Portal, Teacher Workspace & Secure Access System V3.0  
**Kiến trúc:** React 19 + TypeScript + Vite 8 + Express + Node SQLite (`node:sqlite`, WAL mode)

---

## 1. Tổng quan các phân hệ đã hoàn thiện

1. **Hệ thống Khôi phục Mật khẩu & Dịch vụ Email Thực tế (`server/emailService.ts`, `server/authRoutes.ts`)**
   - Xây dựng 3 màn hình xác thực mới: `/auth/forgot-password`, `/auth/reset-password`, `/auth/activate`.
   - Token đặt lại mật khẩu 32 byte ngẫu nhiên, lưu băm **SHA-256** (`password_reset_tokens`), hiệu lực 30 phút, sử dụng duy nhất 1 lần (`used_at`), tự động thu hồi mọi phiên cũ (`sessions.revoked_at`) và không bao giờ vượt qua lệnh thu hồi quyền truy cập (`user_access_grants`).
   - Hỗ trợ gửi email thực tế qua **Resend API**, **Brevo API**, hoặc **SMTP Relay** đọc hoàn toàn từ biến môi trường máy chủ; mẫu email HTML + Plain-Text mang nhận diện *Dấu Chân Di Sản*. Khi chưa cấu hình API key, hệ thống ghi nhận trung thực trạng thái `NOT_CONFIGURED` vào bảng `email_delivery_logs` (tuyệt đối không giả lập gửi thành công).

2. **Hệ thống Kiểm soát Truy cập bằng Mã (`server/accessControlService.ts`, `server/accessControlRoutes.ts`)**
   - Hỗ trợ đầy đủ 5 loại mã: `PERSONAL` (cá nhân 1 lần), `CLASSROOM` (lớp học, tự động ghép học sinh vào lớp), `TEACHER` (giáo viên), `DEMO` (trải nghiệm có thời hạn), `SESSION` (mã phiên cho Chế độ 2).
   - Chuỗi mã gốc chỉ hiển thị duy nhất 1 lần khi tạo (kèm link mời `?code=...`); CSDL chỉ lưu `code_hash` (SHA-256) và `masked_code`.
   - Kiểm tra mã đọc-chỉ (`POST /api/auth/validate-access-code`) không làm giảm `used_count`.
   - Kích hoạt mã nguyên tử trong SQLite transaction (`BEGIN IMMEDIATE` + `UPDATE ... WHERE used_count < max_uses`) chống vượt quá lượt khi đăng ký đồng thời.
   - Tách biệt rõ ràng **Đóng đăng ký mã** (`LOCKED`) với **Thu hồi quyền người dùng đã kích hoạt** (`REVOKED` + thu hồi phiên ngay lập tức) và luôn **bảo toàn toàn bộ dữ liệu học tập** (nhân vật, Hộ chiếu, con dấu, phản tư).

3. **Cổng Quản trị Hệ thống Hoàn chỉnh (`/admin/*`)**
   - Xây dựng 3 trang quản trị mới: `/admin/access-codes`, `/admin/access-settings`, `/admin/email-settings`.
   - Thay thế toàn bộ 6 module chờ cũ trong `AdminPendingModules.tsx` bằng giao diện kết nối trực tiếp SQLite: Lớp học (`/admin/classes`), Kho di sản (`/admin/heritages`), Nhiệm vụ 5K & AI Logs (`/admin/missions`), Tài nguyên học thuật (`/admin/assets`), Báo cáo AI Educamp 2027 xuất CSV/PDF (`/admin/reports`), Cài đặt hệ thống (`/admin/settings`).
   - Chuông thông báo trực tiếp (`NotificationBell`) đồng bộ qua `/api/platform/notifications`.

4. **Không gian Giáo viên Đầy đủ & Đồng bộ Học sinh (`server/teacherRoutes.ts`, `server/platformRoutes.ts`)**
   - Cô lập dữ liệu nghiêm ngặt theo lớp phụ trách (`403 FORBIDDEN_STUDENT` khi giáo viên lớp khác truy cập hồ sơ học sinh).
   - Bổ sung **Bản đồ nhiệt Tiến độ (Heatmap)** (`/api/teacher/progress-heatmap`), **Quản lý Hộ chiếu học sinh** (`/api/teacher/passports`), **Ngân hàng câu hỏi CRUD** (`/api/teacher/question-bank` với quy trình `DRAFT` → `APPROVED`), và **Trợ lý AI Gemini phía máy chủ** (`/api/platform/ai/teacher-assist`, báo trung thực `422 AI_KEY_NOT_CONFIGURED` khi chưa gắn `GEMINI_API_KEY`).
   - Tích hợp **Tham gia lớp bằng Mã lớp** (`POST /api/platform/join-class`) và **Thông báo thời gian thực** trong Student Hub (`S12`).

---

## 2. Bảo toàn tính tương thích ngược (Zero Regression)
- Giữ nguyên toàn bộ trải nghiệm Trang chủ 2.5D, Chọn vai trò, Xưởng Nhân vật 6 bước, FPT School Huế, Thư viện 7 phân khu, Bản đồ Việt Nam (Hoàng Sa & Trường Sa), Bản đồ Huế, Trạm `HUE-01`, `HUE-02`, `HUE-03` và Hộ chiếu Di sản.
- Kết quả kiểm định: `tsc --noEmit` (0 lỗi), `vite build` (thành công 1.75s), **94/94 bài kiểm thử tự động PASS** (93 test cũ + bộ E2E V3.0 mới).