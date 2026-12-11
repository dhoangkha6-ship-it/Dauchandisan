# V21_1_SYNC_STATUS.md — DẤU CHÂN DI SẢN

## 1. Thông tin Repository & Đồng bộ GitHub
- **GitHub Account:** `dhoangkha6-ship-it`
- **Repository:** `dhoangkha6-ship-it/Dauchandisan` (xác minh chứa commit tham chiếu `8414594`)
- **Branch:** `main`
- **Latest Remote Commit:** `f3e8e656af52307f4d3ce521ecf08fa9c5c9ac11` (`V21.0 FINAL: HUE-03 tour flow, 45-mission visual wiring, invariant tests & status report`, 2026-12-10T12:37:54Z)
- **Commit đã đồng bộ vào workspace:** `f3e8e656af52307f4d3ce521ecf08fa9c5c9ac11` (không checkout ngược về `8414594`, không tự động push ngược lên GitHub)
- **Trạng thái `.git` trong workspace AI Studio:** Workspace container ban đầu không gắn sẵn thư mục `.git`; quá trình đồng bộ được thực hiện trực tiếp bằng `git clone --depth=1 --branch main` từ `https://github.com/dhoangkha6-ship-it/Dauchandisan.git` sang thư mục tạm và đồng bộ toàn bộ mã nguồn + tài nguyên sang workspace, giữ nguyên `.env*`, `data/dau-chan-di-san.sqlite`, `node_modules/` và các file hiện có trong `public/assets/aistudio/`.

## 2. Thống kê thay đổi đã đồng bộ
- **Tổng số file từ commit `f3e8e65`:** `1,063` file
- **Số file mới:** `333` file
  - `320` file tài nguyên trong `src/dauchandisan/` (7 thư mục chính xác)
  - `13` file mã nguồn, tài liệu & video mới: `V21_FINAL_STATUS.md`, `V16_5_GITHUB_SYNC_REPORT.md`, `asset-manifest.json`, `src/world/FirstPersonCamera2D.ts`, `src/world/v21AssetPipeline.ts`, `src/world/travel/VehicleNavigationController.ts`, `src/features/social/FriendCenterModal.tsx`, `src/tests/v16_master_patch.test.ts`, `src/tests/v21_final_invariants.test.ts`, cùng 3 file video `.mp4` và 1 file đính kèm trong `public/assets/aistudio/`.
- **Số file cập nhật:** `23` file (`bun.lock`, `server.ts`, `vite.config.ts`, `server/arenaRoutes.ts`, `server/socialRoutes.ts`, `ChibiSprite2D.tsx`, `HeritageArenaPage.tsx`, `HueIllustratedMap2D.tsx`, `SocialAndPresenceOverlay.tsx`, `ReusableIsometricStationScene.tsx`, `Hue03HeritageTourHub.tsx`, `Hue03MissionGames.tsx`, `Hue03StationScene.tsx`, `StudentLayout.tsx`, `TravelRouteManager.ts`, `HueStreetTransitScene.tsx`, `drawVehicle2D.ts`, `RouteRegistry.ts`, `TravelController.ts`, `TravelHUD.tsx`, `TravelSceneRenderer.ts`, `travelTypes.ts`, `v131RealHueJourney.test.ts`).
- **Xung đột (Conflicts):** `0` xung đột (`0` file cục bộ ngoài `public/assets/aistudio/` bị ghi đè ngoài ý muốn; `package.json` khớp 100%, không reset database, không ghi đè `.env`).

## 3. Tài nguyên đã nhận & Xác minh đường dẫn tĩnh (`/dauchandisan`)
Toàn bộ 7 thư mục gốc được giữ nguyên tên chính xác (kể cả khoảng trắng và thư mục con) tại `src/dauchandisan/` và được `server.ts` phục vụ trực tiếp tại `/dauchandisan` (đã xác minh HTTP `200 OK` trên tất cả 7 thư mục):

| Thư mục (`src/dauchandisan/`) | Số file | Thư mục con | HTTP `/dauchandisan/...` |
|---|---:|---|---|
| `00 ban do/` | 12 | `ban do fpt`, `ban do hue`, `ban do lich su`, `ban do viet nam`, `so do fpt hue` | `200 OK` |
| `01 truong fpt/` | 10 | *(trực tiếp)* | `200 OK` |
| `03 boi canh 8 tram/` | 119 | `bao tang ho chi minh`, `ben thuyen toa kham`, `cong vien thuong bac`, `dai noi hue`, `ru cha tam giang`, `thap phu dien`, `tranh lang sinh`, `trung tam van hoa huyen tran` | `200 OK` |
| `04 hoc lieu 45 nhiem vu/` | 137 | `tram 1` .. `tram 7` | `200 OK` |
| `05 dich vu tham quan/` | 25 | `cua hang ao dai`, `cua hang non la`, `may ban nuoc`, `quay ban ve` | `200 OK` |
| `07 phuong tien/` | 7 | *(trực tiếp)* | `200 OK` |
| `08 trang phuc phu kien/` | 10 | *(trực tiếp)* | `200 OK` |

- **Video bổ sung trong `public/assets/aistudio/`:** 3 file `.mp4` (`1796797892038_...fb71c5f6.mp4`, `1796826737159_...b9680d13.mp4`, `Generating_3D_school_walkthrough_d9a48636_1080p_5ffe90a7.mp4`).

