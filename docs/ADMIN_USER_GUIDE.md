# HƯỚNG DẪN SỬ DỤNG CỔNG QUẢN TRỊ VIÊN (SUPER ADMIN)
**Hệ thống:** DẤU CHÂN DI SẢN V3.0 — AI Educamp 2027

---

## 1. Khởi tạo Super Admin một lần (Owner Bootstrap)
1. Truy cập `http://localhost:3000/admin/login` (hoặc tên miền triển khai).
2. Khi hệ thống chưa có Super Admin nào, màn hình **Thiết lập Quản trị viên Chủ sở hữu** sẽ hiển thị duy nhất 1 lần.
3. Nhập Email quản trị, Họ tên hiển thị, và Mật khẩu mạnh (≥ 8 ký tự gồm chữ và số). Nếu biến môi trường `SUPER_ADMIN_BOOTSTRAP_TOKEN` được bật, nhập mã kích hoạt tương ứng.
4. Sau khi khởi tạo, cơ chế Bootstrap tự động **khóa vĩnh viễn** (`bootstrap_locked = true`). Từ lần sau, `/admin/login` chỉ hiển thị biểu mẫu Đăng nhập Super Admin.

## 2. Tạo và quản lý Mã truy cập (`/admin/access-codes`)
- **Chọn loại mã phù hợp:**
  - `CLASSROOM`: Gắn với một lớp học cụ thể; học sinh đăng ký sẽ tự động gia nhập lớp đó.
  - `PERSONAL`: Cấp riêng 1 lượt cho 1 người dùng (có thể giới hạn theo danh sách email).
  - `TEACHER`: Dành riêng cho tài khoản giáo viên.
  - `DEMO`: Mã trải nghiệm ngắn hạn cho hội đồng giám khảo / sự kiện AI Educamp 2027.
  - `SESSION`: Mã phiên dùng cho Chế độ 2 (yêu cầu nhập mã mỗi lần đăng nhập).
- **Sao chép mã 1 lần:** Ngay sau khi nhấn *Tạo mã truy cập*, hộp thoại hiển thị chuỗi mã gốc và **Link mời trực tiếp** (tự điền sẵn mã). Hãy sao chép và gửi cho giáo viên/lớp học ngay vì CSDL chỉ lưu mã băm SHA-256.
- **Đóng đăng ký vs. Thu hồi người dùng:**
  - Nhấn **Đóng đăng ký** (`LOCKED`): Chỉ chặn đăng ký mới; những học sinh đã kích hoạt vẫn học bình thường.
  - Nhấn **Thu hồi user**: Hệ thống hiển thị trước số lượng tài khoản bị ảnh hưởng (`dryRun`), sau khi xác nhận sẽ thu hồi quyền và phiên đang chạy ngay lập tức nhưng **giữ nguyên toàn bộ nhân vật, Hộ chiếu, con dấu và tiến độ học tập**.

## 3. Chính sách truy cập & Chuyển đổi tài khoản cũ (`/admin/access-settings`)
- Chuyển linh hoạt giữa 4 chính sách đăng ký: `ACCESS_CODE_REQUIRED` (Khuyên dùng), `ADMIN_ONLY`, `CLOSED`, hoặc `OPEN`.
- Chọn **Chế độ 1** (kích hoạt 1 lần) hoặc **Chế độ 2** (nhập Mã phiên mỗi lần đăng nhập cho buổi thi/học tập trung).
- Dùng khối **Legacy Migration** để cấp quyền trực tiếp hoặc yêu cầu nhập mã cho các tài khoản tạo trước V3.0.

## 4. Phê duyệt Giáo viên & Giám sát Hệ thống
- Khi có giáo viên đăng ký mới, chuông thông báo trên thanh tiêu đề sẽ sáng lên. Vào `/admin/teachers` để xem đơn vị công tác và nhấn **Phê duyệt** hoặc **Từ chối**.
- Theo dõi toàn bộ lớp học (`/admin/classes`), kho di sản (`/admin/heritages`), nhật ký gửi email (`/admin/email-settings`), nhật ký kiểm toán (`/admin/security`) và xuất báo cáo CSV/PDF (`/admin/reports`).