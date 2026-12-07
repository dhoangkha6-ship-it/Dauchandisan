# CHANGELOG — DẤU CHÂN DI SẢN

## [PHASE 06.1] — 2026-12-03 — Visual Rebuild, 3D Character Animation & Immersive World Experience

### Added
- **Unified Stylized 3D Engine (`src/engine/three/`):**
  - `threeRuntime.ts`: Khởi tạo Three.js WebGLRenderer + RoomEnvironment PMREM, texture tạo bằng Canvas không phụ thuộc URL ngoài, và bộ điều tiết khung hình an toàn cho cả GPU và Software WebGL/SwiftShader.
  - `CharacterRig3D.ts`: Nhân vật 3D có 17 khớp xương liên kết (`hips` đến `ankles`/`wrists`), 11 trạng thái hoạt ảnh mượt mà, 5 bộ trang phục học đường – truyền thống (`uniform_default`, `outfit_white_shirt`, `outfit_ao_dai_white`, `outfit_ao_dai_hue`, `outfit_explorer`), 8 phụ kiện gắn khớp kèm luật tránh xung đột (`resolveCompatibleAccessories`).
  - `RobotCompanion3D.ts` & `src/features/companion/dauCompanionConfig.ts`: Robot đồng hành 3D **DẤU** bay bám vai, kịch bản giới thiệu 5 câu, gợi ý ngữ cảnh và dẫn đường A* (chế độ kịch bản tương tác).
  - `CampusNavigation3D.ts` & `CampusWorld3D.ts`: Thế giới 3D liền mạch FPT School Huế gồm Sân trước (khối tòa nhà lam dọc, cổng vòm, biểu ngữ `"Welcome to FPT SCHOOLS"`, 3 bậc thềm màu, Cô giáo đứng ngoài sân) → Cinematic Intro 4 pha → Cửa kính trượt tự động & cơ chế cắt tường cutaway → Sảnh chính (sàn caro, piano, chậu cây, F-Star Corner) → Hành lang (`5 GIÁ TRỊ`) → Vách kính `GAMMA 1.01` → Thư viện 3D (7 đèn vòng màu, kệ sách 1 & 2, quầy `INFORMATION` cong, Cô quản thủ áo polo cam đeo kính, 3 khoang đọc nhà gỗ, góc Bản đồ Khám phá, hoạt ảnh trao Hộ chiếu 3D từ tay sang tay) và 14 học sinh NPC sinh động.
- **Refined Homepage, Brand Identity & 2-Step Auth:**
  - `src/components/brand/BrandIdentity.tsx` (`BrandIdentity` + `BrandEmblem`, kiểu chữ `Lora` + `Be Vietnam Pro`), `WelcomeDuo3D.tsx`, và ảnh nền Ngọ Môn – Đại Nội Huế mới.
  - `src/features/auth/pages/RoleSelectionPage.tsx`: Bước 1 chọn vai trò tại `/auth` (0 ô nhập liệu), tách rõ khỏi `/auth/student` và `/auth/teacher` (có nút `Quay lại chọn vai trò`); giữ nguyên `/admin/login` và `/admin/*`.
- **Vietnamese Heritage Edition Digital Collectible Passport (`src/features/passport/`):**
  - Nâng cấp thẩm mỹ sơn mài đỏ son (`#7a1c1c`), ép kim đồng cổ (`#e4bc67`), giấy dó kem (`#fbf4e2`), gỗ trắc (`#4e2e18`), ngọc bích (`#186651`); chân dung bán thân 3D đồng bộ trực tiếp; 8 ô dấu Huế trống đánh số `01`–`08`.
- **Tests:** `src/tests/phase061Engine.test.ts` (nâng tổng kiểm thử tự động lên `45/45` PASS).

### Changed
- `src/features/character/*`, `src/features/school/components/FptHueWorldScene.tsx`, `src/features/library/LibraryScene.tsx`, `src/layouts/StudentLayout/StudentLayout.tsx`: Chuyển hoàn toàn sang hệ thống 3D thống nhất, loại bỏ nhãn thô `StudentLayout`, tối ưu hiển thị mobile `390×844` và đảm bảo đồng bộ SQLite 16 bảng không hồi quy.