## 4. File / Tài nguyên còn thiếu từ Repository gốc
- `src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 8/`: **Không tồn tại** trong commit `f3e8e65` (và `8414594`) trên GitHub; `v21AssetPipeline.ts` đang dùng ảnh thực xác minh ở `03 boi canh 8 tram/cong vien thuong bac/` cho 6 nhiệm vụ của `HUE-08`.
- `HUE-01`, `HUE-04`, `HUE-06`, `HUE-07`, `HUE-08`: Lộ trình di chuyển vẫn đánh dấu dạng hình học mô phỏng (`routeDistanceKm: null`) như trong phiên bản V21.0 gốc.

## 5. Kết quả Build & Kiểm thử tự động
- **Dependencies (`package.json` & `bun.lock`):** `package.json` giữ nguyên 100%, không thiếu gói phụ thuộc; không chỉnh sửa phiên bản dependency.
- **TypeScript Lint (`npm run lint` / `tsc --noEmit`):** **PASS** (0 lỗi).
- **Production Build (`npm run build` / `vite build`):** **PASS** (biên dịch thành công và sao chép `src/dauchandisan` sang `dist/`).
- **Automated Test Suites (`npx --yes tsx --test`):** **PASS 12/12 tests (0 failures)** trên 5 bộ kiểm thử:
  - `src/tests/v21_final_invariants.test.ts` (3/3 PASS — `FirstPersonCamera2D`, ánh xạ 8 trạm & 45 nhiệm vụ khớp file thật trên ổ đĩa, luồng Đại Nội trước/sau Cửa Ngăn & giá vé xe đạp 10 xu)
  - `src/tests/v16_master_patch.test.ts` (3/3 PASS — `VehicleNavigationController` 0 va chạm OBB, Friend Center + 1v1 Duel E2E, Teacher Tournament + Cross-Grade)
  - `src/tests/v131RealHueJourney.test.ts` (3/3 PASS — Tuyến FPT → HUE-03 qua Cầu Phú Xuân & Cửa Ngăn, 9 cảnh di chuyển, khóa trừ xu 1 lần)
  - `src/tests/v15_0_standardization.test.ts` (2/2 PASS — NavigationGuidance, Economy & Cross-Grade E2E)
  - `src/tests/v15_1_hue03_tour.test.ts` (1/1 PASS — HUE-03 Nón lá, 7 Áo dài, Vé miễn phí, Máy bán nước & lưu bền vững)

## 6. Kết quả xác minh Preview (`http://localhost:3000`)
- **API Health (`/api/health`):** **PASS** (`{"ok":true,"service":"dau-chan-di-san-api"}`).
- **Tài nguyên tĩnh `/dauchandisan/*` (7 thư mục):** **PASS** (HTTP `200 OK`).
- **Trang chủ V21 (`http://localhost:3000/`, 1440×900 headless Chromium):** **PASS** — hiển thị giao diện trang chủ mới trọn vẹn, `0` ảnh lỗi (`brokenImages: []`), `0` lỗi runtime của ứng dụng (chỉ có log WebSocket HMR tắt theo cấu hình AI Studio).
- **Trạng thái kiểm tra chi tiết từng hạng mục V21:**
  - Giao diện trang chủ mới: **VERIFIED IN PREVIEW**
  - Đồ họa 2D First-Person & Camera ngang tầm mắt (`FirstPersonCamera2D.ts`, `TravelSceneRenderer.ts`): **VERIFIED BY CODE + UNIT TESTS** · Interactive Preview: **NOT_TESTED** (CSDL hiện tại chưa tạo tài khoản học sinh để tránh tự ý thêm/xóa dữ liệu người dùng)
  - Không gian trường và thư viện: **SYNCED** · Interactive Preview: **NOT_TESTED**
  - Hệ thống di chuyển, phương tiện góc nhìn thứ nhất & dừng xe trước Cửa Ngăn: **VERIFIED BY CODE + UNIT TESTS (`v131`, `v16`, `v21`)** · Interactive Preview: **NOT_TESTED**
  - Phố dịch vụ trước Cửa Ngăn (`03A, 03B, 03C, 03F`) & khu xếp hàng mua vé sau Cửa Ngăn (`03D → 03E → 03G`): **VERIFIED BY CODE + E2E TESTS (`v15_1`, `v21`)** · Interactive Preview: **NOT_TESTED**
  - Môi trường 8 trạm, học liệu thực tế trong 45 nhiệm vụ & MissionStage tương tác: **VERIFIED BY CODE + ASSET INVARIANT TESTS (`v21`)** · Interactive Preview: **NOT_TESTED**
  - Xu & túi đồ, Kết bạn, Thi đấu & Quản lí giáo viên: **VERIFIED BY E2E API TESTS (`v15_0`, `v15_1`, `v16`)** · Interactive Preview: **NOT_TESTED**

## 7. Các vấn đề cần xử lí tiếp theo (nếu cần)
1. Bổ sung thư mục học liệu thực tế `src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 8/` lên GitHub nếu muốn thay thế ảnh fallback từ `cong vien thuong bac/` cho 6 nhiệm vụ của `HUE-08`.
2. Đăng nhập bằng tài khoản học sinh và giáo viên trên Preview để kiểm tra tương tác trực tiếp các màn hình sau đăng nhập (Sảnh trường, Chuyến đi góc nhìn thứ nhất, Phố dịch vụ trước Cửa Ngăn, Quầy vé sau Cửa Ngăn, MissionStage, Kết bạn/Đấu trường và Bảng giáo viên).
3. Trong môi trường AI Studio Preview, việc gắn lại kết nối Git UI ("Pull changes" / "Push changes") cần thực hiện trực tiếp từ giao diện GitHub của AI Studio vì workspace container không lưu sẵn thông tin xác thực GitHub cá nhân.
