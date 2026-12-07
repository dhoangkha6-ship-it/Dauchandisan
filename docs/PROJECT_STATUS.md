# PROJECT STATUS — DẤU CHÂN DI SẢN

- **Giai đoạn hiện tại:** **PHASE 06.1 – VISUAL REBUILD, 3D CHARACTER ANIMATION & IMMERSIVE WORLD EXPERIENCE**
- **Trạng thái nghiệm thu PHASE 01 / 01.1:** **ACCEPTED** (`12/12` tiêu chí `AC-01`–`AC-12` đạt; 0 hồi quy)
- **PHASE 06.1 – 12 MODULES VISUAL & 3D IMMERSION REBUILD:** **COMPLETED (VISUAL APPROVAL PENDING)**
  - **Module 01–02 (Unified 3D Articulated Character Rig & Outfit Studio — `CharacterRig3D`, `/student/character`):** Nhân vật 3D tạo hình thống nhất với **17 khớp xương liên kết** (`hips`, `spine`, `chest`, `neck`, `head`, `left/rightShoulder`, `left/rightElbow`, `left/rightWrist`, `left/rightHip`, `left/rightKnee`, `left/rightAnkle`), **11 trạng thái hoạt ảnh pha trộn** (`IDLE`, `WALK`, `TURN`, `STOP`, `WAVE`, `TALK`, `LISTEN`, `POINT`, `RECEIVE`, `HOLD_BOOK`, `CELEBRATE`), **5 bộ trang phục** (`uniform_default`, `outfit_white_shirt`, `outfit_ao_dai_white`, `outfit_ao_dai_hue`, `outfit_explorer`), **8 phụ kiện gắn khớp** kèm luật tránh xung đột (`resolveCompatibleAccessories`), bệ xoay 360° trực tiếp, lưu bền vững vào SQLite (`characters`).
  - **Module 03 (3D Floating AI Robot Companion — `DẤU`):** Robot 3D `DẤU — Người bạn đồng hành di sản` bay bám vai học sinh, kịch bản mở đầu 5 câu chuẩn, gợi ý ngữ cảnh + dẫn đường A*, công bố trung thực đang vận hành ở chế độ kịch bản tương tác (`scripted interactive mode`, chưa kết nối LLM API thời gian thực).
  - **Module 04–08 (Seamless Continuous 3D FPT School Huế World — `/student/school` & `/student/library`):** Một không gian 3D liền mạch duy nhất (`CampusWorld3D` + `CampusNavigation3D`) nối từ Sân trước (khối tòa nhà trắng/xám lam dọc, cổng chào vòm, biểu ngữ `"Welcome to FPT SCHOOLS"`, 3 bậc thềm đa sắc, **Cô giáo hướng dẫn đứng NGOÀI sân**) → Cinematic Intro 4 pha (có nút `Bỏ qua giới thiệu`) → Cửa kính trượt tự động + cơ chế cắt tường thông minh (cutaway) → Sảnh chính (sàn caro, piano, chậu cây trắng, F-Star Corner) → Hành lang (`5 GIÁ TRỊ`) → Vách kính thư viện (`GAMMA 1.01`) → Thư viện 3D (7 đèn vòng tròn đa sắc, kệ sách `1` & `2`, quầy `INFORMATION` cong cam-trắng, **Cô quản thủ áo polo cam đeo kính**, 3 khoang đọc nhà gỗ, góc Bản đồ Khám phá, hoạt ảnh trao Hộ chiếu 3D từ tay sang tay) cùng **14 học sinh NPC sinh động**.
  - **Module 09 (Vietnamese Heritage Edition — Digital Collectible Passport, `/student/passport`):** Thiết kế sổ sưu tầm cao cấp tông sơn mài đỏ son (`#7a1c1c`), ép kim đồng cổ (`#e4bc67`), giấy dó kem (`#fbf4e2`), gỗ trắc (`#4e2e18`), ngọc bích (`#186651`); không Quốc huy; huy hiệu `BrandEmblem`; chân dung bán thân 3D đồng bộ trực tiếp theo nhân vật học sinh; 8 ô dấu Huế trống đánh số `01`–`08` (`HUE-01..HUE-08`, 0 con dấu cấp sẵn, không tự đặt tên địa điểm).
  - **Module 10–12 (2-Step Auth, Refined Homepage & Software-WebGL-Safe Runtime):** Tách rõ `/` → `/auth` (chọn vai trò với 0 ô nhập liệu) → `/auth/student` & `/auth/teacher` (có nút `Quay lại chọn vai trò`), giữ nguyên `/admin/login` và `/admin/*`; Trang chủ nền Ngọ Môn – Đại Nội Huế + `BrandIdentity` (`Lora` + `Be Vietnam Pro`) + cặp nhân vật 3D sống động (`WelcomeDuo3D`); `threeRuntime.ts` ổn định trên cả GPU và SwiftShader.
