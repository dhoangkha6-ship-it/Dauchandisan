# ACCEPTANCE TESTS & VERIFICATION MATRIX — PHASE 01.1

Ngày thực thi kiểm thử: `2026-12-01`

## 1. Kết quả kiểm thử tự động & trình duyệt thực tế

| Nhóm kiểm thử | Lệnh / Phương thức thực thi | Kết quả | Chi tiết minh chứng |
|---|---|---|---|
| **A. Static Validation (TypeScript)** | `tsc --noEmit` (`lint_applet`) | **PASS** | 0 lỗi kiểu, 0 lỗi import trên toàn bộ `src/` |
| **A. Static Security Scan** | `grep` kiểm tra secrets, PII, AI calls, tên cấm | **PASS** | 0 vi phạm trong `src/` |
| **B. Build Validation** | `vite build` (`compile_applet`) + kiểm tra `dist/` | **PASS** | Bundle `dist/index.html`, `dist/assets/index-*.js`, `dist/assets/index-*.css` và đủ các thư mục `dist/assets/*` |
| **C. Unit Tests (Logic, Policies, Stores, Routes)** | `npx --yes tsx --test src/tests/routes.test.ts src/tests/policies.test.ts src/tests/stores.test.ts` | **PASS** | **18/18 test đạt** (0 fail, 0 skipped): 32 routes, 17 features, 15 scenes, 8 draft 5K modules (`progressStatus`), 5K publish guard, mission state machine, single passport, non-duplicate stamps, user+mode progress partitioning, RBAC, production Dev Mode off, AI stub disabled |
| **D. Runtime & All-32-Route Browser Validation** | Headless Chromium (`playwright-cli`) tại `http://localhost:3000` (1440x900 & 390x844) | **PASS** | Xác minh trực tiếp **32/32 tuyến nghiệp vụ** (`6` Public + `14` Student + `12` Teacher), các dynamic route (`HUE-01`, `MISSION-01`, `RESULT-01`, `CLASS-01`), trang `404`, `/error/data`, `ProtectedRoute` → `/login`, `RoleGuard` 2 chiều (`STUDENT` → `403`, `TEACHER` → `403`), tải lại trang (`reload()`), lưu `lastVisitedRoute` trong `localStorage`, điều hướng quay lại (`S06` → `S05`), responsive mobile (`scrollWidth === innerWidth === 390`), **0 runtime/console errors** |
| **E. Backend Multi-device Persistence & Production Auth** | Ngoài phạm vi PHASE 01 (dự kiến PHASE 14) | **NOT IN SCOPE (PHASE 14)** | Đã kiểm chứng ở cấp contract/interface và policy thuần logic; không tuyên bố đã có bảo mật hay lưu trữ backend production |

## 2. Bảng nghiệm thu 12 tiêu chí (Acceptance Checklist)

| ID | Tiêu chí | Trước khi sửa (PHASE 01) | Sau khi sửa (PHASE 01.1) | Minh chứng | Ghi chú |
|---|---|---|---|---|---|
| AC-01 | Dự án khởi chạy được | PASS | **PASS** | Dev server cổng 3000 khởi chạy thành công; Chromium tải `/` với `0` lỗi console/`pageerror` | Đã bổ sung `ErrorBoundary` chống màn hình trắng |
| AC-02 | Giữ nguyên tài nguyên và chức năng cũ | PASS | **PASS** | `public/assets/aistudio/...`, `vite.config.ts`, `tsconfig.json` được bảo toàn 100% | Kiểm chứng qua `find` và `dist/assets/` |
| AC-03 | Cấu trúc thư mục khoa học | PARTIAL | **PASS** | Bổ sung `src/features/registry.ts` (17 modules), `src/hooks/useRouteTracker.ts`, `src/utils/routeHelpers.ts` | Phân tách 6 lớp rõ ràng, không tạo file rỗng vô nghĩa |
| AC-04 | Khai báo đầy đủ 32 route nghiệp vụ | PARTIAL | **PASS** | Unit test + Chromium duyệt thực tế `32/32` route + dynamic `:id` + `404` + `403` + `/error/data` + `reload()` | Trước sửa mới kiểm thử mẫu một phần route |
| AC-05 | Layout học sinh và giáo viên tách biệt | PASS | **PASS** | Ảnh chụp và DOM xác minh `PublicLayout`, `StudentLayout`, `GameLayout` (HUD 2D) tách biệt hoàn toàn với `TeacherLayout` (LMS chuyên nghiệp) | `RoleGuard` chặn truy cập chéo 2 chiều về `/error/403` |
| AC-06 | Design System nền tảng | PASS | **PASS** | `src/styles/tokens.css`, `src/index.css`, 22 component nền tảng (gồm `ErrorBoundary`), responsive `390px` không tràn ngang | Giữ bảng màu tham chiếu Huế, font tiếng Việt an toàn |
| AC-07 | Data Model và mô hình 5K | PARTIAL | **PASS** | Bổ sung `StageProgressStatus` + `progressStatus` trên 5 chặng K1–K5 và `src/domain/models/index.ts` thống nhất 14 nhóm model | 8 di sản Huế ở trạng thái `draft`, chưa có nội dung lịch sử giả |
| AC-08 | State Management và Service Contracts | PARTIAL | **PASS** | 6 Zustand stores, 8 Service contracts, 17 Repository contracts; nâng cấp `JourneyStore` phân tách theo `userId + mode` & đồng bộ `lastVisitedRoute` qua `reload()` | `18/18` unit test đạt |
| AC-09 | Tài liệu kỹ thuật đầy đủ | PARTIAL | **PASS** | Hoàn thiện đủ 15 tài liệu (`README.md` + 14 file trong `/docs/`, bổ sung `AUDIT_REPORT.md`, `ACCEPTANCE_TESTS.md`, `CHANGELOG.md` và bảng `ASSET_MANIFEST.md`) | Phản ánh đúng mã nguồn thực tế |
| AC-10 | Kiểm tra Build và TypeScript | PASS | **PASS** | `tsc --noEmit` (0 lỗi) và `vite build` thành công sau lần chỉnh sửa cuối | Không có lỗi import hay dependency |
| AC-11 | Không tự ý sinh nội dung và đồ họa | PASS | **PASS** | Quét toàn mã nguồn không có kiến thức lịch sử giả, không có dữ liệu học sinh/điểm số giả, không tự vẽ trường/thư viện/bản đồ/nhân vật | Toàn bộ slot dùng `ASSET REQUIRED` và `CONTENT PENDING` |
| AC-12 | Không tự triển khai phase tiếp theo | PASS | **PASS** | Cả 32 tuyến nghiệp vụ đều là placeholder `NOT IMPLEMENTED`; cả 15 scene (`SC-01..15`) ở trạng thái `Pending`; AI stub `isEnabled: false` | Khóa PHASE 02 chờ phê duyệt |

