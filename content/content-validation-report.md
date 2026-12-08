# BÁO CÁO KIỂM ĐỊNH TỰ ĐỘNG HỌC LIỆU (CONTENT VALIDATION REPORT)
**Dự án:** DẤU CHÂN DI SẢN – AI EDUCAMP 2027  
**Phiên bản kiểm định:** 1.0.0  
**Bộ kiểm thử tự động:** `src/tests/curriculumFoundation.test.ts` + toàn bộ bộ test hệ thống (`src/tests/*.test.ts`)

---

## 1. Kết quả kiểm tra các tiêu chuẩn bắt buộc (Section 12)
| STT | Tiêu chí kiểm định | Trạng thái | Chi tiết xác minh |
| :-: | :--- | :-: | :--- |
| 1 | Không trùng `knowledgeId` và `missionId` | **PASS** | 33/33 `knowledgeId` duy nhất; 31/31 `missionId` duy nhất (16 đã phát hành + 15 khung `draft`). |
| 2 | Đúng 8 trạm di sản (`HUE-01`..`HUE-08`), FPT School Huế là Điểm khởi hành | **PASS** | `startingPoint.id === 'FPT_SCHOOL_HUE'`, `isHeritageStation === false`, `stations.length === 8`. |
| 3 | Mọi Knowledge Item đều có nguồn hợp lệ, trang in & trang PDF | **PASS** | 100% liên kết tới `GDDP_HUE_06`, `GDDP_HUE_07`, `GDDP_HUE_08` kèm `printedPage`, `pdfPage`, `sourceEvidence`. |
| 4 | Không tự động đánh dấu AI trích xuất là đã giáo viên duyệt | **PASS** | 33/33 mục khởi tạo `teacherApproved: false` (`extracted` / `needs_verification`) trong JSON và SQLite. |
| 5 | Câu hỏi đóng có `answerKey`, câu hỏi mở có `rubric` 0–2 | **PASS** | 7 câu đóng đều có `answerKey`; 2 câu mở đều có đủ 3 mức Rubric 0–1–2. |
| 6 | Không lộ `answerKey` xuống client trước khi nộp bài | **PASS** | `GET /api/curriculum/questions` tự động loại bỏ `answerKey` & `explanation` đối với học sinh/khách; chỉ `TEACHER`/`SUPER_ADMIN` mới nhận được. |
| 7 | Nội dung `draft` không nằm trong nhiệm vụ tính điểm / cấp con dấu chính thức | **PASS** | 15 nhiệm vụ `HUE-04`..`HUE-08` có `reviewStatus: 'draft'` và `gradedOfficial: false`. |
| 8 | Phân hóa khối lớp (Lớp 6, 7, 8) & nhãn `"Khám phá mở rộng"` | **PASS** | Nhiệm vụ ngoài khối hiển thị `"Khám phá mở rộng"` và `countsTowardCoreScore: false`. |
| 9 | Robot AI DẤU trả lời đúng nguồn, không lộ đáp án khi đang làm bài, phản hồi chuẩn khi thiếu dữ liệu | **PASS** | Khớp nguồn GDĐP kèm số trang in & PDF; trả đúng chuỗi `"Thông tin này chưa có trong kho học liệu đã được kiểm chứng. Em có thể hỏi giáo viên để tìm hiểu thêm."` cho câu hỏi ngoài kho. |
| 10 | Teacher Content Review Center có RBAC & lưu SQLite thực tế | **PASS** | Học sinh bị chặn 403; Giáo viên duyệt/xuất bản/báo lỗi lưu thật vào `curriculum_knowledge_items`, `curriculum_review_actions`, `curriculum_issue_reports`. |
| 11 | Không nhúng file PDF gốc vào gói frontend (`dist/`) | **PASS** | Kiểm tra `dist/`: `0` file `.pdf`; `tsc --noEmit` và `vite build` đạt 0 lỗi. |

---

## 2. Đối chiếu chéo 6 lớp (Cross-Check Matrix)
`PDF gốc (231 trang)` ↔ `Knowledge Item (33 mục)` ↔ `Mission Payload (31 nhiệm vụ / 8 trạm)` ↔ `Question Bank & Answer Key (ẩn phía server)` ↔ `Robot AI DẤU (tìm kiếm toàn văn + trích dẫn)` ↔ `Teacher Content Review Center (SQLite + RBAC)` — **Tất cả 6 lớp đều đã đồng bộ và vượt qua kiểm thử tự động.**