---

## [MASTER PROMPT 06] — 2026-12-03 — PHASE 06 Library 2.5D Scene & Heritage Passport System

### Added
- **PHASE 06 Library 2.5D Interactive Scene (`src/features/library/`, `public/assets/library/`):**
  - 4 tài nguyên đồ họa thư viện: `library-interior-bg.webp` (đánh dấu trung thực `STYLIZED_PREVIEW_AWAITING_REAL_LIBRARY_PHOTOS`), `library-desk-prop.png`, `library-table-prop.png`, `librarian-npc.png`.
  - Kiến trúc phân cảnh đầy đủ 12 module (`LibrarySceneConfig`, `LibraryCollisionMap`, `LibraryCamera`, `LibraryEnvironment`, `LibraryInteractiveObjects`, `LibraryNPC`, `LibraryPlayerController`, `LibraryDialogue`, `LibraryMission`, `LibraryHUD`, `LibraryExit`, `LibraryScene`, `libraryApi`, `library.css`).
  - Di chuyển chuột/chạm/WASD/Mũi tên trong đa giác sàn đi bộ, va chạm nội thất (bàn đọc sách, quầy tiếp nhận), Y-sorting chiều sâu thực, nhân vật `CharacterRenderer` giữ đúng cấu hình Phase 04/04.1, đúng 4 đoạn thoại chuẩn §12 + lời chào rút gọn khi quay lại §26, nhiệm vụ `INTRO-LIBRARY-001` (`HỘ CHIẾU NHÀ KHÁM PHÁ`), và 4 tương tác phụ an toàn.
- **Heritage Passport System (`src/features/passport/`):**
  - Đầy đủ 12 thành phần chuyên biệt (`PassportConfig`, `PassportValidation`, `PassportRepository`, `PassportService`, `PassportStore`, `PassportCover`, `PassportIdentityPage`, `PassportJourneyPage`, `PassportStampPage`, `PassportPageTransition`, `PassportReveal`, `PassportViewer`, `PassportPage`, `passport.css`).
  - Sổ điện tử bìa da xanh di sản họa tiết đồng-vàng (không Quốc huy, không logo bên thứ ba), `explorerCode` (`DCDS-HUE-XXXXXX`), Trang 01 hiển thị `CharacterRenderer` thật không PII, Trang 02 hành trình, Trang 03–04 với đúng 8 ô con dấu Huế đánh số `#01`–`#08` ở trạng thái khóa/trống (không tên di sản, không cấp con dấu sớm), nghi thức mở hộp 5 bước `PassportReveal` (chỉ chạy sau khi server xác nhận, bỏ qua được, Reduced Motion an toàn), chế độ 2 trang desktop & 1 trang mobile, mở trực tiếp từ Game HUD và tuyến `/student/passport`.
- **Backend SQLite & Super Admin Integration (`server/`):**
  - Mở rộng lên 16 bảng SQLite (bổ sung `passports` với `UNIQUE(user_id)`, `regions`, `stamps`, `user_stamps`, `heritage_progress`, `library_progress`), seed vùng `REG-HUE` và 8 ô dấu trống `STAMP-HUE-01..08`.
  - `server/passportRoutes.ts` (`GET /api/passport/me`, `POST /api/passport/issue` idempotent trong `BEGIN IMMEDIATE`), `server/libraryRoutes.ts` (`GET/POST /api/library/progress`), và lớp kiểm tra cùng nguồn (CSRF guard) trong `server/app.ts`.
  - Phễu thống kê thực tế PHASE 06 trên `/admin/dashboard` và chi tiết Hộ chiếu/Thư viện trong `/admin/users`.
- **Tests:** `src/tests/libraryPassport.test.ts` (nâng tổng kiểm thử tự động lên `41/41` PASS).