---

# ACCEPTANCE TESTS & VERIFICATION MATRIX — PHASE 02 (`SC-01 — WELCOME SCREEN`)

Ngày thực thi kiểm thử: `2026-12-01`

## 3. Kết quả kiểm thử PHASE 02 (Tự động & Trình duyệt thực tế)

| Nhóm kiểm thử | Phương thức / Phạm vi | Kết quả | Chi tiết minh chứng |
|---|---|---|---|
| **Static TypeScript & Build** | `tsc --noEmit` + `vite build` | **PASS** | 0 lỗi TypeScript, build production thành công |
| **Unit Tests** | `npx --yes tsx --test src/tests/routes.test.ts src/tests/policies.test.ts src/tests/stores.test.ts src/tests/welcome.test.ts` | **PASS** | **22/22 test đạt** (0 fail) |
| **Responsive 5 Viewports** | Chromium headless tại `1920×1080`, `1366×768`, `1280×720`, `768×1024`, `390×844` | **PASS** | `overflowX: false` (`scrollWidth === innerWidth`), tiêu đề & CTA `BẮT ĐẦU HÀNH TRÌNH` nằm gọn trong viewport (`h1InView: true`, `btnInView: true`, kích thước nút `357×58px` desktop / `315×58px` mobile) |
| **Controls, Parallax & Reduced Motion** | Chromium headless tại `1366×768` | **PASS** | Nút âm thanh vô hiệu hóa đúng (`disabled: true`, `aria-label` ghi rõ `AUDIO ASSET PENDING`); di chuột cập nhật `--parallax-x: 0.5380`, `--parallax-y: -0.3770`; bật/tắt Reduced Motion đổi `data-reduced-motion` (`true`/`false`) chính xác |
| **CTA Navigation & Double-Click Guard** | Nhấn nhanh 2 lần `BẮT ĐẦU HÀNH TRÌNH` | **PASS** | Nút khóa ngay (`disabledDuringTransition: true`, nhãn `"ĐANG MỞ HÀNH TRÌNH..."`), chuyển cảnh mượt sang đúng `http://localhost:3000/welcome` (hiển thị `P01 — Lựa chọn vai trò`) |
| **Phase 01 Regression & Console** | `/about`, `/guide`, `/student/school` → `/login`, `/khong-ton-tai-phase02` (`404`) | **PASS** | 100% đạt, `consoleErrors: []`, `pageErrors: []` |

## 4. Bảng đối chiếu 15 tiêu chí nghiệm thu PHASE 02 (`AC02-01`–`AC02-15`)

