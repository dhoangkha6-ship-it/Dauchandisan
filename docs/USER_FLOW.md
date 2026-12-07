# USER FLOW SPECIFICATION — DẤU CHÂN DI SẢN

## 1. User Flow Học sinh — Người chơi lần đầu (Bắt buộc)

1. `WELCOME SCREEN` (`/`)
2. → Bắt đầu hành trình
3. → Lựa chọn vai trò học sinh (`/welcome`)
4. → Đăng nhập hoặc đăng ký (`/login`, `/register`)
5. → Khởi tạo nhân vật (`/student/character`)
6. → Xuất hiện tại FPT School Huế (`/student/school`)
7. → Tiếp nhận nhiệm vụ mở đầu
8. → Di chuyển đến thư viện (`/student/library`)
9. → Gặp nhân vật hướng dẫn
10. → Nhận hộ chiếu di sản
11. → Mở bản đồ Việt Nam (`/student/world-map`)
12. → Lựa chọn Huế
13. → Mở bản đồ Huế (`/student/map/hue`)
14. → Lựa chọn một điểm khám phá đang được mở
15. → Tiếp nhận hành trình 5K (`/student/heritage/:id`)
16. → Hoàn thành các nhiệm vụ (`/student/mission/:id`)
17. → Đánh giá kết quả (`/student/result/:id`)
18. → Nhận con dấu nếu đạt yêu cầu
19. → Cập nhật hộ chiếu (`/student/passport`) và túi đồ (`/student/inventory`)
20. → Trở về bản đồ Huế (`/student/map/hue`).

## 2. User Flow Học sinh — Người chơi quay lại

Sau khi đăng nhập, hệ thống kiểm tra:
- Trạng thái khởi tạo nhân vật (`CharacterStore.isInitialized`).
- Trạng thái nhận hộ chiếu (`PassportStore.passportStatus`).
- Nhiệm vụ đang thực hiện và tiến độ đã lưu (`JourneyStore`).

Nếu đã hoàn thành phần khởi đầu, **không yêu cầu lặp lại** tạo nhân vật hoặc nhận hộ chiếu. Cho phép trực tiếp:
- Tiếp tục hành trình đang dở.
- Trở về bản đồ.
- Kiểm tra hành trình được giao (`/student/assignments`).
- Mở hộ chiếu hoặc túi đồ.

## 3. Phân tách chế độ học tập

- **Free Exploration (`FREE_EXPLORATION`):** Học sinh tự lựa chọn di sản khám phá.
- **Assigned Journey (`ASSIGNED_JOURNEY`):** Học sinh thực hiện hành trình do giáo viên giao gắn với `assignmentId`.
- Dữ liệu tiến độ, lịch sử làm bài và kết quả của hai chế độ được phân tách khóa dữ liệu rõ ràng (`buildProgressPartitionKey`).

## 4. User Flow Giáo viên (Phi-RPG, Quản lý chuyên nghiệp)

Đăng nhập giáo viên (`/login`)
→ Tổng quan (`/teacher/dashboard`)
→ Quản lý lớp học (`/teacher/classes`)
→ Tạo lớp hoặc mở lớp hiện có (`/teacher/classes/:id`)
→ Lựa chọn học liệu di sản (`/teacher/heritages`)
→ Thiết kế hành trình / nhiệm vụ học tập (`/teacher/missions`, `/teacher/missions/create`)
→ Giao nhiệm vụ (`/teacher/assignments`)
→ Theo dõi tiến độ
→ Đánh giá sản phẩm học tập và nhận xét (`/teacher/assessment`)
→ Tổng hợp báo cáo (`/teacher/reports`).
