# HƯỚNG DẪN SỬ DỤNG KHÔNG GIAN GIÁO VIÊN (TEACHER WORKSPACE)
**Hệ thống:** DẤU CHÂN DI SẢN V3.0 — AI Educamp 2027

---

## 1. Đăng ký & Kích hoạt tài khoản Giáo viên
1. Chọn vai trò **Giáo viên** tại `/auth` → chuyển sang tab **Đăng ký** (`/auth/teacher?tab=register`).
2. Nhập Họ tên, Email công việc, Đơn vị công tác, Mật khẩu và **Mã truy cập Giáo viên** (nếu hệ thống đang bật chế độ yêu cầu mã).
3. Tài khoản mới ở trạng thái `PENDING_VERIFICATION` cho đến khi Super Admin phê duyệt. Sau khi được duyệt, đăng nhập để vào `/teacher/dashboard`.

## 2. Quản lý Lớp học & Ghép Học sinh (`T02`)
- Vào **Quản lý lớp** (`/teacher/classes`) → tạo lớp mới (chọn khối `GRADE_6`, `GRADE_7` hoặc `GRADE_8`).
- Hệ thống tự sinh **Mã tham gia lớp (Join Code)** dạng `HUE7-XXXX`.
- Học sinh có thể gia nhập lớp bằng 2 cách:
  1. Nhập **Mã truy cập lớp học** (`CLASSROOM`) do Quản trị viên cấp khi đăng ký.
  2. Vào mục **Hành trình được giao (`S12`)** trên tài khoản học sinh và nhập **Mã tham gia lớp** của thầy/cô.
- **Bảo mật dữ liệu:** Giáo viên chỉ xem được hồ sơ, tiến độ và bài làm của học sinh thuộc các lớp mình phụ trách.

## 3. Giao hành trình & Chấm điểm Rubric 0–2 (`T08` & `T09`)
- Tại **Giao hành trình** (`/teacher/assignments`): chọn lớp, chọn các trạm (`HUE-01`, `HUE-02`, `HUE-03`), đặt hạn nộp và ghi chú. Học sinh trong lớp sẽ nhận thông báo ngay lập tức trên chuông thông báo và tại trang `S12`.
- Tại **Đánh giá Rubric** (`/teacher/assessment`): đọc bài phản tư / câu hỏi mở của học sinh, chấm mức điểm **0 / 1 / 2**, nhập nhận xét khích lệ và chọn *Duyệt & Lưu* hoặc *Góp ý bổ sung*. Học sinh sẽ nhận thông báo kết quả ngay trong Nhật ký (`S11`).

## 4. Ngân hàng Câu hỏi, Heatmap & Trợ lý AI Sư phạm (`T06`, `T10`, `T11`)
- **Ngân hàng câu hỏi (`T06`)**: Soạn câu hỏi trắc nghiệm, tự luận hoặc tình huống bảo tồn di sản; quản lý quy trình `NHÁP (DRAFT)` → `ĐÃ DUYỆT (APPROVED)`.
- **Bản đồ nhiệt Tiến độ & Hộ chiếu (`T10`)**: Quan sát ma trận Học sinh × Trạm di sản (Đã khắc dấu / Đang học / Chưa bắt đầu), danh sách Hộ chiếu Di sản của lớp và xuất báo cáo **CSV** hoặc **In / Lưu PDF**.
- **Trợ lý AI Sư phạm (`T11`)**: Hỗ trợ 5 tác vụ sư phạm bằng Gemini phía máy chủ (khi quản trị viên đã cấu hình `GEMINI_API_KEY`). Mọi nội dung AI tạo ra khi lưu vào Ngân hàng câu hỏi đều bắt buộc ở trạng thái `DRAFT` để giáo viên rà soát trước khi sử dụng.