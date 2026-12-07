# SITEMAP & ROUTING ARCHITECTURE (46 REGISTERED ROUTES)

## A. Public & Authentication Routes (`P00`–`P06`, `A00`)

| ID | Route | Chức năng | Scene | Trạng thái hiện tại |
|---|---|---|---|---|
| P00 | `/` | Trang mở đầu 2.5D phân lớp (`WelcomeScene`) | SC-01 | **ACTIVE (2.5D REFACTORED)** — 14 lớp độc lập, parallax, chuyển động môi trường, điều hướng sang `/auth` |
| P06 | `/auth` | Trang xác thực hợp nhất (`UnifiedAuthPage` — Học sinh & Giáo viên, Đăng nhập & Đăng ký trên 1 trang) | SC-02 | **ACTIVE (PHASE 03.2+)** — kết nối Express API + SQLite thực tế + nạp sẵn `studentCharacter` |
| P01 | `/welcome` | Chuyển hướng tương thích → `/auth` | SC-02 | **COMPATIBILITY REDIRECT** (`replace`, không vòng lặp) |
| P02 | `/login` | Chuyển hướng tương thích → `/auth` (giữ `?role=` & `?returnTo=`) | SC-02 | **COMPATIBILITY REDIRECT** (`replace`, không vòng lặp) |
| P03 | `/register` | Chuyển hướng tương thích → `/auth?mode=register` | SC-02 | **COMPATIBILITY REDIRECT** (`replace`, không vòng lặp) |
| A00 | `/admin/login` | Đăng nhập Quản trị hệ thống & Khởi tạo Super Admin một lần | SC-02 | **ACTIVE (PHASE 03.2)** — cổng tách biệt cho chủ sở hữu |
| P04 | `/about` | Giới thiệu | — | Placeholder (`NOT IMPLEMENTED`) |
| P05 | `/guide` | Hướng dẫn | — | Placeholder (`NOT IMPLEMENTED`) |

## B. Super Admin Portal Routes (`ProtectedRoute` + `AccountStatusGuard` + `RoleGuard[SUPER_ADMIN]` + `AdminLayout`)

| ID | Route | Chức năng | Trạng thái hiện tại |
|---|---|---|---|
| A01 | `/admin/dashboard` | Tổng quan hệ thống, KPI thực tế, phễu khởi tạo nhân vật, trường học, thư viện & Hộ chiếu Di sản | **ACTIVE (PHASE 06)** |
| A02 | `/admin/users` | Quản lý người dùng, lọc, chi tiết (kèm thẻ nhân vật, tiến độ trường học/thư viện & mã Hộ chiếu), khóa/mở khóa, thu hồi phiên | **ACTIVE (PHASE 06)** |
| A12 | `/admin/characters` | Quản lý nhân vật học sinh (danh sách, tìm kiếm/lọc giới tính, mini preview `CharacterRenderer`, thống kê tỷ lệ hoàn tất) | **ACTIVE (PHASE 04)** |
| A03 | `/admin/teachers` | Hàng đợi phê duyệt / từ chối tài khoản Giáo viên | **ACTIVE** |
| A04 | `/admin/activity` | Nhật ký đăng nhập, phiên đang hoạt động & heartbeat | **ACTIVE** |
| A05 | `/admin/security` | Bảo mật hệ thống, cài đặt chung & nhật ký kiểm toán quản trị | **ACTIVE** |
| A06 | `/admin/classes` | Quản lý lớp học | Developing Module (Phase 13) |
| A07 | `/admin/heritages` | Quản lý kho di sản | Developing Module (Phase 09–10) |
| A08 | `/admin/missions` | Quản lý ngân hàng nhiệm vụ | Developing Module (Phase 11) |
| A09 | `/admin/assets` | Quản lý tài nguyên đồ họa/âm thanh | Developing Module (Phase 05+) |
| A10 | `/admin/reports` | Báo cáo thống kê học tập | Developing Module (Phase 13) |
| A11 | `/admin/settings` | Cài đặt hệ thống mở rộng | Developing Module (Phase 14) |

## C. Student Routes (`ProtectedRoute` + `AccountStatusGuard` + `RoleGuard[STUDENT]`)

