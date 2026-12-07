# DATA SCHEMA SPECIFICATION (PROPOSED — PHASE 01)

> Tài liệu này định nghĩa mô hình dữ liệu đề xuất cho 17 thực thể cốt lõi (`src/domain/models/databaseEntities.ts`, `src/repositories/contracts.ts`). Trong PHASE 01 chưa kết nối cơ sở dữ liệu bên ngoài và chưa tạo dữ liệu học sinh/điểm số thật.

## 1. Quy ước chung

- Mọi bảng đều có khóa chính (`id: UUID/string`), `created_at`, `updated_at` (ISO-8601 UTC).
- Các thực thể học liệu (`regions`, `heritages`, `resources`, `missions`, `stamps`, `inventory_items`) có trường `publish_status` (`draft | in_review | published | archived`) và `review_status` (`pending | approved | changes_requested`).
- Mọi dữ liệu cá nhân học sinh tuân thủ nguyên tắc sở hữu (`ownership`) và phân quyền RBAC.

## 2. Danh mục 17 bảng dữ liệu

| # | Bảng | Primary Key | Foreign Keys | Ràng buộc duy nhất / Quy tắc nghiệp vụ |
|---|---|---|---|---|
| 1 | `users` | `id` | — | `UNIQUE(email)`; `role IN (STUDENT, TEACHER, ADMIN)` |
| 2 | `characters` | `id` | `user_id → users.id` | `UNIQUE(user_id)` (mỗi học sinh 1 nhân vật chính) |
| 3 | `classes` | `id` | `teacher_id → users.id` | `UNIQUE(join_code)`; thuộc sở hữu của `teacher_id` |
| 4 | `class_members` | `id` | `class_id → classes.id`, `student_id → users.id` | `UNIQUE(class_id, student_id)` |
| 5 | `regions` | `id` | — | `UNIQUE(code)` (VD: `HUE`) |
| 6 | `heritages` | `id` | `region_id → regions.id`, `created_by → users.id` | `UNIQUE(region_id, map_order)`; không `published` nếu chưa duyệt |
| 7 | `resources` | `id` | `heritage_id → heritages.id` | Bắt buộc trích dẫn nguồn (`source_citation`) trước khi duyệt |
| 8 | `missions` | `id` | `heritage_id → heritages.id` | Gắn `stage_id IN (K1..K5)` và `mission_type` chuẩn 12 loại |
| 9 | `assignments` | `id` | `class_id → classes.id`, `teacher_id → users.id` | Phạm vi giao bài theo lớp do giáo viên phụ trách |
| 10 | `mission_attempts` | `id` | `user_id → users.id`, `mission_id → missions.id`, `heritage_id → heritages.id`, `assignment_id → assignments.id (nullable)` | `UNIQUE(user_id, mission_id, assignment_id, attempt_number)`; lưu đầy đủ lịch sử thử lại |
| 11 | `progress` | `id` | `user_id → users.id`, `heritage_id → heritages.id`, `mission_id → missions.id (nullable)`, `assignment_id → assignments.id (nullable)` | Phân biệt rõ `journey_mode` (`FREE_EXPLORATION` vs `ASSIGNED_JOURNEY`) |
| 12 | `stamps` | `id` | `heritage_id → heritages.id` | `UNIQUE(heritage_id)` (1 con dấu chính thức/di sản) |
| 13 | `user_stamps` | `id` | `user_id → users.id`, `stamp_id → stamps.id`, `heritage_id → heritages.id`, `assignment_id → assignments.id (nullable)` | **`UNIQUE(user_id, stamp_id)` và `UNIQUE(user_id, heritage_id)`** — chống cấp trùng con dấu |
| 14 | `inventory_items` | `id` | — | `UNIQUE(code)` |
| 15 | `user_inventory` | `id` | `user_id → users.id`, `item_id → inventory_items.id` | `UNIQUE(user_id, item_id)` |
| 16 | `journals` | `id` | `user_id → users.id`, `heritage_id → heritages.id (nullable)`, `assignment_id → assignments.id (nullable)` | Quyền sở hữu thuộc `user_id`; giáo viên chỉ đọc khi `is_submitted_to_teacher = true` trong lớp phụ trách |
| 17 | `assessments` | `id` | `attempt_id → mission_attempts.id`, `student_id → users.id`, `teacher_id → users.id`, `assignment_id → assignments.id (nullable)` | Gắn kết quả duyệt giáo viên (`APPROVED | NEEDS_REVISION`) và nhận xét |