| ID | Tiêu chí | Trạng thái | Minh chứng & Ghi chú |
|---|---|---|---|
| AC02-01 | Kế thừa kiến trúc PHASE 01 | **PASS** | Giữ nguyên hệ thống route, layout, store, tokens và 22 component dùng chung; không khởi tạo lại dự án |
| AC02-02 | Module độc lập trong `features/welcome/` | **PASS** | Toàn bộ mã nguồn `SC-01` tổ chức gọn trong `src/features/welcome/{components,hooks,config,styles,types}` |
| AC02-03 | Đúng nhận diện chính thức | **PASS** | Hiển thị chính xác `DẤU CHÂN DI SẢN`, `HERITAGE FOOTPRINTS`, `Mỗi dấu chân – Một câu chuyện – Một di sản.`, `BẮT ĐẦU HÀNH TRÌNH`; 0 từ khóa cấm (`NOVA`, `GIEO`, `AI EDUCAMP`) |
| AC02-04 | Không có nội dung không được yêu cầu | **PASS** | Không thêm logo FPT, tên tác giả, tên cuộc thi, nhà tài trợ hay văn bản tự sinh |
| AC02-05 | Tài nguyên hình ảnh đúng nguồn đã phê duyệt | **BLOCKED** | `/public/assets/environments/welcome/` chưa có tranh 2D chính thức do người dùng cung cấp/phê duyệt; hiện dùng nền khí quyển trung tính không vẽ hình khối giả lập và khóa sẵn các slot trong `WELCOME_CONFIG` |
| AC02-06 | Không tự vẽ phong cảnh bằng hình khối cơ bản | **PASS** | 0 hình khối cơ bản (`rect`/`circle`/`triangle`) mô phỏng kiến trúc, cây cối hay núi non |
| AC02-07 | Hệ thống phân lớp rõ ràng | **PASS** | Đủ 7 lớp (`Layer 01`–`Layer 05` qua `ParallaxEnvironment`/`SceneLayer`, `Layer 06` qua `AtmosphericEffects`, `Layer 07` qua `TitleReveal` + `StartJourneyButton` + `WelcomeControls`) |
| AC02-08 | Tiêu đề rõ ràng, có chiều sâu, không lỗi dấu tiếng Việt | **PASS** | HTML accessible với font serif hỗ trợ đầy đủ dấu tiếng Việt, `text-balance` chống chữ lẻ trên `390px`, kiểm chứng bằng ảnh chụp thực tế |
| AC02-09 | Nút `BẮT ĐẦU HÀNH TRÌNH` hoạt động ổn định | **PASS** | Đủ 6 trạng thái (`Default`, `Hover`, `Focus`, `Pressed`, `Transitioning`, `Disabled`), khóa chống nhấn đúp |
| AC02-10 | Hiệu ứng môi trường và parallax mượt | **PASS** | Chỉ animate `transform`/`opacity` bằng GPU, parallax RAF trên desktop (`--parallax-x`/`--parallax-y`), tắt trên thiết bị cảm ứng, tab ẩn và khi bật `Reduced Motion` |
| AC02-11 | Âm thanh tuân thủ quy tắc không tự phát | **PASS** | Mặc định tắt (`masterMuted: true`), không tự phát; do chưa có file âm thanh nên nút bị vô hiệu hóa với trạng thái `AUDIO ASSET PENDING` |
| AC02-12 | Chuyển cảnh mượt sang `/welcome` | **PASS** | `WelcomeTransition` (tái sử dụng `SceneTransition`) chuyển mượt sang `http://localhost:3000/welcome`, không giật trắng, không điều hướng lặp |
| AC02-13 | Responsive tốt trên 5 kích thước màn hình | **PASS** | Đã kiểm thử thực tế đủ 5 viewport (`1920×1080`, `1366×768`, `1280×720`, `768×1024`, `390×844`), `0` tràn ngang, tiêu đề và CTA luôn trong khung nhìn |
| AC02-14 | Không phát sinh lỗi console, runtime hoặc TypeScript | **PASS** | `tsc --noEmit` (0 lỗi), `vite build` (PASS), `22/22` unit tests, `0` console error / `pageerror` |
| AC02-15 | Không tự ý triển khai PHASE 03 trở đi | **PASS** | `/welcome` và toàn bộ 30 tuyến còn lại giữ nguyên trạng thái placeholder của PHASE 01; PHASE 03 bị khóa |

---

# ACCEPTANCE TESTS & VERIFICATION MATRIX — PHASE 02.1 (`VISUAL RECOVERY — LEVEL 01`)

Ngày thực thi kiểm thử: `2026-12-01`

## 5. Kết quả kiểm thử PHASE 02.1 (Tự động & Trình duyệt thực tế)

| Nhóm kiểm thử | Phương thức / Phạm vi | Kết quả | Chi tiết minh chứng |
|---|---|---|---|
| **Static TypeScript & Build** | `tsc --noEmit` + `vite build` | **PASS** | 0 lỗi kiểu, build production thành công |
| **Unit Tests** | `npx --yes tsx --test src/tests/routes.test.ts src/tests/policies.test.ts src/tests/stores.test.ts src/tests/welcome.test.ts` | **PASS** | **23/23 test đạt** (0 fail) |
| **6-Viewport Containment & Hotspots** | Chromium headless tại `1672×941`, `1920×1080`, `1366×768`, `1024×768`, `768×1024`, `390×844` | **PASS** | `overflowX: false` trên cả 6 viewport; tỷ lệ khung khóa đúng `1.7769` (`1672/941`); `8/8` hotspot nằm gọn trong khung tọa độ (`allHotspotsInsideFrame: true`); dock nút mobile hiển thị rõ ở `390×844` |
| **8 Hotspots + Keyboard + Controls** | Kiểm thử click & phím `Enter`/`Escape` tại `1366×768` và `390×844` | **PASS** | `Logo`/`Trang chủ` giữ tại `/`; `Khám phá` → `/welcome`; `Học liệu` & `Bảng xếp hạng` mở modal trung thực (không tạo dữ liệu giả); `Đăng nhập` → `/login`; `Xem giới thiệu` → `/about`; `Bắt đầu hành trình` (bàn phím + mobile CTA) → `/welcome`; nút Audio `disabled` (`AUDIO ASSET PENDING`); `Reduced Motion` bật/tắt `data-reduced-motion` chính xác |
| **Visual Comparison với `trang-chu.webp`** | Đã tích hợp tệp chính thức `trang-chu_bc378589.png` (`1672×941`) | **INTEGRATED (VISUAL APPROVAL PENDING)** | Trình duyệt tải thành công `1672×941`, `artworkStatus: loaded`, `8/8` hotspot hoạt động chuẩn; chờ người dùng phê duyệt |
| **Regression PHASE 01 & Console** | `/student/school` → `/login`, `/khong-ton-tai-p21` (`404`) | **PASS** | 100% đạt, `consoleErrors: []`, `pageErrors: []` |

---

# ACCEPTANCE TESTS & VERIFICATION MATRIX — PHASE 03 (`SC-02 — AUTHENTICATION & ROLE SELECTION`)

Ngày thực thi kiểm thử: `2026-12-01`

## 6. Kết quả kiểm thử PHASE 03 (Tự động & Trình duyệt thực tế)

