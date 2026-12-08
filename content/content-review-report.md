# BÁO CÁO RÀ SOÁT HỌC LIỆU GỐC (CONTENT REVIEW REPORT)
**Dự án:** DẤU CHÂN DI SẢN – AI EDUCAMP 2027  
**Phiên bản:** 1.0.0  
**Thời điểm tạo:** 2026-12-08T06:58:19.373Z

---

## 1. Tổng hợp nguồn tài liệu đã xử lí
| Mã nguồn | Tên tài liệu | Tổng trang PDF | Khoảng trang in | Phương pháp trích xuất | Quy đổi trang |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `GDDP_HUE_06` | Tài liệu GDĐP tỉnh Thừa Thiên Huế – Lớp 6 | 65 | 2–63 | OCR ảnh quét toàn bộ 65 trang | `pdfPage = printedPage + 1` (PDF 3–64 là ảnh 2 trang cắt CropBox) |
| `GDDP_HUE_07` | Tài liệu GDĐP tỉnh Thừa Thiên Huế – Lớp 7 | 83 | 1–78 | Trích xuất văn bản trực tiếp (127.974 ký tự) | `pdfPage = printedPage + 2` (trang in 3–78) |
| `GDDP_HUE_08` | Tài liệu GDĐP tỉnh Thừa Thiên Huế – Lớp 8 | 83 | 2–77 | OCR ảnh quét toàn bộ 83 trang | `pdfPage = printedPage + 3` (trang in 2–77) |

**Tổng cộng:** 231/231 trang PDF đã được đọc, đối chiếu số trang in và chuẩn hóa thành **33 Knowledge Items** bao phủ trọn vẹn 15 Chủ đề của cả 3 khối lớp 6–7–8.

---

## 2. Nội dung cần giáo viên kiểm duyệt & lưu ý đặc biệt (`needs_verification`)
1. **Sai lệch chính tả tên địa danh di tích Chăm-pa (`K6_C2_B3` / Trạm `HUE-01`):**
   - **Sách gốc GDĐP Lớp 6 (trang in 24, PDF 25):** in là **"Văn Trạch Hoà"** (*Bệ thờ ở di tích Văn Trạch Hoà, huyện Phong Điền*).
   - **Dữ liệu seed hiện có tại `HUE_01/station.content.ts`:** ghi là **"Vân Trạch Hòa"**.
   - **Đề xuất:** Đưa vào hàng đợi kiểm duyệt để giáo viên quyết định chuẩn hóa thống nhất theo bản in sách giáo khoa ("Văn Trạch Hoà").
2. **Số liệu đơn vị hành chính & dân cư theo mốc thời gian (`K6_C1_B2`, `K8_C4_B1`, `K8_C4_B3`):**
   - Sách GDĐP Lớp 6 và Lớp 8 biên soạn theo số liệu giai đoạn **2015–2023** (tỉnh Thừa Thiên Huế có 9 đơn vị hành chính cấp huyện; TP. Huế sau 01/7/2021 có 36 xã/phường; tỉ lệ đô thị hóa 52,8% năm 2021; 15 đô thị năm 2023).
   - Từ năm 2025, Thừa Thiên Huế trở thành **thành phố Huế trực thuộc Trung ương**. Mọi câu hỏi sử dụng số liệu sách đều phải ghi rõ mốc năm ("theo số liệu năm 2021/2023") và chờ giáo viên bổ sung chú thích cập nhật.
3. **Chất liệu Phù điêu Bát Bửu tại lăng Thiệu Trị (`H03_M03`):**
   - Sách GDĐP Lớp 7 (tr. 52–54) xác nhận chủ đề *bát bửu* và 4 chất liệu điêu khắc (đá, đồng, gỗ, vôi vữa khảm sành sứ), cần giáo viên đối chiếu thêm nguồn ảnh gốc cho chi tiết chất liệu gỗ của phù điêu Bát Bửu lăng Thiệu Trị.
4. **Quy tắc phê duyệt giáo viên:**
   - Toàn bộ 33 Knowledge Items mới trích xuất giữ nguyên `teacherApproved: false` (`extracted` hoặc `needs_verification`). Hệ thống **không bao giờ** tự đánh dấu AI trích xuất là đã giáo viên duyệt.

---

## 3. Danh sách nguồn còn thiếu
- **Bộ 45 prompt chi tiết về các nhiệm vụ học tập tại 8 trạm di sản:** Không tồn tại trong workspace hoặc thư mục tài liệu cung cấp (chỉ có 12 Master Prompts Phase 00–12). Vì vậy, 15 khung nhiệm vụ cho 5 trạm **HUE-04 đến HUE-08** được khởi tạo ở trạng thái **`draft`** (`gradedOfficial: false`) bám sát 100% 3 sách GDĐP gốc và không cấp con dấu cho tới khi giáo viên phê duyệt xuất bản.