### Changed
- `src/features/school/components/SchoolScene.tsx` & `SchoolHUD.tsx`: Preload tài nguyên thư viện khi học sinh tiến gần lối vào Thư viện và bổ sung nút mở nhanh Hộ chiếu khi đã cấp.
- `src/features/auth/*`, `server/authRoutes.ts`: Tự động đồng bộ `passportReceived`, `libraryIntroCompleted`, `worldMapUnlocked` và hồ sơ Hộ chiếu từ SQLite vào phiên đăng nhập / khôi phục F5.
- `src/app/router/AppRouter.tsx`, `src/constants/routes.ts`, `src/features/registry.ts`, `src/domain/types/enums.ts`, `src/stores/passportStore.ts`, `docs/*`: Kết nối `/student/library`, `/student/passport`, giữ nguyên placeholder Phase 07 `/student/world-map`.

---

## [MASTER PROMPT 05] — 2026-12-02 — PHASE 04.1 Articulated Character Engine & PHASE 05 FPT School Huế Scene

### Added
- **PHASE 04.1 Articulated 2.5D Character Engine (`src/features/character/`, `public/assets/characters/body-parts/`):**
  - 18 tài nguyên bộ phận tách khớp sạch (`boy`, `girl`, `teacher` × `head`, `torso`, `left-arm`, `right-arm`, `left-leg`, `right-leg`) + `npc/teacher-base.png`.
  - `rigging/characterRigConfig.ts`, `expressions/FacialExpressionController.ts` (chớp mắt ngẫu nhiên `3.0–6.8s`), `equipment/EquipmentManager.ts` (gắn phụ kiện vào đúng xương `head`/`chest`/`RIGHT_HAND`, tách balo 2 lớp `BACK` + `FRONT_STRAPS`), `animations/CharacterStateMachine.ts`.
  - `src/components/game/CharacterRenderer.tsx` & `CharacterShadowRenderer.tsx` dùng chung toàn hệ thống.
- **PHASE 05 FPT School Huế 2.5D Scene (`src/features/school/`, `public/assets/school/`):**
  - Tài nguyên sân trường minh họa `school-backdrop.webp`, `tree-prop.png`, `foreground-foliage.png` (đánh dấu rõ `STYLIZED_PREVIEW_AWAITING_REAL_SCHOOL_PHOTOS` chờ ảnh thật).
  - `engine/schoolNavigation.ts` (Walkable Polygon, Obstacle Collision, Perspective Scaling, Y-based Depth Sorting), `config/schoolSceneConfig.ts` (3 đoạn thoại chuẩn Mục 24 & nhiệm vụ `INTRO-SCHOOL-001`), `services/school.service.ts`, `components/SchoolScene.tsx`, `SchoolNPC.tsx`, `SchoolHUD.tsx`, `styles/school.css`.
  - Nâng cấp `src/components/game/DialogueBox.tsx` (chân dung NPC, hiệu ứng chạy chữ + bấm bỏ qua, đếm bước `1/3`, nút `Nhận nhiệm vụ`), bổ sung `InteractionPrompt.tsx` & `SceneExit.tsx`.
- **Backend SQLite & Super Admin Integration (`server/`):**
  - Bảng SQLite `school_progress`, `server/schoolRoutes.ts` (`GET/POST /api/school/progress`, RBAC `STUDENT`, bảo đảm không cấp Hộ chiếu/Con dấu sớm).
  - Bổ sung cookie `HttpOnly; SameSite=Lax` (`dcds_session`) + `GET /api/auth/session` giúp tải lại trang (F5) giữ nguyên phiên mà không lưu token trên `localStorage`/`sessionStorage`.
  - Thống kê phễu khởi hành PHASE 05 thực tế trên `/admin/dashboard` và modal chi tiết học sinh tại `/admin/users`.
- **Tests:** `src/tests/school.test.ts` (nâng tổng kiểm thử lên `39/39` PASS).

---

## [MASTER PROMPT 03–04] — 2026-12-02 — 2.5D Welcome Refactoring, Auth Hydration, Admin Character Tracking & PHASE 04 Character Creation