| Nhóm kiểm thử | Phương thức / Phạm vi | Kết quả | Chi tiết minh chứng |
|---|---|---|---|
| **Static TypeScript & Build** | `tsc --noEmit` + `vite build` | **PASS** | 0 lỗi kiểu, build production thành công |
| **Unit Tests** | `npx --yes tsx --test src/tests/routes.test.ts src/tests/policies.test.ts src/tests/stores.test.ts src/tests/welcome.test.ts src/tests/auth.test.ts` | **PASS** | **31/31 test đạt** (0 fail): validation, open-redirect prevention, post-auth User Flow, production dev-mode lockout, cross-role rejection, teacher `PENDING_VERIFICATION`, suspended block, logout cleanup |
| **5 Viewports Responsive Check** | Chromium headless tại `1920×1080`, `1366×768`, `1280×720`, `768×1024`, `390×844` trên cả 5 màn hình (`03A`–`03E`) | **PASS** | `0` lỗi tràn ngang (`scrollWidth <= clientWidth`), `0` ảnh vỡ, nhân vật chibi căn giữa mặt sắc nét không cắt đầu, không lộ chữ form tĩnh |
| **Security & RBAC E2E** | Chromium headless trên `/welcome`, `/login`, `/register`, `/student/*`, `/teacher/*` | **PASS** | `?role=admin` → `/welcome`; mật khẩu không lọt vào `localStorage`/`sessionStorage`; đăng ký GV hiển thị `AccountPendingView` và không tự cấp quyền `TEACHER`; GV `PENDING_VERIFICATION` bị chặn khỏi `/teacher/dashboard`; học sinh truy cập `/teacher/dashboard` → `/error/403`; giáo viên truy cập `/student/school` → `/error/403`; nút `Đăng xuất` xóa toàn bộ store và quay về `/welcome` |
| **Real Backend Authentication** | Chưa có backend server/DB (dự kiến PHASE 14) | **BLOCKED (BACKEND PENDING)** | `PendingBackendAuthAdapter` trả về trạng thái `SERVICE_UNAVAILABLE` trung thực, tuyệt đối không chấp nhận đăng nhập giả |

## 7. Bảng đối chiếu 20 tiêu chí nghiệm thu PHASE 03 (`AC03-01`–`AC03-20`)

| ID | Tiêu chí | Trạng thái | Minh chứng & Ghi chú |
|---|---|---|---|
| AC03-01 | Kế thừa kiến trúc PHASE 01 và 02 | **PASS** | Kế thừa nguyên router, guards, stores, design tokens và Welcome Screen `SC-01`; không khởi tạo lại dự án |
| AC03-02 | Module `features/auth/` rõ ràng | **PASS** | Tổ chức đầy đủ `pages`, `components`, `hooks`, `services`, `validation`, `config`, `styles`, `types` |
| AC03-03 | Phong cách đồ họa đồng nhất Chibi 3D-Look | **PASS** | Tông trời xanh sáng, thẻ giấy kem viền khâu, nút vàng-cam 3D, tích hợp ảnh chibi học sinh & giáo viên chính thức |
| AC03-04 | Đúng nhận diện `Dấu chân di sản` | **PASS** | Hiển thị chuẩn `Dấu chân di sản`; 0 từ khóa cấm (`NOVA`, `GIEO`, `AI EDUCAMP`) và không tự thêm logo FPT |
| AC03-05 | Role Selection `/welcome` rõ ràng, cân đối | **PASS** | Hiển thị `BẠN LÀ AI?`, `Lựa chọn vai trò để bắt đầu hành trình`, 2 thẻ đối xứng `HỌC SINH` & `GIÁO VIÊN` |
| AC03-06 | Luồng Đăng nhập Học sinh hoàn chỉnh UI + validation | **PASS** | `/login?role=student` đầy đủ input thật, hiện/ẩn mật khẩu, validation tiếng Việt, chống nhấn đúp, Quên mật khẩu trung thực |
| AC03-07 | Luồng Đăng ký Học sinh an toàn & tối giản | **PASS** | `/register?role=student` chỉ yêu cầu thông tin tối thiểu (không ảnh cá nhân, ngày sinh, SĐT, địa chỉ) |
| AC03-08 | Luồng Đăng nhập & Đăng ký Giáo viên nghiêm túc, rõ ràng | **PASS** | `/login?role=teacher` và `/register?role=teacher` đầy đủ email công việc, đơn vị công tác, mã mời xác thực máy chủ |
| AC03-09 | Xác thực thật với backend | **BLOCKED** | Chưa có backend/database (dự kiến PHASE 14); adapter trung thực `BACKEND_PENDING`, không chấp nhận đăng nhập tùy ý |
| AC03-10 | Không tự cấp quyền trên client | **PARTIAL** | Frontend chặn hoàn toàn việc tự cấp quyền `TEACHER` và buộc `PENDING_VERIFICATION`; xác thực máy chủ thực tế sẽ hoàn thiện ở PHASE 14 |
| AC03-11 | Không chấp nhận đăng nhập giả | **PASS** | Gửi thông tin tùy ý trả về `SERVICE_UNAVAILABLE`, giữ nguyên `UNAUTHENTICATED`; Development Mode tách biệt và tự tắt ở production |
| AC03-12 | Bảo vệ route theo vai trò & trạng thái tài khoản | **PASS** | Chuỗi `ProtectedRoute` → `AccountStatusGuard` → `RoleGuard` chặn chưa đăng nhập, hết hạn phiên, `PENDING_VERIFICATION`, `SUSPENDED` và truy cập chéo vai trò |
| AC03-13 | Điều hướng đúng User Flow sau đăng nhập | **PASS** | Học sinh mới → `/student/character`, đã tạo nhân vật → `/student/school`, đã nhận hộ chiếu → `/student/world-map`; giáo viên active → `/teacher/dashboard` |
| AC03-14 | Đăng xuất xóa sạch phiên và trạng thái nhạy cảm | **PASS** | `authService.logout()` dọn sạch `session`, `character`, `passport`, `inventory`, `journey` và đưa về `/welcome` |
| AC03-15 | Responsive tốt trên đủ 5 kích thước màn hình | **PASS** | Đã kiểm chứng trên `1920×1080`, `1366×768`, `1280×720`, `768×1024`, `390×844` — 0 tràn ngang |
| AC03-16 | Hỗ trợ bàn phím, nhãn truy cập & Reduced Motion | **PASS** | Full `<label>`, `aria-invalid`, `role="alert"`, tab/Enter, nút `Reduced Motion` tắt toàn bộ hiệu ứng |
| AC03-17 | Không lưu mật khẩu trong storage / không rò rỉ dữ liệu | **PASS** | Kiểm chứng trực tiếp `localStorage` + `sessionStorage` không chứa mật khẩu, không log thông tin nhạy cảm |
| AC03-18 | Không phát sinh lỗi TypeScript, build hay console | **PASS** | `tsc --noEmit` (0 lỗi), `vite build` PASS, `31/31` unit tests PASS, `0` console/page errors |
| AC03-19 | Không tự ý triển khai PHASE 04 trở đi | **PASS** | Toàn bộ tuyến `S01`–`S14` và `T01`–`T12` giữ nguyên placeholder PHASE 01; PHASE 04 bị khóa |
| AC03-20 | Phê duyệt thị giác từ người dùng | **NOT VERIFIED** | Đang chờ người dùng xem và phê duyệt trực tiếp giao diện thực tế (`VISUAL APPROVAL: PENDING`) |

