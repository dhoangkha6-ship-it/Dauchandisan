# V21_FINAL_STATUS.md — DẤU CHÂN DI SẢN (V21.0 FINAL)

## 1. Modules Modified & Added
- `public/dauchandisan/` (254 real V16.4 visual assets exposed with exact lowercase spaced folders: `00 ban do/`, `01 truong fpt/`, `03 boi canh 8 tram/`, `04 hoc lieu 45 nhiem vu/`, `05 dich vu tham quan/`, `07 phuong tien/`, `08 trang phuc phu kien/`).
- `src/world/FirstPersonCamera2D.ts`: Eye-level 2D First-Person Camera (`viewportLocked: true`, full-segment obstacle blocking, world/camera/screen coordinate separation) + `renderFirstPersonVehicleCabin2D` (passenger window/seatback for FPT Shuttle/Bus/Taxi, handlebars/basket for Bicycle, dragon prow for Dragon Boat).
- `src/world/travel/TravelSceneRenderer.ts`: Wired `renderFirstPersonVehicleCabin2D` for first-person passenger/cyclist travel views.
- `src/world/TravelRouteManager.ts`: Updated HUE-02 waypoints (`Trung tâm Văn hóa Huyền Trân`) and enforced V21.0 §15 HUE-03 drop-off **BEFORE Cửa Ngăn** (`Điểm dừng / gửi xe trước Cửa Ngăn`).
- `src/heritage/stations/HUE_03/components/Hue03HeritageTourHub.tsx`: Enforced mandatory Đại Nội walking order: **Drop-off & Shops (`03A`, `03B` Hats, `03C` Áo dài, `03F` Vending Machine — BEFORE Cửa Ngăn)** → **Axial Walk Through Cửa Ngăn (`03D`)** → **Queue Simulation & Ticket Counter (`03E` — AFTER Cửa Ngăn)** → **Ngọ Môn (`03G`)**.
- `src/world/v21AssetPipeline.ts`: Verified 8-Station & 45-Mission Visual Asset Pipeline mapping every station and mission ID to real files on disk in `public/dauchandisan/`.
- `src/heritage/stations/HUE_03/components/Hue03MissionGames.tsx`: Wired real 3-ring Imperial City map (`/dauchandisan/04 hoc lieu 45 nhiem vu/tram 3/ban-do-dai-noi-hue-05.jpg`) directly into `H03_M01`.
- `src/heritage/shared/engine/ReusableIsometricStationScene.tsx`: Rendered real V16.4 mission visual assets directly inside `FullscreenMissionPlayer` for Stations 4–8.
- `src/tests/v131RealHueJourney.test.ts` & `src/tests/v21_final_invariants.test.ts`: Aligned unified 10-xu bicycle pricing invariant and added V21.0 code-level invariant tests.

## 2. Build & Automated Test Results
- `npm run lint` (`tsc --noEmit`): **PASS** (0 errors)
- `npm run build` (`vite build`): **PASS** (2099 modules, built in 10.07s)
- Automated Test Suites (11 suites — V21.0, V15.3, V15.1, V15.0, V14.0, V13.1, V11.2, V11.1, Phase 20, V9, Welcome): **PASS (37/37 tests, 0 failures)**