### Added
- **Welcome Screen 2.5D Separated Assets & Layered Architecture (`public/assets/welcome/`, `src/features/welcome/`):**
  - 5 tài nguyên độc lập: `clean-landscape.webp`, `explorer-duo.png`, `sailing-boat.png`, `leaves-top-left.png`, `lotus-right.png`.
  - Hệ component phân lớp 2.5D: `ParallaxController.tsx`, `SceneLayer.tsx`, `EnvironmentRenderer.tsx`, `CharacterIllustration.tsx`, `AtmosphericEffects.tsx`, `BrandTitle.tsx`, `NavigationBar.tsx`, `WelcomeCTA.tsx`.
- **PHASE 04 Character Creation Studio (`public/assets/characters/`, `src/features/character/`, `server/character*.ts`):**
  - 2 sprite nhân vật chibi toàn thân `boy-base.png` và `girl-base.png` (`768×1024`, áo polo cam không logo FPT).
  - Backend: bảng SQLite `characters`, `server/characterSchema.ts` (allowlist & kiểm duyệt tên), `server/characterRoutes.ts` (`GET/POST/PUT /api/character/me` giới hạn RBAC chỉ cho `STUDENT`).
  - Frontend: `CharacterCreationPage.tsx`, `CharacterPreview.tsx`, `CustomizationPanel.tsx`, `CharacterRenderer.tsx` (dùng chung cho học sinh & Admin Portal với 6 phụ kiện SVG hiệu chỉnh điểm neo riêng cho Nam/Nữ), `AnimationController.ts`, `characterCatalog.ts`, `character.service.ts`, `character.types.ts`, `character.css`.
- **Super Admin Character Tracking (`src/features/admin/`, `server/adminRoutes.ts`):**
  - Tuyến quản trị mới `A12 /admin/characters` (`AdminCharactersPage.tsx`) và API `GET /api/admin/characters`.
  - Thống kê thực tế `studentsWithCharacter`, `studentsWithoutCharacter`, `characterCompletionRate`, biểu đồ `characterCompletion` trên `/admin/dashboard`, cột `Nhân vật` và thẻ xem trước nhân vật trong modal chi tiết `/admin/users`.
- **Tests:** `src/tests/character.test.ts` (nâng tổng kiểm thử lên `35/35` PASS).

### Changed
- `src/features/auth/services/apiAuth.adapter.ts`, `auth.service.ts`, `server/authRoutes.ts`: Tự động nạp `studentCharacter` từ backend vào `useCharacterStore` khi đăng nhập / khôi phục phiên để học sinh đã tạo nhân vật đi thẳng tới `/student/school`.
- `src/constants/routes.ts` (46 routes), `src/app/router/AppRouter.tsx`, `src/features/registry.ts`, `src/layouts/AdminLayout/AdminLayout.tsx`, `src/index.css`, `index.html`, `docs/*`.

---

## [PHASE 03.2] — 2026-12-02 — Simplified Authentication & Super Admin Portal

### Added
- **Full-Stack Express + SQLite Backend (`server.ts`, `server/`):**
  - `server/security.ts`: Băm mật khẩu `crypto.scrypt` + salt 16-byte + `timingSafeEqual`, token phiên 32-byte băm `sha256`, `SlidingWindowRateLimiter`, chuẩn hóa và kiểm tra đầu vào.
  - `server/db.ts`: Cơ sở dữ liệu SQLite bền vững (`node:sqlite`, `data/dau-chan-di-san.sqlite`) với 8 bảng (`users`, `user_roles`, `teacher_verifications`, `sessions`, `login_events`, `user_activity`, `admin_audit_logs`, `system_settings`) và tùy chọn khởi tạo chủ sở hữu qua biến môi trường.
  - `server/authRoutes.ts`: Các API `/api/auth/status`, `/register`, `/login`, `/me`, `/logout`, `/heartbeat`, `/forgot-password`.
  - `server/adminRoutes.ts`: Khởi tạo Super Admin một lần (`POST /api/admin/bootstrap`, tự khóa sau lần đầu), middleware `requireSuperAdmin`, các API `/api/admin/dashboard`, `/users`, `/users/:id/*`, `/teachers`, `/activity`, `/security`, `/settings`.
  - `server/app.ts` & `server.ts`: Máy chủ Express cổng 3000 tích hợp Vite dev middleware và phục vụ production `dist/`.
