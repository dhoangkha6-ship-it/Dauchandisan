# REPOSITORY_RECOVERY_REPORT.md — V26.01-FIX

## 1. Nguyên nhân gốc của lỗi trên GitHub `main` (`18fd6987`)
Kiểm tra trực tiếp bản snapshot tải từ `dhoangkha6-ship-it/Dauchandisan` (`main` @ `18fd6987c08e3d584ad08c6e0d537166822316d5`) phát hiện **5 nguyên nhân gốc** khiến việc import, build hoặc khởi chạy thất bại:
1. **Thiếu 12 export trong 3 module lõi** sau 2 commit `00f53a9b` (V24) và `18fd6987` (V19 3D) khiến `tsc --noEmit` báo **24 lỗi TypeScript** và `vite build` thất bại với **5 lỗi `[MISSING_EXPORT]`**:
   - `src/world/v21AssetPipeline.ts` thiếu `V21FirstPersonViewpoint`, `V21_SCHOOL_FLOORPLAN_URL`, `V21_FPT_SCHOOL_VIEWPOINTS`, `V21_DAI_NOI_SERVICE_PHOTOS`, `V21_STATION_VIEWPOINTS`, `getStationViewpoints`.
   - `src/world/FirstPersonCamera2D.ts` thiếu `FirstPersonHandItem`, `computePanoramaOffset`, `setPose`, `setBobEnabled`, `moveLocal`, `decayBob`, và trường `forwardDist` trong `projectWorldPoint`.
   - `src/world/travel/TravelSceneRenderer.ts` thiếu `computePerspectiveRoadProjection`.
2. **Import tĩnh tệp có dấu tiếng Việt gây lỗi đa hệ điều hành**: `src/world/assets/v19MissionAssets.ts` import tĩnh `../../dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/Bản_đồ_Kinh_thành_Huế.jpg`, gây lỗi không tìm thấy tệp trên Windows/tarball UTF-8 NFC-NFD.
3. **Thiếu `package-lock.json` trên GitHub `main`** (chỉ có `bun.lock`) dù dự án chạy trên Node.js/npm.
4. **Cấu hình runtime trong `package.json` chưa chuẩn đa nền tảng**: `"start": "node server.ts"` lỗi trên Node `< 23.6`, `tsx` nằm trong `devDependencies` thay vì `dependencies`, và chưa khai báo `"engines": { "node": ">=22.13.0" }` cho `node:sqlite`.
5. **Dung lượng kho chứa lớn (~385 MB uncompressed / 390.9 MB tarball)** do chứa ảnh gốc `src/dauchandisan/` (180 MB) và video/ảnh tại `public/assets/aistudio/` (138 MB, gồm 3 video MP4 từ 12.5–21.8 MB và 5 tệp `Paste_December_10__2026_*`). Không tự ý xóa tài nguyên gốc theo quy tắc bảo toàn.

## 2. Tệp đã sửa / bổ sung (nhánh `v26-repository-recovery`)
- `src/world/FirstPersonCamera2D.ts` — Bổ sung `FirstPersonHandItem`, `computePanoramaOffset`, `setPose`, `setBobEnabled`, `moveLocal`, `decayBob`, `forwardDist`.
- `src/world/v21AssetPipeline.ts` — Bổ sung `V21FirstPersonViewpoint`, `V21_SCHOOL_FLOORPLAN_URL`, `V21_FPT_SCHOOL_VIEWPOINTS`, `V21_DAI_NOI_SERVICE_PHOTOS`, `V21_STATION_VIEWPOINTS`, `getStationViewpoints`.
- `src/world/travel/TravelSceneRenderer.ts` — Bổ sung `computePerspectiveRoadProjection`.
- `src/world/assets/v19MissionAssets.ts` — Đổi import tĩnh sang tệp thuần ASCII `ban-do-dai-noi-hue-05.jpg`.
- `package.json` — Thêm `"engines": { "node": ">=22.13.0" }`, chuyển `tsx` sang `dependencies`, đổi `"start": "tsx server.ts"`.
- `.env.example` — Bổ sung đầy đủ `PORT`, `HOST`, `NODE_ENV`, `APP_BASE_URL`, `DATABASE_PATH` với giá trị mẫu an toàn.
- `README.md` — Cập nhật hướng dẫn import, cài đặt, build, khởi chạy và lưu ý tương thích đa nền tảng.
- `REPOSITORY_RECOVERY_REPORT.md` — Báo cáo phục hồi này.