## 3. All 45 Mission IDs Mapped to Verified Real Visual Assets (`public/dauchandisan/`)
- **HUE-01 (5)**: `H01_M01` (`riu-da-94.webp`), `H01_M02` (`58Conrang01.jpg`), `H01_M03` (`BeThoVanTrachHoa.jpg`), `H01_M04` (`ditichthanhLoi-TTHue.jpg`), `H01_M05` (`thap-cham-7-19533915.jpg`)
- **HUE-02 (5)**: `H02_M01` (`bando-vuong-quoc-215820-081124-13.jpg`), `H02_M02` (`HuyenTran.jpg`), `H02_M03` (`Quang_Trung_statue_02.jpg`), `H02_M04` (`Chuanguyenphucthai.jpg`), `H02_M05` (`Nui-Ban-02.jpg`)
- **HUE-03 (6)**: `H03_M01` (`ban-do-dai-noi-hue-05.jpg` — interactive 3-ring map), `H03_M02` (`Ngoi-Luu-Ly...png`), `H03_M03` (`du-dinh...jpg`), `H03_M04` (`4454-dien-thai-hoa...jpg`), `H03_M05` (`lau-ngu-phung-hue-4.jpg`), `H03_M06` (`NGO MON HUE 4.jpg`)
- **HUE-04 (5)**: `H04_M01` (`6. NHA LUU NIEM DUONG NO (2).jpg`), `H04_M02` (`Chi_si_Thai_Phien.jpg`), `H04_M03` (`images (1).jpg`), `H04_M04` (`images (2).jpg`), `H04_M05` (`images (10).jpg`)
- **HUE-05 (6)**: `H05_M01`..`H05_M06` (`04 hoc lieu 45 nhiem vu/tram 5/images (1,10,11,12,13,14).jpg`)
- **HUE-06 (6)**: `H06_M01`..`H06_M06` (`04 hoc lieu 45 nhiem vu/tram 6/images (1,10,11,12,13,14).jpg`)
- **HUE-07 (6)**: `H07_M01` (`day-nui-dai-nhat-viet-nam-3.png`), `H07_M02` (`9.1.png`), `H07_M03`..`H07_M06` (`images (1,10,11,12).jpg`)
- **HUE-08 (6)**: `H08_M01`..`H08_M06` (currently uses verified `03 boi canh 8 tram/cong vien thuong bac/...png` because `04 hoc lieu 45 nhiem vu/tram 8/` is missing from commit `8414594`)

## 4. Honest Gaps, Missing Data & Visual QA Status
- **Live Browser Visual QA (`http://localhost:3000/`, `1366×768` desktop & `1024×768` landscape tablet)**: **PASS (with minor HUD polish notes)**
  - Homepage (`1366×768`), Student Registration (`7A1`), Avatar & Library Onboarding, Hue Map → Trạm 03 Transport (`Xe đạp 10 xu`, `Xe FPT 0 xu`), 2D First-Person Cabin Overlay (`Trong xe`), Đại Nội Tour Hub pre-gate/post-gate tab & card ordering (`03A, 03B, 03C, 03F` before `03D Cửa Ngăn` → `03E Quầy vé` → `03G Ngọ Môn`), and fullscreen `H03_M01` (`ban-do-dai-noi-hue-05.jpg` `HTTP 200 OK`, zero broken images, zero overflow at `1024×768`) all verified live with `0` failed network requests (`>= 400`) and `0` app runtime console errors.
  - Observed non-blocking polish items logged for next UI pass: top HUD pill overlap at `1366×768` on `/student/school` and `/student/heritage/HUE-03`; minor `Sơ đồ mô phỏng` minimap overlap over lower-left seat in cabin view; `1920×1080` viewport not separately captured.
- **Missing Repository Assets**: `04 hoc lieu 45 nhiem vu/tram 8/` does not exist in commit `8414594`; ~60 deeply nested files with >260-char paths in `src/dauchandisan/` were skipped by Windows `tar.exe` on pull.
- **Unverified Secondary Routes**: Routes for `HUE-01`, `HUE-04`, `HUE-06`, `HUE-07`, `HUE-08` remain transparently marked as simulated geometry (`routeDistanceKm: null`) until Google Maps links/videos are supplied.
- **Overall Status**: **PASS (with minor HUD polish & missing Tram 8 asset notes)** — all core code, 45-mission visual asset pipeline, FirstPersonCamera2D, Đại Nội walking flow, Economy, Friends, Arena, build, 37/37 automated tests, and live browser Visual QA (`1366×768` & `1024×768`) passed.