- **Unified Authentication & Admin Login (`src/features/auth/`):**
  - `pages/UnifiedAuthPage.tsx`: Hợp nhất chọn vai trò, đăng nhập, đăng ký cho Học sinh & Giáo viên trên một trang `/auth` phong cách Chibi 3D-Look 16:9, kèm chế độ `/admin/login` tách biệt và quy trình thiết lập Super Admin một lần cho chủ sở hữu.
  - `services/apiAuth.adapter.ts`: Bộ chuyển đổi gọi API backend thật với token Bearer giữ thuần trong RAM.
- **Super Admin Portal (`src/layouts/AdminLayout/`, `src/features/admin/`):**
  - `AdminLayout.tsx`, `services/adminApi.ts`, `components/ConfirmActionModal.tsx`, `components/AdminCharts.tsx`.
  - 5 trang quản trị hoạt động thực: `AdminDashboardPage.tsx`, `AdminUsersPage.tsx`, `AdminTeachersPage.tsx`, `AdminActivityPage.tsx`, `AdminSecurityPage.tsx`.
  - `AdminPendingModules.tsx`: 6 module quản trị theo lộ trình Phase sau hiển thị trung thực.
- `src/tests/serverAuthAdmin.test.ts`: Bộ kiểm thử tích hợp API & SQLite cho toàn bộ luồng xác thực, RBAC và Super Admin.

### Changed
- `src/constants/routes.ts` & `src/app/router/AppRouter.tsx`: Bổ sung `/auth`, `/admin/login` và 11 tuyến `/admin/*` được bảo vệ bởi `RoleGuard[SUPER_ADMIN]`; chuyển `/welcome`, `/login`, `/register` thành chuyển hướng tương thích không vòng lặp về `/auth`.
- `src/features/welcome/config/welcome.config.ts`, `utils/welcomeNavigation.ts`, `components/WelcomeScene.tsx`: Giữ nguyên 100% đồ họa Welcome Screen, chỉ cập nhật đích điều hướng nút sang `/auth` và `SUPER_ADMIN` → `/admin/dashboard`.
- `src/stores/sessionStore.ts` & `src/components/navigation/DevModeBar.tsx`: Loại bỏ lưu trữ phiên trên `localStorage`, giữ token thuần trong bộ nhớ và vô hiệu hóa hoàn toàn thanh Dev Mode giả quyền.
- `src/features/auth/components/SessionProvider.tsx`: Tích hợp heartbeat 60 giây theo trạng thái hiển thị tab trình duyệt.
- `package.json`, `.env.example`, `.gitignore`, `tsconfig.json`, `docs/*`: Cấu hình chạy Express full-stack và cập nhật đồng bộ tài liệu.

### Removed
- Loại bỏ các component và trang xác thực phân mảnh cũ của PHASE 03 (`auth.adapter.ts`, `DevModeAuthPanel.tsx`, `useLogin.ts`, `useRegister.ts`, `LoginForm.tsx`, `RegisterForm.tsx`, `RoleSelectionCard.tsx`, `AuthLayout.tsx`, `AccountPendingView.tsx`, `AuthBrandBadge.tsx`, `AuthErrorMessage.tsx`, `PasswordInput.tsx`).

---

## [PHASE 03] — 2026-12-01 — Authentication & Role Selection (`SC-02`) + Official Welcome Artwork Integration

