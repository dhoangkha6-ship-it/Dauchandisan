# HƯỚNG DẪN VẬN HÀNH HỆ THỐNG MÃ TRUY CẬP (ACCESS CODE SYSTEM)
**Hệ thống:** DẤU CHÂN DI SẢN V3.0 — AI Educamp 2027

---

## 1. Năm loại Mã truy cập & Mục đích sử dụng

| Loại mã | Đối tượng | Hành vi mặc định | Ứng dụng thực tế |
|---|---|---|---|
| `CLASSROOM` | `STUDENT` | Giới hạn lượt `max_uses`, có thể gắn `class_id` để tự động ghép học sinh vào lớp | Triển khai đại trà theo từng lớp 6A, 7A, 8A |
| `PERSONAL` | `STUDENT` / `TEACHER` | Tự động khóa `max_uses = 1`, có thể khóa theo danh sách email | Cấp riêng cho từng tài khoản cá nhân |
| `TEACHER` | `TEACHER` | Dành riêng cho cổng đăng ký Giáo viên | Mời giáo viên tổ Lịch sử – Địa lý tham gia |
| `DEMO` | `STUDENT` / `TEACHER` | Thường đặt kèm `access_duration_days` (VD: 7 ngày) và `registration_expires_at` | Cấp cho Ban giám khảo AI Educamp 2027 |
| `SESSION` | `STUDENT` / `TEACHER` | Mã phiên bắt buộc khi bật Chế độ 2 (`SESSION_CODE_PER_LOGIN`) | Kiểm soát truy cập trong từng tiết học / buổi thi |

## 2. Cơ chế chống vượt lượt & bảo mật mã
- **Lưu trữ một chiều:** Mã gốc dạng `DCDS-<PREFIX>-<6 ký tự ngẫu nhiên>` chỉ hiển thị 1 lần trong hộp thoại sau khi tạo. CSDL chỉ lưu `code_hash = SHA-256(code)` và `masked_code`.
- **Kiểm tra không trừ lượt:** Endpoint `POST /api/auth/validate-access-code` chỉ kiểm tra tính hợp lệ, vai trò, email giới hạn và thời hạn mà **không giảm `used_count`**.
- **Kích hoạt nguyên tử:** Khi đăng ký hoặc kích hoạt (`/auth/activate`), máy chủ mở SQLite transaction `BEGIN IMMEDIATE` và chạy `UPDATE access_codes SET used_count = used_count + 1 ... WHERE id = ? AND status = 'ACTIVE' AND used_count < max_uses`. Kiểm thử đồng thời (`Promise.all`) xác nhận không bao giờ vượt quá `max_uses`.

## 3. Phân biệt Đóng đăng ký vs. Thu hồi Quyền người dùng
- **Đóng đăng ký (`LOCKED`):** Ngăn không cho người mới dùng mã đó đăng ký thêm. Các học sinh đã dùng mã trước đó vẫn tiếp tục học bình thường.
- **Thu hồi quyền người dùng (`POST /api/admin/access-codes/:id/revoke-users` hoặc `REVOKE_USERS`):**
  - Cập nhật `user_access_grants.access_status = 'REVOKED'`.
  - Thu hồi ngay toàn bộ phiên đang hoạt động trong bảng `sessions`.
  - **Không xóa bất kỳ dữ liệu học tập nào** (nhân vật, Hộ chiếu, con dấu, điểm Rubric vẫn nguyên vẹn). Khi Quản trị viên nhấn **Khôi phục quyền (`RESTORE_USERS`)**, người dùng đăng nhập lại và tiếp tục đúng tiến độ trước đó.

## 4. Quy trình mở khóa tài khoản (`/auth/activate`)
- Tài khoản cần kích hoạt mới hoặc bị chuyển sang trạng thái `UNACTIVATED` (qua Legacy Migration) được điều hướng về `/auth/activate`.
- Người dùng nhập Mã truy cập (có thể bấm *Kiểm tra mã* trước), đăng nhập xác nhận và mở khóa ngay lập tức.