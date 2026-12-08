# TÀI LIỆU CƠ SỞ DỮ LIỆU SQLITE — DẤU CHÂN DI SẢN V3.0
**Tệp nguồn schema:** `server/db.ts`  
**Động cơ:** Node.js native `node:sqlite` (`DatabaseSync`), chế độ `WAL` + `PRAGMA foreign_keys = ON`.

---

## 1. Các bảng hiện hữu được bảo toàn nguyên vẹn (Phases 01–13)
- **Xác thực & Quản trị:** `users`, `user_roles`, `sessions`, `login_events`, `teacher_verifications`, `user_activity`, `admin_audit_logs`, `system_settings`.
- **Hành trình học tập & Gameplay:** `characters`, `school_progress`, `library_progress`, `passports`, `regions`, `stamps`, `user_stamps`, `hue_map_progress`, `heritage_progress`, `heritage_quest_progress`, `heritage_game_attempts`, `heritage_discoveries`, `heritage_reflections`.
- **Teacher LMS:** `teacher_classes`, `class_assignments`, `teacher_rubric_reviews`.

## 2. Tám (08) bảng mới bổ sung cho V3.0

| Bảng | Khóa chính & Chỉ mục | Chức năng & Ràng buộc chính |
|---|---|---|
| `password_reset_tokens` | PK `id`; Index `user_id`, `expires_at`; Unique `token_hash` | Lưu mã băm SHA-256 khôi phục mật khẩu 1 lần (`used_at`, `expires_at`, `requested_ip`), FK `users(id) ON DELETE CASCADE`. |
| `email_delivery_logs` | PK `id`; Index `created_at` | Nhật ký gửi email trung thực: `recipient_masked`, `email_type`, `provider`, `delivery_status IN ('QUEUED','ACCEPTED','FAILED','NOT_CONFIGURED')`, `provider_message_id`, `error_message`. |
| `access_codes` | PK `id`; Unique `code_hash`; Index `status`, `target_role` | Quản lý 5 loại mã (`PERSONAL`, `CLASSROOM`, `TEACHER`, `DEMO`, `SESSION`), `max_uses`, `used_count`, `class_id`, `allowed_emails_json`, `registration_expires_at`, `access_duration_days`, `status`. |
| `access_code_redemptions` | PK `id`; Unique `(access_code_id, user_id)` | Nhật ký ai đã kích hoạt mã nào (đảm bảo idempotent và hỗ trợ thu hồi quyền theo mã). |
| `user_access_grants` | PK `user_id`; Index `access_status` | Trạng thái quyền truy cập hiệu lực tức thời của từng tài khoản (`GRANTED`, `UNACTIVATED`, `EXPIRED`, `LOCKED`, `REVOKED`), `source_type IN ('ACCESS_CODE','ADMIN_DIRECT','LEGACY_MIGRATED','OPEN_REGISTRATION')`, `expires_at`, `revoke_reason`. |
| `question_bank` | PK `id`; Index `teacher_user_id`, `station_id` | Ngân hàng câu hỏi giáo viên (7 dạng câu hỏi, 3 mức nhận thức, cờ `ai_generated`, quy trình `publish_status IN ('DRAFT','APPROVED')`). |
| `notifications` | PK `id`; Unique `dedupe_key`; Index `(user_id, is_read)` | Thông báo thời gian thực cho Học sinh, Giáo viên, Super Admin — chống trùng lặp tuyệt đối nhờ `INSERT OR IGNORE` + `dedupe_key`. |
| `ai_usage_logs` | PK `id`; Index `created_at` | Nhật ký sử dụng Trợ lý AI sư phạm (`user_id`, `role`, `feature_type`, `provider`, `status`) phục vụ kiểm toán minh bạch. |

## 3. Tham số `system_settings` mới trong V3.0
- `registration_access_policy`: `ACCESS_CODE_REQUIRED` (mặc định trên máy chủ thực tế) | `ADMIN_ONLY` | `CLOSED` | `OPEN`.
- `login_access_mode`: `ONE_TIME_ACTIVATION` (Chế độ 1) | `SESSION_CODE_PER_LOGIN` (Chế độ 2).
- `teacher_code_required`: `'true' | 'false'`.
- `teacher_approval_required`: `'true' | 'false'`.
- `email_sender_name`: Tên hiển thị thương hiệu trên email gửi đi (mặc định `Dấu chân di sản`).