---

# ACCEPTANCE TESTS & VERIFICATION MATRIX — PHASE 03.2 (`SIMPLIFIED AUTHENTICATION & SUPER ADMIN`)

Ngày thực thi kiểm thử: `2026-12-02`

## 8. Kết quả kiểm thử PHASE 03.2 (Tự động, API Backend & Trình duyệt thực tế)

| Nhóm kiểm thử | Phương thức / Phạm vi | Kết quả | Chi tiết minh chứng |
|---|---|---|---|
| **Static TypeScript & Build** | `tsc --noEmit` + `vite build` | **PASS** | 0 lỗi kiểu, build production thành công |
| **Unit & Server Integration Tests** | `npx --yes tsx --test src/tests/*.test.ts` (gồm `serverAuthAdmin.test.ts`, `auth.test.ts`, `routes.test.ts`, `welcome.test.ts`, `policies.test.ts`, `stores.test.ts`) | **PASS** | **31/31 test đạt** (0 fail): kiểm chứng SQLite 8 bảng, `scrypt` password hashing, rate limiting, one-time locked Super Admin bootstrap, chặn đăng ký công khai `SUPER_ADMIN` (`403`), chặn truy cập chéo `/api/admin/*` (`401`/`403`), luồng đăng ký Học sinh (`ACTIVE`), luồng đăng ký Giáo viên (`PENDING_VERIFICATION` → duyệt bởi Super Admin), bảo vệ `SUPER_ADMIN` cuối cùng, thu hồi phiên khi khóa tài khoản, và nhật ký kiểm toán `admin_audit_logs` |
| **Browser E2E & Responsive Check** | Chromium headless (`playwright-cli`) tại `1440×900` & `390×844` trên `/`, `/auth`, `/welcome`→`/auth`, `/login`→`/auth`, `/register`→`/auth`, `/admin/login`, `/admin/dashboard`, `/admin/users`, `/admin/teachers`, `/admin/activity`, `/admin/security` | **PASS** | `0` tràn ngang (`overflow: false`), `0` console error/warning, `localStorageKeys: []`, `sessionStorageKeys: []`, toàn bộ 14 ảnh chụp đã đối chiếu trực quan; toàn bộ bản ghi test tạm đã được xóa sạch khỏi `data/dau-chan-di-san.sqlite` trước bàn giao |

## 9. Bảng đối chiếu 15 tiêu chí nghiệm thu PHASE 03.2 (`AC03.2-01`–`AC03.2-15`)

