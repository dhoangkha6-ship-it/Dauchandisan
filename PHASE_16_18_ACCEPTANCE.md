# PHASE 16, 17 & 18 — ACCEPTANCE CHECKLIST
**Kết quả kiểm thử tự động:** `106 / 106 PASS` (`src/tests/*.test.ts`), `tsc --noEmit`: `0` lỗi, `vite build`: `PASS`.

## Phase 16 — `HUE-07` (Huế – Bản hòa ca thiên nhiên)
- [x] **PASS** — Trạm 07 mở đúng trên bản đồ Huế (`AVAILABLE`, `STAMP-HUE-07`).
- [x] **PASS** — Đủ 7 nhiệm vụ (`H07_M01`..`H07_M07`), không trùng ID, có nguồn GDĐP 6–7.
- [x] **PASS** — Không gian thiên nhiên 2.5D có chiều sâu, nhân vật Chibi 3D điều khiển được & 7 khu vực tương tác.
- [x] **PASS** — Lát cắt địa hình Tây → Đông, khoáng sản Thanh Tân, biểu đồ khí hậu 2004 đúng tuyệt đối số liệu Bảng 2.1 (`29,4°C` T7, `754mm` T10, `38mm` T3).
- [x] **PASS** — Thủy văn giọt nước 5 bước, sinh vật Bạch Mã – Tam Giang & đất (Nam Đông/Cồn Hến/Thủy Biều), 3 tình huống thiên tai an toàn không đếm ngược.
- [x] **PASS** — Lưu tiến độ SQLite & cấp con dấu `NHÀ THÁM HIỂM XANH` theo khối lớp.

## Phase 17 — `HUE-08` (Huế hôm nay – Huế ngày mai)
- [x] **PASS** — Trạm 08 mở đúng trên bản đồ Huế (`AVAILABLE`, `STAMP-HUE-08`).
- [x] **PASS** — Đủ 6 nhiệm vụ (`H08_M01`..`H08_M06`), không định kiến dân tộc, ghi rõ năm (2009, 2015, 2019, 2021) và chú thích thời điểm biên soạn sách L8.
- [x] **PASS** — Biểu đồ dân số (`1.153.795`, `28,2x`, `+4,2 điểm phần trăm`) và lao động (`-7đpt`, `+11,9đpt`, `28,7%`) khớp 100% số liệu gốc.
- [x] **PASS** — City Builder `H08_M06`: 5 mốc Hình 3.1 (phân biệt `1804` ≠ `1802`), ngân sách 100đ không âm, không trùng dự án, 4 chỉ số tối đa 100, phương án `90đ -> 85/70/90/95` đã kiểm thử tự động, hoàn tác, lưu SQLite & phản biện `pending_review`.
- [x] **PASS** — Con dấu `CÔNG DÂN DI SẢN` cấp đúng điều kiện khối lớp.

## Phase 18 — Heritage Passport, Grand Journey Completion & Certificate
- [x] **PASS** — Hộ chiếu đồng bộ tài khoản, 8 vị trí con dấu, không cấp trùng, không tự cấp từ client.
- [x] **PASS** — Màn hình tổng kết `HÀNH TRÌNH CỦA EM`, Final Cinematic 5 cảnh có nút Bỏ qua, Hồ sơ Sản phẩm Học tập Số, Phản tư 5K (K1–K5).
- [x] **PASS** — Chứng nhận Hoàn thành chỉ cấp phía server khi đủ 8/8 con dấu hợp lệ (trả 409 khi chưa đủ, idempotent khi gọi lại), hỗ trợ tải PNG & In/PDF, không giả mạo con dấu nhà trường/nhà nước.
- [x] **PASS** — Kiểm thử hồi quy toàn hệ thống: **106 / 106 PASS** (`0` lỗi), giữ nguyên 46/46 routes và toàn bộ dữ liệu cũ.