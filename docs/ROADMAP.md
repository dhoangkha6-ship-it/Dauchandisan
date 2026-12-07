# OFFICIAL DEVELOPMENT ROADMAP — DẤU CHÂN DI SẢN

| Phase | Tên giai đoạn | Trạng thái | Ghi chú |
|---|---|---|---|
| **PHASE 01** | **System Foundation** | **ACCEPTED** | Kiến trúc 6 lớp, Design Tokens, 22 base components, 4 layouts, 32+ routes + placeholders, Zustand stores, 5K/Mission/DB contracts, docs & unit tests |
| **PHASE 02** | **Welcome Screen (2.5D Layered Refactor)** | **IMPLEMENTED (VISUAL APPROVAL PENDING)** | SC-01 tại `/` (`src/features/welcome/`): kiến trúc 14 lớp 2.5D độc lập (5 tài nguyên tách sạch nền + `BrandTitle` + `NavigationBar` + `WelcomeCTA` + parallax + chuyển động môi trường + Reduced Motion) |
| **PHASE 03.2** | **Simplified Authentication & Super Admin** | **IMPLEMENTED (SUPER ADMIN ACCOUNT PENDING)** | Hợp nhất `/auth` (hydrating `studentCharacter`), backend Express + SQLite thực tế (9 bảng), `/admin/login` (bootstrap chủ sở hữu 1 lần), Super Admin Portal (`/admin/dashboard`, `/users`, `/characters`, `/teachers`, `/activity`, `/security` + 6 module lộ trình), RBAC máy chủ & audit logs |
| **PHASE 04 / 04.1** | **Character Creation & Articulated Engine** | **IMPLEMENTED (VISUAL APPROVAL PENDING)** | SC-03, S01 (`/student/character`): hệ khung xương 2.5D khớp động 18 bộ phận (Nam/Nữ/Giáo viên), chớp mắt tự nhiên, 6 phụ kiện gắn xương (`head`/`chest`/`RIGHT_HAND`), `IDLE`/`WAVE`/`WALK`/`CELEBRATE`/`TALK`, lưu SQLite `characters` |
| **PHASE 05** | **FPT School Huế Scene** | **IMPLEMENTED (STYLIZED PREVIEW — VISUAL APPROVAL PENDING)** | SC-04, S02 (`/student/school`): sân trường 2.5D 10 lớp (chờ ảnh thật FPT School Huế), Point-and-Click + WASD + Touch, collision & Y-depth sorting, NPC Cô giáo hướng dẫn, 3 đoạn thoại, nhiệm vụ `INTRO-SCHOOL-001`, mở khóa Thư viện, lưu SQLite `school_progress` & phễu Admin |
| PHASE 06 | Library & Passport | AWAITING USER APPROVAL | SC-05, SC-06, S03 (khóa chờ phê duyệt thị giác PHASE 04.1 & PHASE 05) |
| PHASE 07 | Vietnam World Map | Pending | SC-07, S04 (bản đồ kiểm chứng có Hoàng Sa & Trường Sa) |
| PHASE 08 | Hue Heritage Map | Pending | SC-08, S05 (8 điểm đánh số, ẩn tên di sản đến khi chọn) |
| PHASE 09 | Heritage Module Engine | Pending | SC-09, S06 (engine dữ liệu 5K dùng chung) |
| PHASE 10 | Đại Nội Huế – 5K Learning Journey | Pending | Triển khai học liệu đã kiểm duyệt cho HUE-01 |
| PHASE 11 | Mission Engine | Pending | SC-10, S07, S08 (bộ máy 12 kiểu nhiệm vụ) |
| PHASE 12 | Inventory, Passport & Rewards | Pending | SC-11, SC-12, SC-13, SC-14, S09–S14 |
| PHASE 13 | Teacher Dashboard | Pending | SC-15, T01–T12 (LMS quản lý lớp, giao bài, chấm rubric, báo cáo) |
| PHASE 14 | Database Expansion & Cloud Sync | Pending | Mở rộng đầy đủ 17 bảng LMS/Game trên backend đã thiết lập từ PHASE 03.2 |
| PHASE 15 | AI Integration | Pending | Lớp AI qua server-side proxy, không gửi dữ liệu cá nhân học sinh |
| PHASE 16 | Additional Heritage Modules | Pending | Mở rộng HUE-02..HUE-08 & các địa phương khác |
| PHASE 17 | System Testing | Pending | Kiểm thử tích hợp, hiệu năng, bảo mật và truy cập |
| PHASE 18 | Educational Pilot & Evaluation | Pending | Triển khai thử nghiệm tại FPT School Huế & đánh giá sư phạm |
