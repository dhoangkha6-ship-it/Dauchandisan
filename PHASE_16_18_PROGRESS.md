# PHASE 16, 17 & 18 — PROGRESS REPORT
**Dự án:** DẤU CHÂN DI SẢN – AI EDUCAMP 2027  
**Phạm vi:** Phase 16 (`HUE-07` – Bản hòa ca thiên nhiên), Phase 17 (`HUE-08` – Huế hôm nay – Huế ngày mai), Phase 18 (Hộ chiếu, Tổng kết hành trình, Cinematic, Chứng nhận & Hồ sơ học tập số)

## 1. Các module đã triển khai
- **Phase 16 (`HUE-07`, 7 nhiệm vụ):** `src/heritage/stations/HUE_07/station.data.ts`, `Hue07StationScene.tsx` (lazy-loaded).
- **Phase 17 (`HUE-08`, 6 nhiệm vụ):** `src/heritage/stations/HUE_08/station.data.ts`, `Hue08StationScene.tsx`, `SustainableCityBuilderGame.tsx` (City Builder 3 chặng, ngân sách 100đ, 4 chỉ số 20..100, 6 dự án, hoàn tác, PNG, phản biện `pending_review`).
- **Phase 18 (Grand Journey Completion):**
  - SQLite tables không phá hủy trong `server/db.ts`: `student_learning_artifacts`, `journey_certificates`.
  - Backend APIs trong `server/passportRoutes.ts`: `POST /api/passport/artifacts`, `GET /api/passport/journey-summary`, `POST /api/passport/certificate` (xác thực 8/8 dấu từ server, idempotent).
  - Giao diện `src/features/passport/GrandJourneyCompletionPanel.tsx` tích hợp tại `S13` (`/student/achievements`): Final Cinematic 5 cảnh có nút Bỏ qua, Bảng tổng kết Hành trình, Chứng nhận Hoàn thành (tải PNG & In/PDF), 9 Danh hiệu, Hồ sơ Sản phẩm Học tập Số, và Phản tư theo Mô hình 5K.

## 2. Danh sách 13 nhiệm vụ Phase 16–17
- **HUE-07 (`NHÀ THÁM HIỂM XANH`):** `H07_M01` (Nhà địa lí nhí, L6), `H07_M02` (Từ núi xuống biển, L7), `H07_M03` (Bản đồ khoáng sản Thanh Tân, L7), `H07_M04` (Trạm khí tượng 2004 Bảng 2.1, L7), `H07_M05` (Hành trình giọt nước, L7), `H07_M06` (Truy tìm sinh vật & đất, L7), `H07_M07` (Ứng phó thiên tai an toàn, L6–7).
- **HUE-08 (`CÔNG DÂN DI SẢN`):** `H08_M01` (Những cộng đồng cùng chung sống, L6), `H08_M02` (Bức tranh dân số 2009–2021, L8), `H08_M03` (Nghề nghiệp tương lai Bảng 2.3 2015–2021, L8), `H08_M04` (Không ai bị bỏ lại phía sau, L7), `H08_M05` (Em là công dân Huế – theo sách L8 thời điểm biên soạn, L8), `H08_M06` (Em xây dựng Huế tương lai – City Builder, L8).

## 3. Tài nguyên / hạng mục ghi nhận trung thực
- Trạm `HUE-04` (chưa nằm trong phạm vi Phase 14–18) tiếp tục giữ trạng thái `CONTENT_PENDING` minh bạch cho tới khi có gói nội dung phê duyệt.
- Không cài thêm thư viện nặng; biểu đồ và xuất ảnh PNG/Chứng nhận sử dụng SVG & Canvas 2D thuần nhẹ.