### Added
- `src/features/auth/` — Module xác thực và lựa chọn vai trò độc lập gồm:
  - `pages/`: `RoleSelectionPage.tsx` (`03A` `/welcome`), `LoginPage.tsx` (`03B`/`03D` `/login`), `RegisterPage.tsx` (`03C`/`03E` `/register`).
  - `components/`: `AuthLayout.tsx`, `AuthBrandBadge.tsx`, `RoleSelectionCard.tsx`, `LoginForm.tsx`, `RegisterForm.tsx`, `PasswordInput.tsx`, `AuthErrorMessage.tsx`, `AccountPendingView.tsx`, `DevModeAuthPanel.tsx`, `SessionProvider.tsx`.
  - `services/`: `auth.service.ts` (`AuthService` thống nhất), `auth.adapter.ts` (`PendingBackendAuthAdapter` trung thực `BACKEND_PENDING`).
  - `hooks/`: `useAuth.ts`, `useLogin.ts`, `useRegister.ts`.
  - `validation/auth.validation.ts`: kiểm tra đầu vào, chống open redirect/leo thang vai trò (`sanitizeReturnPath`), định tuyến sau đăng nhập theo đúng User Flow (`resolvePostAuthRedirect`).
  - `config/auth.config.ts`, `types/auth.types.ts`, `styles/auth.css`, `index.ts`.
- `src/app/guards/AccountStatusGuard.tsx`: Chặn tài khoản `PENDING_VERIFICATION`, `SUSPENDED`, `REJECTED` khỏi các tuyến bảo vệ.
- `src/tests/auth.test.ts`: 8 bộ unit test nâng tổng số lên `31/31` test đạt.

### Changed
- `src/features/welcome/config/welcome.config.ts`: Tích hợp ảnh chính thức `trang-chu_bc378589.png` (`1672 × 941 px`) vào Level 01 Welcome Screen (`SC-01`).
- `src/stores/sessionStore.ts` & `src/app/guards/ProtectedRoute.tsx`: Mở rộng `accountStatus`, `displayName`, `expiresAt`, tự động kiểm tra hết hạn phiên.
- `src/app/providers/AppProviders.tsx` & `src/app/router/AppRouter.tsx`: Gắn `SessionProvider`, định tuyến toàn màn hình cho `SC-02` (`/welcome`, `/login`, `/register`) và bọc `AccountStatusGuard` cho toàn bộ tuyến Student/Teacher.
- `src/layouts/StudentLayout/StudentLayout.tsx`, `GameLayout.tsx`, `TeacherLayout.tsx`: Bổ sung nút `Đăng xuất` xóa toàn bộ trạng thái phiên.
- `src/constants/routes.ts`, `src/features/registry.ts`, `docs/*`: Cập nhật đồng bộ trạng thái `SC-01`, `SC-02` và giữ nguyên khóa PHASE 04.

---

## [PHASE 02.1] — 2026-12-01 — Visual Fidelity & Welcome Screen Recovery (Level 01 Engine)

### Added
- `src/features/welcome/components/ResponsiveSceneFrame.tsx`: Khung tọa độ cố định tỷ lệ `1672 × 941` dùng chung cho ảnh gốc và toàn bộ lớp tương tác (không giãn ảnh, không cắt bằng `object-fit: cover`).
- `src/features/welcome/components/ReferenceArtwork.tsx`: Hiển thị trực tiếp `/assets/environments/welcome/trang-chu.webp` với phát hiện tự động `loaded`/`missing` (hiển thị trạng thái `ASSET REQUIRED` trung thực nếu tệp ảnh chưa được tải lên).
- `src/features/welcome/components/InteractiveHotspot.tsx`, `WelcomeNavigation.tsx`, `WelcomeCTA.tsx`: Hệ thống 8 vùng bấm ngữ nghĩa (`button`, hỗ trợ chuột/cảm ứng/bàn phím) định vị theo tọa độ % của `trang-chu.webp`, trong suốt mặc định khi có ảnh gốc.
- `src/features/welcome/components/WelcomeMotionLayer.tsx`: Lớp ánh sáng overlay không biến dạng ảnh gốc, tự dừng khi `Reduced Motion` bật hoặc tab ẩn.
- `src/features/welcome/components/WelcomeAudioController.tsx` & `AccessibilityControls.tsx`: Quản lý âm thanh im lặng mặc định (`AUDIO ASSET PENDING`) và nút bật/tắt `Giảm chuyển động` đồng bộ CSS + JS.
- `src/features/welcome/utils/welcomeNavigation.ts`: Hàm thuần `resolveExploreDestination` (bảo toàn trình tự User Flow cho nút `Khám phá`) và `computeContainedFrameDimensions`.