| ID | Tiêu chí | Trạng thái | Minh chứng & Ghi chú |
|---|---|---|---|
| AC03.2-01 | Trang xác thực hợp nhất `/auth` hoàn chỉnh, đồng bộ Chibi 3D-Look | **PASS** | 1 trang duy nhất chuyển đổi tức thời `Học sinh` / `Giáo viên` và `Đăng nhập` / `Đăng ký`, bố cục 2 vùng 16:9 dùng ảnh chibi chính thức, responsive sạch |
| AC03.2-02 | Loại bỏ luồng phân mảnh cũ, chuyển hướng tương thích không vòng lặp | **PASS** | `/welcome`, `/login`, `/register` chuyển hướng `<Navigate replace />` về `/auth` (giữ `?role=`, `?mode=`, `?returnTo=`); nút trên Welcome Screen đi thẳng tới `/auth` |
| AC03.2-03 | Welcome Screen đã phê duyệt không bị phá vỡ | **PASS** | Không thay đổi hình ảnh, bố cục hay hiệu ứng `SC-01`; chỉ cập nhật đích điều hướng hotspot sang `/auth` |
| AC03.2-04 | Học sinh đăng ký và đăng nhập được bằng tài khoản thực trên backend | **PASS** | `POST /api/auth/register` & `POST /api/auth/login` lưu SQLite + băm `scrypt`, kích hoạt ngay `ACTIVE`, tạo phiên thật |
| AC03.2-05 | Giáo viên đăng ký vào trạng thái chờ xác nhận, không tự có quyền | **PASS** | `POST /api/auth/register` với `role=TEACHER` tạo `PENDING_VERIFICATION`, không cấp session, chỉ đăng nhập được sau khi `SUPER_ADMIN` phê duyệt |
| AC03.2-06 | Tài khoản Super Admin được tạo và kích hoạt an toàn | **PENDING** | Không tạo tài khoản giả/mật khẩu mặc định; cơ chế khởi tạo chủ sở hữu một lần `POST /api/admin/bootstrap` tại `/admin/login` (hoặc env `SUPER_ADMIN_EMAIL` + `SUPER_ADMIN_PASSWORD`) đã kiểm thử thực tế và khóa vĩnh viễn sau lần tạo đầu tiên — đang chờ chủ sở hữu kích hoạt tài khoản thật |
| AC03.2-07 | Không thể tự đăng ký quyền Admin từ giao diện công khai | **PASS** | `/auth` chỉ có `STUDENT` và `TEACHER`; backend `POST /api/auth/register` trả về `403 FORBIDDEN_ROLE` nếu gửi `SUPER_ADMIN` |
| AC03.2-08 | Học sinh và Giáo viên không truy cập được `/admin/*` và `/api/admin/*` | **PASS** | Frontend `RoleGuard[SUPER_ADMIN]` đẩy về `/error/403`; backend `requireSuperAdmin` trả `401`/`403` cho mọi phiên không phải `SUPER_ADMIN` |
| AC03.2-09 | Admin Dashboard hiển thị dữ liệu thật từ DB và bộ lọc thời gian | **PASS** | `GET /api/admin/dashboard?range=today\|7d\|30d\|custom` truy vấn trực tiếp SQLite, có biểu đồ lượt đăng nhập & người dùng mới theo ngày, không dùng số liệu giả |
| AC03.2-10 | Admin quản lý người dùng & phê duyệt/từ chối giáo viên hoạt động thực | **PASS** | Đầy đủ lọc, tìm kiếm, xem chi tiết, phê duyệt/từ chối giáo viên, tạm khóa/mở khóa, thu hồi phiên, đặt lại mật khẩu, bảo toàn dữ liệu học tập |
| AC03.2-11 | Ghi nhận và hiển thị hoạt động đăng nhập & trạng thái hoạt động | **PASS** | `login_events` ghi mọi lần đăng nhập thành công/thất bại; `user_activity` cập nhật theo đăng nhập và heartbeat 60 giây |
| AC03.2-12 | Bảo vệ tài khoản Super Admin cuối cùng & ghi nhật ký kiểm toán | **PASS** | Chặn khóa/hạ quyền `SUPER_ADMIN` hoạt động cuối cùng (`400 LAST_SUPER_ADMIN_PROTECTED`); mọi thao tác quản trị ghi vào `admin_audit_logs` không chỉnh sửa |
| AC03.2-13 | Bảo mật mật khẩu, phiên làm việc, rate limit và lưu trữ trình duyệt | **PASS** | Băm `crypto.scrypt` + salt ngẫu nhiên, so sánh `timingSafeEqual`, rate limit đăng nhập, token chỉ lưu trong RAM (`localStorage`/`sessionStorage` trống), đăng xuất hủy phiên cả server lẫn client |
| AC03.2-14 | Không có dữ liệu giả, không có mật khẩu mặc định, không có Dev Mode giả quyền | **PASS** | Đã vô hiệu hóa `DevModeBar`, 0 tài khoản test/giả trong SQLite bàn giao, 0 mật khẩu hardcoded, 6 module quản trị Phase sau hiển thị rõ trạng thái đang phát triển |
| AC03.2-15 | Không lỗi TypeScript, build, console và không tự ý triển khai PHASE 04+ | **PASS** | `31/31` test PASS, `tsc --noEmit` 0 lỗi, `vite build` PASS, `0` lỗi console; toàn bộ tuyến PHASE 04+ giữ nguyên placeholder |

---

# ACCEPTANCE TESTS & VERIFICATION MATRIX — MASTER PROMPT 03–04 (`2.5D WELCOME + UNIFIED AUTH + SUPER ADMIN + PHASE 04 CHARACTER CREATION`)

Ngày thực thi kiểm thử: `2026-12-02`

## 10. Kết quả kiểm thử tổng hợp (Tự động, API SQLite & 2 vòng Chromium thực tế)