| ID | Route | Chức năng | Layout | Scene | Trạng thái |
|---|---|---|---|---|---|
| S01 | `/student/character` | Tạo nhân vật (`CharacterCreationPage`) | Full-viewport Studio | SC-03 | **ACTIVE (PHASE 04.1)** — khung xương 2.5D khớp động, chớp mắt, phụ kiện gắn xương, lưu SQLite |
| S02 | `/student/school` | FPT School Huế (`SchoolScene`) | Full-viewport 2.5D Scene | SC-04 | **ACTIVE (PHASE 05 — STYLIZED PREVIEW)** — di chuyển 2.5D, NPC Giáo viên, nhiệm vụ `INTRO-SCHOOL-001`, mở khóa Thư viện |
| S03 | `/student/library` | Thư viện & Nhận Hộ chiếu Di sản (`LibraryScene`) | Full-viewport 2.5D Scene | SC-05 / SC-06 | **ACTIVE (PHASE 06 — STYLIZED PREVIEW)** — di chuyển 2.5D, NPC Quản thủ, nhiệm vụ `INTRO-LIBRARY-001`, nghi thức cấp Hộ chiếu & mở khóa Bản đồ Việt Nam |
| S04 | `/student/world-map` | Bản đồ Việt Nam | `GameLayout` | SC-07 | Placeholder (`PHASE 07 — AWAITING USER APPROVAL`) |
| S05 | `/student/map/hue` | Bản đồ Huế | `GameLayout` | SC-08 | Placeholder (`PHASE 08`) |
| S06 | `/student/heritage/:id` | Không gian di sản | `GameLayout` | SC-09 | Placeholder (`PHASE 09`) |
| S07 | `/student/mission/:id` | Nhiệm vụ | `GameLayout` | SC-10 | Placeholder (`PHASE 11`) |
| S08 | `/student/result/:id` | Kết quả | `GameLayout` | SC-11 | Placeholder (`PHASE 12`) |
| S09 | `/student/inventory` | Túi đồ | `StudentLayout` | SC-12 | Placeholder (`PHASE 12`) |
| S10 | `/student/passport` | Sổ Hộ chiếu Di sản (`PassportPage` + `PassportViewer`) | `StudentLayout` | SC-13 | **ACTIVE (PHASE 06 — DESIGN PENDING APPROVAL)** — Bìa da xanh, Hồ sơ nhà khám phá, Hành trình, 8 ô con dấu Huế khóa/trống |
| S11 | `/student/journal` | Nhật ký | `StudentLayout` | SC-14 | Placeholder (`PHASE 12`) |
| S12 | `/student/assignments` | Hành trình được giao | `StudentLayout` | — | Placeholder (`PHASE 13`) |
| S13 | `/student/achievements` | Thành tích | `StudentLayout` | SC-13 | Placeholder (`PHASE 12`) |
| S14 | `/student/settings` | Cài đặt | `StudentLayout` | — | Placeholder (`PHASE 12`) |

## D. Teacher Routes (`ProtectedRoute` + `AccountStatusGuard` + `RoleGuard[TEACHER]` + `TeacherLayout`)

| ID | Route | Chức năng | Scene | Trạng thái |
|---|---|---|---|---|
| T01 | `/teacher/dashboard` | Tổng quan | SC-15 | Placeholder (`PHASE 13`) |
| T02 | `/teacher/classes` | Quản lý lớp | SC-15 | Placeholder (`PHASE 13`) |
| T03 | `/teacher/classes/:id` | Chi tiết lớp | SC-15 | Placeholder (`PHASE 13`) |
| T04 | `/teacher/heritages` | Kho di sản | SC-15 | Placeholder (`PHASE 13`) |
| T05 | `/teacher/heritages/edit/:id` | Biên tập di sản | SC-15 | Placeholder (`PHASE 13`) |
| T06 | `/teacher/missions` | Ngân hàng nhiệm vụ | SC-15 | Placeholder (`PHASE 13`) |
| T07 | `/teacher/missions/create` | Thiết kế nhiệm vụ | SC-15 | Placeholder (`PHASE 13`) |
| T08 | `/teacher/assignments` | Giao hành trình | SC-15 | Placeholder (`PHASE 13`) |
| T09 | `/teacher/assessment` | Đánh giá | SC-15 | Placeholder (`PHASE 13`) |
| T10 | `/teacher/reports` | Báo cáo | SC-15 | Placeholder (`PHASE 13`) |
| T11 | `/teacher/ai-assistant` | Trợ lý AI | SC-15 | Placeholder (`PHASE 15`) |
| T12 | `/teacher/settings` | Cài đặt | SC-15 | Placeholder (`PHASE 13`) |

## E. Technical Error Routes

- `/error/403` — Lỗi phân quyền truy cập (`ForbiddenPage`)
- `/error/data` — Lỗi tải dữ liệu (`DataErrorPage`)
- `/404` và wildcard `*` — Không tìm thấy trang (`NotFoundPage`)