### Changed
- `src/features/welcome/config/welcome.config.ts`, `types/welcome.types.ts`, `styles/welcome.css`, `hooks/useWelcomeAnimation.ts`, `components/WelcomeScene.tsx`, `components/WelcomeTransition.tsx`, `index.ts`: Chuyển từ concept màu trầm cổ điển sang nền tảng Level 01 Pixel-Faithful gắn với `trang-chu.webp`, bổ sung thanh điều hướng màn hình nhỏ cho mobile dọc và modal thông báo phạm vi cho `Học liệu` / `Bảng xếp hạng`.
- `src/tests/welcome.test.ts`: Mở rộng lên `23/23` unit tests kiểm tra tọa độ 8 hotspot không chồng lấn, User Flow nút `Khám phá`, tính toán khung `1672×941`, và 14 slot Level 02.
- `docs/PROJECT_STATUS.md`, `docs/ASSET_MANIFEST.md`, `docs/ACCEPTANCE_TESTS.md`, `docs/CHANGELOG.md`: Đồng bộ trạng thái PHASE 02.1 (`BLOCKED` chờ tệp `trang-chu.webp`).

### Removed
- Xóa các component tối màu của concept PHASE 02 cũ (`SceneBackground`, `SceneLayer`, `ParallaxEnvironment`, `AtmosphericEffects`, `TitleReveal`, `StartJourneyButton`, `WelcomeControls`, `WelcomeLoader`, `useAssetLoading`, `useParallax`).

---

## [PHASE 02] — 2026-12-01 — Cinematic Welcome Screen (`SC-01`) — Technical Preview

### Added
- `src/features/welcome/types/welcome.types.ts`: Khai báo kiểu cho 7 lớp phân cảnh, máy trạng thái hoạt ảnh (`WelcomeAnimationStage`), cấu hình parallax và slot tài nguyên.
- `src/features/welcome/config/welcome.config.ts`: Cấu hình chuẩn nhận diện chính thức (`DẤU CHÂN DI SẢN`, `HERITAGE FOOTPRINTS`, `Mỗi dấu chân – Một câu chuyện – Một di sản.`, `BẮT ĐẦU HÀNH TRÌNH`), đích chuyển trang `/welcome`, biên độ parallax từng lớp và các slot tài nguyên `null` chờ phê duyệt.
- `src/features/welcome/styles/welcome.css`: Hệ thống chuyển động GPU (`transform`/`opacity`), bình minh di sản không dùng hình khối giả lập, tự động dừng khi `prefers-reduced-motion`, `data-reduced-motion="true"` hoặc tab trình duyệt ẩn.
- `src/features/welcome/hooks/useAssetLoading.ts`, `useParallax.ts`, `useWelcomeAnimation.ts`: Các hook tải trước tài nguyên thật, parallax mượt bằng `requestAnimationFrame` (tắt trên touch/reduced-motion/tab ẩn) và chuỗi mở màn + rút gọn khi quay lại.
- `src/features/welcome/components/`: `WelcomeScene.tsx`, `SceneBackground.tsx`, `SceneLayer.tsx`, `ParallaxEnvironment.tsx`, `AtmosphericEffects.tsx`, `TitleReveal.tsx`, `StartJourneyButton.tsx`, `WelcomeControls.tsx`, `WelcomeLoader.tsx`, `WelcomeTransition.tsx`, và barrel `src/features/welcome/index.ts`.
- `src/tests/welcome.test.ts`: Bộ unit test kiểm chứng cấu hình nhận diện, ranh giới cấm từ khóa, an toàn parallax, và slot tài nguyên của `SC-01`.