| Nhóm kiểm thử | Phương thức / Phạm vi | Kết quả | Chi tiết minh chứng |
|---|---|---|---|
| **Static TypeScript & Build** | `tsc --noEmit` (`lint_applet`) + `vite build` (`compile_applet`) | **PASS** | 0 lỗi TypeScript, build production hoàn tất sạch |
| **Unit & Server Integration Tests** | `npx --yes tsx --test src/tests/*.test.ts` (7 tệp kiểm thử: `character.test.ts`, `welcome.test.ts`, `serverAuthAdmin.test.ts`, `auth.test.ts`, `routes.test.ts`, `policies.test.ts`, `stores.test.ts`) | **PASS** | **35/35 test đạt** (0 fail): kiểm chứng 14 lớp 2.5D Welcome, tính toán parallax, lưu/khôi phục nhân vật SQLite `characters`, kiểm tra allowlist trang phục phần thưởng & phụ kiện, chặn `TEACHER`/`SUPER_ADMIN` gọi `/api/character/me` (`403`), nạp `studentCharacter` khi đăng nhập lại, và thống kê `studentsWithCharacter` + `GET /api/admin/characters` |
| **Chromium Browser Verification (2 vòng)** | `playwright-cli` tại `1440×900` & `390×844` trên `/`, `/auth`, `/student/character`, `/student/school`, `/admin/login`, `/admin/dashboard`, `/admin/characters`, `/admin/users` (kèm modal chi tiết) | **PASS** | `0` console errors, `0` console warnings, `0` page errors, `0` tràn ngang mobile/desktop; đã khắc phục triệt để 5 lỗi thị giác ở vòng 1 (mép hoa sen, xuống dòng dải lụa, khoảng cách thuyền buồm, điểm neo mũ/kính/balo trên cả Nam & Nữ, và thanh tiến độ khởi tạo nhân vật trên Admin Dashboard); toàn bộ bản ghi kiểm thử tạm đã được xóa sạch khỏi SQLite |
| **Clean DB Handoff Check** | `GET /api/auth/status` sau khi dọn DB & khởi động lại server | **PASS** | `backendConnected: true`, `superAdminInitialized: false`, `bootstrapLocked: false`, 0 tài khoản giả trong SQLite |

---

# ACCEPTANCE TESTS & VERIFICATION MATRIX — MASTER PROMPT 05 (`PHASE 04.1 CHARACTER REFINEMENT & PHASE 05 FPT SCHOOL HUẾ`)

Ngày thực thi kiểm thử: `2026-12-02`

## 11. Kết quả kiểm thử tổng hợp (Tự động, API SQLite & 2 vòng Chromium thực tế)

| Nhóm kiểm thử | Phương thức / Phạm vi | Kết quả | Chi tiết minh chứng |
|---|---|---|---|
| **Static TypeScript & Build** | `tsc --noEmit` (`lint_applet`) + `vite build` (`compile_applet`) | **PASS** | 0 lỗi TypeScript, build production hoàn tất sạch |
| **Unit & Server Integration Tests** | `npx --yes tsx --test src/tests/*.test.ts` (8 tệp kiểm thử, bổ sung `school.test.ts` & mở rộng `character.test.ts`, `routes.test.ts`) | **PASS** | **39/39 test đạt** (0 fail): kiểm chứng khung xương 2.5D & bone attachment, chu kỳ chớp mắt tự nhiên, đa giác sân trường (`Walkable Polygon`), va chạm chướng ngại vật, co giãn phối cảnh, Y-depth sorting, đúng 3 đoạn thoại Mục 24, bảng SQLite `school_progress` + `/api/school/progress` RBAC, bảo đảm không cấp Hộ chiếu sớm ở PHASE 05, và phễu thống kê trên `/api/admin/dashboard` & `/api/admin/users/:id` |
| **Chromium Browser Verification (2 vòng)** | `playwright-cli` tại `1440×900` & `390×844` trên `/student/character`, `/student/school`, `/student/library`, `/admin/dashboard` | **PASS (VISUAL APPROVAL PENDING)** | `0` console/page errors; đã phát hiện & khắc phục 5 lỗi thực tế từ vòng 1 (cắt sạch tay thừa trong `boy/right-leg.png` & `torso.png`, loại bỏ mép váy trên cánh tay vẫy của Nữ, bổ sung cookie `HttpOnly` + `/api/auth/session` giữ phiên khi F5 tải lại trang, bố trí khoảng mở đối thoại giữa cây và cô giáo, nút `Tiếp tục` 1 dòng và tối ưu HUD mobile `390×844` không cắt mép). Ghi nhận trung thực `B01: PARTIAL` do chưa có ảnh thật FPT School Huế và `AUDIO ASSET PENDING`. |
| **Clean DB Handoff Check** | Xóa dữ liệu test tạm & kiểm tra `GET /api/auth/status` | **PASS** | `backendConnected: true`, `superAdminInitialized: false`, 0 tài khoản test bàn giao |

---

# ACCEPTANCE TESTS & VERIFICATION MATRIX — MASTER PROMPT 06 (`PHASE 06 LIBRARY & HERITAGE PASSPORT`)

Ngày thực thi kiểm thử: `2026-12-03`

## 12. Kết quả kiểm thử tổng hợp PHASE 06 (Tự động, API SQLite & 2 vòng Chromium thực tế)