- **BACKEND PERSISTENCE & SUPER ADMIN INTEGRATION:** **COMPLETED** (SQLite 16 bảng, toàn bộ `/api/*`, RBAC & CSRF guard được giữ nguyên vẹn).
- **AUDIO ASSETS:** **AUDIO ASSET REQUIRED** (chưa có tệp âm thanh chính thức; im lặng trung thực).
- **VISUAL APPROVAL:** **PENDING** *(chờ chủ sở hữu nghiệm thu trực tiếp).*
- **PHASE 07 – VIETNAM WORLD MAP:** **LOCKED / AWAITING USER APPROVAL.**
- **Ngày cập nhật:** 2026-12-03

## 1. Hạng mục kiểm chứng thực tế

- **Backend Express + SQLite (`server/`):** 16 bảng bền vững, 0 tài khoản kiểm thử tồn dư sau khi hoàn tất xác minh.
- **Unit & API Integration Tests:** `45/45` PASS (`npx --yes tsx --test src/tests/*.test.ts`), gồm `phase061Engine.test.ts` (16 kiểm thử mới cho Phase 06.1), `libraryPassport.test.ts`, `school.test.ts`, `character.test.ts`, `welcome.test.ts`, `serverAuthAdmin.test.ts`, `auth.test.ts`, `routes.test.ts`, `policies.test.ts`, `stores.test.ts`.
- **Static TypeScript & Production Build:** `tsc --noEmit` (0 lỗi), `vite build` PASS.
- **Browser E2E & Visual Verification (Chromium `playwright-cli` tại `1440×900` & `390×844`):** `0` lỗi console, `0` lỗi trang, `0` HTTP >= 400, `0` tràn ngang mobile (`390×844`); đã kiểm chứng trực quan toàn bộ hành trình `/` → `/auth` (0 input) → `/auth/student` → `/student/character` (đổi giới tính + Áo dài Huế + phụ kiện 3D tức thì) → `/student/school` (cinematic + DẤU 5 câu + Cô giáo ngoài sân) → đi bộ liền mạch qua cửa kính trượt vào Sảnh chính → Hành lang `5 GIÁ TRỊ` → Thư viện `GAMMA 1.01` (`/student/library`) → Cô quản thủ trao Hộ chiếu 3D → `PassportReveal` → Bìa & Trang 01–04 (8 ô dấu Huế trống) → tải lại `/student/passport` bền vững. Lưu ý trung thực: chạy trên SwiftShader CPU nên FPS đo được trong thế giới 3D đầy đủ đạt ~8 FPS (dự kiến 60 FPS trên GPU thực tế).

## 2. Phạm vi khóa ngoài giai đoạn hiện tại

- Tuyến `/student/world-map` (`SC-07` — Bản đồ Việt Nam), Bản đồ Huế (`SC-08`), Di sản 5K (`SC-09`), Nhiệm vụ di sản (`SC-10`), Kết quả (`SC-11`), Túi đồ đầy đủ (`SC-12`), Nhật ký (`SC-14`) và Teacher Dashboard (`SC-15`) giữ nguyên placeholder hợp lệ. **Không tự triển khai PHASE 07.**