### Changed
- `src/app/router/AppRouter.tsx`: Gắn route `/` trực tiếp vào `WelcomeScene` (toàn màn hình, không header điều hướng lớn), giữ nguyên `PublicLayout` cho `P01`–`P05` và các tuyến lỗi.
- `src/components/ui/IconButton.tsx`: Bổ sung biến thể `glass` tương thích ngược cho thanh công cụ góc màn hình trên nền di sản tối.
- `src/index.css`: Import `src/features/welcome/styles/welcome.css`.
- `src/constants/routes.ts` & `src/features/registry.ts`: Cập nhật trạng thái `P00`/`SC-01` và bổ sung module `welcome`.
- `src/tests/routes.test.ts`: Cập nhật kiểm thử đồng bộ module `welcome` và trạng thái `P00`.
- `docs/PROJECT_STATUS.md`, `docs/ROADMAP.md`, `docs/SITEMAP.md`, `docs/ASSET_MANIFEST.md`, `docs/ACCEPTANCE_TESTS.md`, `docs/CHANGELOG.md`: Cập nhật đồng bộ hiện trạng PHASE 02 (Technical Preview Completed, Visual Approval Pending, PHASE 03 Locked).

---

## [PHASE 01.1] — 2026-12-01 — System Audit, Recovery & Validation

### Added
- `src/components/feedback/ErrorBoundary.tsx`: React Error Boundary cấp ứng dụng kèm nút khôi phục an toàn (bọc trong `AppProviders.tsx`).
- `src/domain/types/enums.ts`: Bổ sung `StageProgressStatus` (`NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`).
- `src/domain/models/index.ts`: Barrel thống nhất đầy đủ 14 nhóm Data Foundation Models (`UserModel`, `RoleModel`, `CharacterModel`, `HeritageModel`, `LearningStageModel`, `MissionModel`, `JourneyModel`, `ProgressModel`, `PassportModel`, `StampModel`, `InventoryModel`, `ClassroomModel`, `AssignmentModel`, `AssessmentModel`).
- `src/features/registry.ts`: Bảng ranh giới trách nhiệm cho 17 module tính năng (`NOT_IMPLEMENTED`).
- `src/hooks/useRouteTracker.ts`: Đồng bộ `lastVisitedRoute` vào `JourneyStore` khi học sinh điều hướng và giữ trạng thái qua tải lại trang.
- `src/utils/routeHelpers.ts`: Bộ hàm tạo đường dẫn động (`:id`) và hằng số trình tự User Flow học sinh lần đầu (`OFFICIAL_STUDENT_FIRST_TIME_FLOW`).
- `docs/AUDIT_REPORT.md`, `docs/ACCEPTANCE_TESTS.md`, `docs/CHANGELOG.md`.

### Changed
- `src/domain/models/learningEngine.ts` & `src/data/heritages/hueCatalog.draft.ts`: Bổ sung trường `progressStatus` cho từng chặng 5K (`K1`–`K5`).
- `src/domain/policies/journeyPolicies.ts` & `src/stores/journeyStore.ts`: Phân tách khóa tiến độ theo cả `userId` lẫn `journeyMode` (`FREE_EXPLORATION` vs `ASSIGNED_JOURNEY`).
- `src/app/providers/AppProviders.tsx` & `src/app/router/AppRouter.tsx`: Tích hợp `ErrorBoundary` và `useRouteTracker`.
- `docs/ASSET_MANIFEST.md`: Chuẩn hóa bảng kiểm kê 6 cột ghi nhận tài nguyên gốc được bảo toàn và các slot `ASSET REQUIRED`.
- `src/tests/*.test.ts`: Mở rộng từ 15 lên 18 unit test, bổ sung kiểm thử trực tiếp 32/32 tuyến nghiệp vụ + reload + guards trên Chromium headless.

---

## [PHASE 01] — 2026-12-01 — System Foundation

### Added
- Thiết lập kiến trúc 6 lớp, Design System Tokens, 21 component nền tảng, 4 layout tách biệt, 32 tuyến nghiệp vụ dạng placeholder + 3 tuyến lỗi, 6 Zustand stores, 17 Database Entity models, 8 Service contracts, 17 Repository contracts, AI Integration reserve interface, và 11 tài liệu kỹ thuật ban đầu.