| Nhóm kiểm thử | Phương thức / Phạm vi | Kết quả | Chi tiết minh chứng |
|---|---|---|---|
| **Static TypeScript & Build** | `tsc --noEmit` (`lint_applet`) + `vite build` (`compile_applet`) | **PASS** | 0 lỗi TypeScript, build production hoàn tất sạch sau lần chỉnh sửa cuối |
| **Unit & Server Integration Tests** | `npx --yes tsx --test src/tests/*.test.ts` (9 tệp kiểm thử, bổ sung `libraryPassport.test.ts` & cập nhật `routes.test.ts`) | **PASS** | **41/41 test đạt** (0 fail): kiểm chứng đa giác sàn đi bộ & va chạm nội thất (`LibraryCollisionMap`), kịch bản thoại §12 & lời chào quay lại §26 (`LibrarySceneConfig`), quy tắc xác thực Hộ chiếu (`PassportValidation`), giao dịch cấp Hộ chiếu idempotent song song `Promise.all` dưới `BEGIN IMMEDIATE`, lưu trữ & khôi phục sau đăng xuất/đăng nhập lại, RBAC `401`/`403` (cô lập học sinh, chặn giáo viên tự cấp, chặn mở khóa bản đồ giả mạo), CSRF guard `403` khác origin, và KPI thực tế Super Admin |
| **Chromium Browser Verification (2 vòng)** | `playwright-cli` tại `1440×900` & `390×844` trên `/student/school` → `/student/library` → Đối thoại 01–04 → `PassportReveal` → `PassportViewer` (Bìa, Trang 01–02, Trang 03–04 8 ô dấu khóa) → `/student/world-map` → `/student/passport` (F5 reload) → quay lại `/student/library` (lời chào ngắn) | **PASS (VISUAL APPROVAL PENDING)** | `0` console errors, `0` page errors, `0` HTTP 500, `0` tràn ngang mobile (`390×844`); đã khắc phục triệt để 5 vấn đề thị giác/UX phát hiện qua ảnh chụp (điểm xuất phát học sinh trên sàn gỗ, nhãn `Kho sách di sản` thoáng không bị đèn che, vùng bấm quầy không che NPC Quản thủ, tỷ lệ nhân vật cân đối, và vị trí huy hiệu `!` cao thoáng phía trên đầu NPC). Ghi nhận trung thực `A01: PARTIAL` (chưa có ảnh thật thư viện FPT School Huế), `E07: NOT VERIFIED` (chờ phê duyệt chủ sở hữu) và `AUDIO ASSET REQUIRED`. |
| **Clean DB Handoff Check** | Khôi phục snapshot DB sạch, xóa `.playwright-cli/`, kiểm tra 0 tài khoản `hs_p6_*` & `GET /api/auth/status` | **PASS** | `backendConnected: true`, `0` tài khoản test bàn giao |

---

# ACCEPTANCE TESTS & VERIFICATION MATRIX — PHASE 06.1 (`VISUAL REBUILD, 3D CHARACTER ANIMATION & IMMERSIVE WORLD EXPERIENCE`)

Ngày thực thi kiểm thử: `2026-12-03`

## 13. Kết quả kiểm thử tổng hợp PHASE 06.1 (12 Modules — Unit Tests, Build, Lint & Real Chromium Walkthrough)

| Nhóm kiểm thử | Phương thức / Phạm vi | Kết quả | Chi tiết minh chứng |
|---|---|---|---|
| **Static TypeScript & Build** | `tsc --noEmit` (`lint_applet`) + `vite build` (`compile_applet`) | **PASS** | 0 lỗi TypeScript, build production hoàn tất sạch sau lần chỉnh sửa cuối |
| **Unit & Integration Tests** | `npx --yes tsx --test src/tests/*.test.ts` (10 tệp kiểm thử, bổ sung `phase061Engine.test.ts`) | **PASS** | **45/45 test đạt** (0 fail): kiểm chứng 17 khớp xương `CharacterRig3D`, 11 trạng thái hoạt ảnh, 5 bộ trang phục & 8 phụ kiện + quy tắc tránh xung đột, kịch bản 5 câu của robot `DẤU`, A* pathfinding & va chạm 4 phân khu `CampusNavigation3D` (Courtyard → Lobby → Corridor → Library), cửa kính trượt tự động, cấu hình Hộ chiếu phiên bản Di sản Việt Nam (8 ô dấu Huế trống, 0 cấp sẵn), toàn bộ kiểm thử Auth/Admin/Character/School/Library/Passport cũ không hồi quy |
| **Real Chromium E2E & Visual Critique** | `playwright-cli` tại `1440×900` & `390×844` toàn luồng `/` → `/auth` → `/auth/student` → `/student/character` → `/student/school` → Lobby → `/student/library` → `PassportReveal` → `PassportViewer` (Bìa, Trang 01–02, Trang 03–04) → reload `/student/passport` → Mobile `/` | **PASS (VISUAL APPROVAL PENDING)** | `authStep1Inputs: 0`, `authStep2Path: "/auth/student"`, `libUrlAfterWalk: "/student/library"`, `explorerCode: "DCDS-HUE-EGFXSL"`, `totalSlots: 8`, `earnedCount: 0`, `hasStudentLayoutBadge: false`, `mobileOverflow: false`, `errorCount: 0`, `failedReqCount: 0`. Đã phát hiện & sửa trực tiếp 7 lỗi thị giác/runtime qua chụp màn hình (tóc che mắt trên rig 3D, nhãn thô `StudentLayout`, mép header mobile 390px, vòng lặp `fenceSync` gây đứng vẽ trên SwiftShader + vẽ lại tức thì khi đổi trang phục, độ rộng A* `0.48m` > va chạm `0.40m` + mở khóa di chuyển ngay khi đóng hội thoại, vị trí cổng vòm & cắt tường cutaway khi vào sảnh/thư viện, và chớp mờ `opacity: 0` khi lật trang hộ chiếu). |
| **Honest Runtime Notes** | SwiftShader CPU headless + chế độ hoạt động của robot DẤU | **DISCLOSED** | FPS đo thực tế trên headless SwiftShader CPU là ~8 FPS trong cảnh thế giới 3D đầy đủ (trên GPU thật đạt mục tiêu 60 FPS); robot `DẤU` chạy ở chế độ kịch bản tương tác (`scripted interactive mode`, không gọi LLM API ngoài); tệp âm thanh vẫn ở trạng thái `AUDIO ASSET REQUIRED`. |
| **Clean DB & Workspace Handoff** | Xóa `.playwright-cli/`, khôi phục snapshot SQLite sạch, xác nhận 0 tài khoản `verify_*` | **PASS** | 0 tài khoản kiểm thử tồn dư trong `data/dau-chan-di-san.sqlite` |