## 3. Dependency & Lỗi Import (Trước → Sau)
- **Dependency**: Không nâng cấp hàng loạt, không dùng `--force` hay `--legacy-peer-deps`. Chỉ chuyển `tsx` sang `dependencies` và bổ sung `engines.node >= 22.13.0`.
- **Lỗi import tĩnh**: `1` lỗi (`v19MissionAssets.ts`) → **`0` lỗi**.
- **Lỗi case-sensitivity / merge conflict / LFS pointer / JSON lỗi / đường dẫn cá nhân**: **`0` lỗi**.
- **Lỗi TypeScript (`tsc --noEmit`)**: `24` lỗi → **`0` lỗi**.
- **Lỗi Vite/Rolldown build**: `5` lỗi `[MISSING_EXPORT]` → **`0` lỗi**.

## 4. Số lượng Asset tìm thấy
- Tổng số tệp trong snapshot `main`: **1,100 tệp** (~384.82 MB).
- Thư mục chính thức `src/dauchandisan/` (đủ 7 thư mục `00 ban do/` .. `08 trang phuc phu kien/`): **320 tệp** (~180.09 MB), không có LFS pointer.

## 5. Kết quả kiểm thử thực tế (trên bản snapshot sạch độc lập từ GitHub `main`)
| Hạng mục | Trạng thái | Chi tiết thực tế |
|---|---|---|
| Cài đặt dependency sạch (`npm install`) | **PASS** | 195 packages, 0 lỗi (Node v26.14.0, npm 11.21.3) |
| Đồng bộ lockfile (`npm install --package-lock-only`) | **PASS** | 0 drift với `package.json` |
| Typecheck (`npm run lint` / `tsc --noEmit`) | **PASS** | 0 lỗi |
| Production build (`npm run build` / `vite build`) | **PASS** | 2,100 modules, hoàn tất trong 3.10s, xuất `dist/` + `dist/dauchandisan/` |
| Khởi chạy Production Server (`NODE_ENV=production npm run start`) | **PASS** | `http://127.0.0.1:3199/` trả `HTTP 200`, ảnh `/dauchandisan/.../ban-do-dai-noi-hue-05.jpg` trả `HTTP 200` (265,292 bytes) |
| Kiểm thử E2E HTTP + SQLite (5 bộ: Phase 20, V11.1, V15.0, V15.1, V9) | **PASS** | **14/14 tests PASS** |
| Kiểm thử đơn vị & bất biến (9 bộ: V24, V23, V21, V19, V15.3, V14, V13.1, V11.2, Welcome) | **PARTIAL** | **35/39 tests PASS**, 4 lỗi có sẵn từ `main` (xem mục 7) |
| Kiểm duyệt trình duyệt trên snapshot sạch | **NOT_TESTED** | Đã kiểm duyệt trực quan trên V21.0 trước đó; chưa mở trình duyệt riêng cho snapshot `18fd6987` |

## 6. Trạng thái đồng bộ GitHub
- **Base commit**: `18fd6987c08e3d584ad08c6e0d537166822316d5` (`main`)
- **Branch đã push**: `v26-repository-recovery` (không force push, không ghi đè `main`)
- **Commit message**: `V26.01-FIX - Repair repository integrity, imports and build configuration`
- **Trạng thái đồng bộ**: **PASS** (đã đồng bộ lên nhánh `v26-repository-recovery`, sẵn sàng tạo Pull Request / merge vào `main` sau khi người dùng xác nhận).

## 7. Những vấn đề còn tồn tại (báo cáo trung thực)
1. **4 bài test hồi quy cũ lỗi trên Windows tarball của `main`**:
   - `v19_first_person_game.test.ts` & `v24_game_engine.test.ts`: thất bại khi giải nén tarball trên Windows do tên tệp tiếng Việt có dấu bị `tar.exe` giải mã lệch bảng mã (chạy trên `git clone` chuẩn UTF-8/Linux sẽ khớp tên tệp).
   - `v14_world_reconstruction.test.ts`: thiếu tệp `public/assets/verified/hue_nga_sau_hung_vuong_real.jpg` chưa từng được đẩy lên `main`.
   - `v11_2_gameplay.test.ts`: assertion tĩnh cũ của V11.2.1 không còn khớp sau khi commit `18fd6987` chuyển `Hue03StationScene.tsx` sang V19.
2. **Dung lượng kho chứa (~385 MB)** và sự tồn tại song song của `bun.lock`: nếu nền tảng đích giới hạn dung lượng import hoặc tự nhận nhầm `bun.lock`, nên cân nhắc dọn các video MP4 lớn và tệp `Paste_December_10__2026_*` trong một đợt riêng sau khi người dùng xác nhận.

## 8. Ma trận nền tảng
- **Đã kiểm thử thực tế**: Windows + Node.js v26.14.0 (`npm 11.21.3`), Google Antigravity workspace sạch độc lập.
- **Chưa kiểm thử thực tế (NOT_TESTED)**: Linux container, VS Code local, Google AI Studio importer, các nền tảng cloud hosting (Render/Railway/Fly.io).
