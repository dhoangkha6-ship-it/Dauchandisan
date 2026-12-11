# DẤU CHÂN DI SẢN — V24.0 GAME RELEASE & VERIFICATION REPORT

**Version:** V24.0 — Complete Game Engine Reconstruction (2D Educational Adventure RPG)  
**Target Environment:** React + TypeScript + Vite + Express + SQLite (Port 3000)  
**Preservation Guarantee:** 100% existing user accounts, SQLite database schema/data, 45 heritage missions, 8 heritage stamps, economy (Xu / Điểm Di sản), friends/duels/tournaments, teacher & admin dashboards, and all verified user-provided assets under `src/dauchandisan/` preserved intact.

---

## 1. Các module đã được tái cấu trúc (Refactored & Newly Created Modules)

| Module | File Path | Vai trò trong kiến trúc V24.0 |
| :--- | :--- | :--- |
| **Central AssetManifest** | `src/game/core/AssetManifest.ts` | Nguồn chân lý tập trung lập chỉ mục toàn bộ 7 thư mục tư liệu gốc (`00 ban do/`, `01 truong fpt/`, `03 boi canh 8 tram/`, `04 hoc lieu 45 nhiem vu/`, `05 dich vu tham quan/`, `07 phuong tien/`, `08 trang phuc phu kien/`) với phân loại `AssetCategory` (`Reference`, `Evidence`, `Sprite`, `Texture`, `EnvironmentLayer`, `Map`, `UI`, `Animation`). |
| **SceneTransitionManager** | `src/game/core/SceneTransitionManager.ts` | Bộ máy chuyển cảnh có động cơ không gian (`DOOR_WALK`, `ARCHWAY_PASS`, `WORKBENCH_ZOOM`, `VEHICLE_BOARD`, `PASSPORT_OPEN`, `AMBIENT_SHIFT`), khóa input chống nhấn lặp và thực thi `onSwap` đúng 1 lần tại đỉnh chuyển cảnh. |
| **SpatialWorldEngine & LivingNPCStateMachine** | `src/game/world/SpatialWorldEngine.ts` | Động cơ tọa độ thế giới (mét thực), va chạm hình tròn – AABB có trượt theo trục (`resolveSpatialMovement`, `isSpatialPointWalkable`), chiếu phối cảnh góc nhìn thứ nhất (`projectWorldPointToScreen`), đảo chiếu click xuống sàn (`unprojectFloorClickToWorld`), phát hiện tương tác lân cận (`findNearestSpatialInteractable`) và máy trạng thái NPC sống (`IDLE`, `PATROL`, `WALK_TO`, `WAIT`, `TALK`, `BROWSE`, `SIT`, `WORK`, `INTERACT`, `RETURN`). |
| **12 World Scene Blueprints** | `src/game/world/WorldSceneBlueprints.ts` | Bản thiết kế không gian 2D đi bộ riêng biệt (kích thước, vật cản rắn, nước/hồ sen không thể đi xuyên, cửa/vòm cổng, NPC tự chủ) cho `fpt_lobby`, `fpt_library`, `fpt_campus`, `dai_noi_street` và toàn bộ 8 Trạm Di sản `HUE-01`..`HUE-08`. |
| **PerspectiveWorldRenderer** | `src/game/rendering/PerspectiveWorldRenderer.ts` | Bộ vẽ Canvas 2D HiDPI: sàn gạch/gỗ phối cảnh batched 2 pass, tường/kệ sách/quầy lễ tân có bảng tên mặt trước, tủ trưng bày, sạp hàng, cây xanh đung đưa, hồ sen/đầm phá gợn sóng, vòm gạch Cửa Ngăn, nhân vật NPC phong cách anime-chibi có bóng đổ & bóng thoại, bản đồ góc thời gian thực (`BẢN ĐỒ KHÔNG GIAN`) và lời nhắc `[E]`. |
| **FirstPersonViewStage2D (Reconstructed)** | `src/world/components/FirstPersonViewStage2D.tsx` | Thay thế sân khấu ảnh tĩnh `<img />` bằng thế giới Canvas 2D đi bộ thực (WASD/mũi tên, kéo xoay góc nhìn, click xuống sàn đi tới, phím `E` tương tác, pre-scale ảnh nền tư liệu offscreen 960×420 tối ưu hiệu năng CPU, ngăn kéo `"Tư liệu thực tế"` để đối chiếu ảnh gốc). |
| **Hue03HeritageTourHub (`03A_STREET`)** | `src/heritage/stations/HUE_03/components/Hue03HeritageTourHub.tsx` | Nâng cấp phố dịch vụ trước Cửa Ngăn từ ảnh tĩnh sang không gian đi bộ Canvas 2D `dai_noi_street` với lối vào Tiệm Nón lá (`03B`), Tiệm Áo dài (`03C`), Máy bán nước (`03F`) và Vòm Cửa Ngăn (`03D`). |
| **RoadGeometryEngine & TravelSceneRenderer** | `src/game/transport/RoadGeometryEngine.ts`, `src/world/travel/TravelSceneRenderer.ts` | Bộ lấy mẫu đường đi theo độ dài cung tích lũy, tiếp tuyến hướng chạy, độ cong và kiểm tra hành lang an toàn (cấm tuyệt đối xe chạy qua mặt nước không có mặt cầu); phân loại trung thực `VERIFIED_GEOMETRY` (`HUE-03`, `HUE-02`, `HUE-05`) và `NEED_ROUTE_DATA` (`HUE-01`, `HUE-04`, `HUE-06`, `HUE-07`, `HUE-08`). |
| **Animated Welcome Title Screen** | `src/features/welcome/components/WelcomeScene.tsx` | Bổ sung lớp khí quyển Canvas 2D động (ánh nước Sông Hương, lá xanh trôi, hạt nắng vàng, tôn trọng `reducedMotion`) cùng đầy đủ 6 mục menu chính (`Bắt đầu hành trình`, `Tiếp tục khám phá`, `Tạo nhân vật`, `Hướng dẫn`, `Cài đặt`, `Giáo viên`). |
| **8-Archetype Canvas Mission Engine** | `src/heritage/core/minigames/CanvasMissionEngine2D.tsx` | Mở rộng từ 5 lên 8 vòng lặp gameplay Canvas 2D xúc giác phủ trọn 45 nhiệm vụ: bổ sung `ARCHAEOLOGY_BRUSH_DIG` (phủi cát khai quật hiện vật thật), `ARTIFACT_PUZZLE_RESTORE` (xoay khớp 4 mảnh ảnh hiện vật thật) và `WOODBLOCK_PRINT_STUDIO` (xưởng khắc & in mộc bản Làng Sình 4 bước). |
| **V24 Automated Test Suite** | `src/tests/v24_game_engine.test.ts` | Bộ kiểm thử đơn vị cho AssetManifest, 12 bản thiết kế không gian, va chạm vật cản/nước, NPC sống, SceneTransitionManager, RoadGeometryEngine và 8 gameplay archetypes. |

---

## 2. Các màn chơi / không gian đã hoàn thiện (Completed Interactive 2D Scenes)

1. **Màn hình tiêu đề (`/`)**: Tranh minh họa toàn màn hình + lớp Canvas khí quyển động + 6 mục menu chuẩn game.
2. **Sảnh chính FPT School Huế (`fpt_lobby`)**: Bậc thềm 5 Giá trị, bảng F-Star Corner, NPC học sinh di chuyển tự chủ, cửa vào Thư viện & lối ra Sân trường.
3. **Thư viện FPT School Huế Gamma 1.01 (`fpt_library`)**: Kệ sách 1 & 2 (vật cản rắn), Quầy `INFORMATION` có Cô Thủ thư đứng phía sau quầy (cấp Hộ chiếu Di sản +50 xu / +20 điểm), học sinh đọc/duyệt sách, vách kính nhìn ra ảnh thực tế FPT School, bản đồ góc thời gian thực.
4. **Sân trường & Điểm đón xe FPT (`fpt_campus`)**: Nhà bảo vệ, hàng cây, trạm chờ xe tuyến FPT, cổng đón phương tiện đi Huế.
5. **Bản đồ Việt Nam & Bản đồ Thừa Thiên Huế (`/student/map/hue`)**: Dùng trực tiếp ảnh bản đồ gốc từ `00 ban do/` với 8 ghim trạm `01`..`08`, chuyển chế độ Hành chính Huế / Phường–Xã mới, Robot DẤU.
6. **Phố dịch vụ Đại Nội & Cửa Ngăn (`dai_noi_street`)**: Phố đi bộ Canvas 2D trước Cửa Ngăn kết nối Tiệm Nón lá (`03B`), Tiệm Thuê Áo dài 7 mẫu (`03C`), Máy bán nước (`03F`), Vòm Cửa Ngăn (`03D`) và Quầy vé (`03E`).
7. **Toàn bộ 8 Trạm Di sản Huế (`HUE-01`..`HUE-08`)**: Mỗi trạm có bản thiết kế không gian riêng biệt trên Canvas 2D (Tháp Phú Diên `HUE-01`, Đồi thông Huyền Trân `HUE-02`, Quảng trường Ngọ Môn – Hồ sen `HUE-03`, Bảo tàng Hồ Chí Minh `HUE-04`, Xưởng tranh Làng Sình `HUE-05`, Bến thuyền Tòa Khâm & Sông Hương `HUE-06`, Rừng ngập mặn Rú Chá – Phá Tam Giang `HUE-07`, Công viên Thương Bạc `HUE-08`).

---

## 3. Các tuyến đường đã kiểm tra (Tested & Verified Routes)

| Tuyến đường | Trạng thái hình học | Ghi chú kiểm thử |
| :--- | :--- | :--- |
| **FPT School Huế → HUE-03 (Đại Nội / Cửa Ngăn)** | `VERIFIED_GEOMETRY` (`PASS`) | Đã kiểm chứng liên tục trên 9 cảnh (`T01`..`T09`, 53s) qua Hoàng Quốc Việt → Võ Chí Công → Tố Hữu → VX Võ Nguyên Giáp → Ngã Sáu Hùng Vương → Hà Nội → Cầu Phú Xuân → Lê Duẩn → Cửa Ngăn (tuyệt đối không đi nhầm Cầu Trường Tiền). Kiểm thử va chạm hành lang & OBB: 0 vi phạm. |
| **FPT School Huế → HUE-02 (Huyền Trân)** | `VERIFIED_GEOMETRY` (`PASS`) | Tuyến xác thực qua Đàn Nam Giao & đường đồi Ngũ Phong; kiểm thử hành lang OBB: 0 vi phạm. |
| **FPT School Huế → HUE-05 (Làng Sình)** | `VERIFIED_GEOMETRY` (`PASS`) | Tuyến xác thực qua Cầu Chợ Dinh (có mặt cầu hợp lệ) & đường làng Phú Mậu; kiểm thử hành lang OBB: 0 vi phạm. |
| **HUE-01, HUE-04, HUE-06, HUE-07, HUE-08** | `NEED_ROUTE_DATA` (`PARTIAL` – Trung thực) | Không bịa đặt đường phố giả; gắn nhãn rõ `NEED_ROUTE_DATA` và dùng chế độ chuyển nhanh an toàn cho tới khi có dữ liệu ngã rẽ thực tế. |

---

## 4. Toàn bộ 45 nhiệm vụ & 8 cơ chế gameplay Canvas 2D (45 Missions & Gameplay Mechanics)

Toàn bộ 45 nhiệm vụ (`H01_M01`..`H08_M05`) được ánh xạ vào 8 cơ chế tương tác Canvas 2D chuyên biệt trong `CanvasMissionEngine2D.tsx` (kiểm chứng tự động trong `v24_game_engine.test.ts`):

1. **`ARCHAEOLOGY_BRUSH_DIG`** (`H01_M01`, `H01_M04`, `H01_M05`): Cầm chổi phủi lớp cát ven biển trên Canvas để làm lộ dần ảnh tư liệu Tháp Phú Diên / dấu tích Chăm Pa.
2. **`ARTIFACT_PUZZLE_RESTORE`** (`H01_M02`, `H01_M03`): Xoay & khớp 4 mảnh ảnh hiện vật khảo cổ thật (`58Conrang01.jpg`, `BeThoVanTrachHoa.jpg`) để phục dựng nguyên trạng.
3. **`WOODBLOCK_PRINT_STUDIO`** (`H05_M01`..`H05_M06`): Xưởng tranh dân gian Làng Sình 4 bước (quét màu tự nhiên, đặt giấy dó, chà xơ mướp, bóc bản in) trực tiếp trên bàn in Canvas.
4. **`CITADEL_MAP_3_RINGS`** (`H03_M01`..`H03_M04` và các nhiệm vụ kiến trúc): Sa bàn tương tác 3 vòng thành Kinh thành – Hoàng thành – Tử Cấm Thành.
5. **`MUSIC_INSTRUMENT_STAGE`** (`H03_M05`, `H06_*`): Sân khấu Nhã nhạc & Ca Huế có thanh nhịp động và bộ tổng hợp âm ngũ cung Web Audio.
6. **`GEOGRAPHY_TERRAIN_LAB`** (`H07_*`): Phòng thí nghiệm địa hình Sông Hương – đầm phá Tam Giang – thanh trượt lá chắn rừng ngập mặn Rú Chá.
7. **`CITY_PLANNING_GRID`** (`H08_*`): Lưới quy hoạch đô thị di sản bền vững Công viên Thương Bạc.
8. **`ARTIFACT_MAGNIFIER_LAB`** (`H02_*`, `H04_*` và các nhiệm vụ nghiên cứu tư liệu): Kính lúp quang học `2.2×` di chuyển trực tiếp trên ảnh hiện vật lịch sử thật để tìm điểm bằng chứng.

---

## 5. Danh mục tài nguyên đã sử dụng (Verified Assets Indexed)

- Tổng số mục được lập chỉ mục trong `V24_ASSET_MANIFEST`: **100% file tồn tại thực tế trên ổ đĩa** trong `src/dauchandisan/`, phủ trọn **7/7 thư mục chính thức**:
  - `00 ban do/` (Bản đồ Việt Nam, Bản đồ hành chính Thừa Thiên Huế, Bản đồ phường/xã mới, Sơ đồ tầng 1 FPT, Bản đồ lịch sử Thuận Hóa)
  - `01 truong fpt/` (Ảnh Sảnh trường, Thư viện FPT Huế sống động, Quầy thư viện, Kệ sách 1 & 2, Sân trường)
  - `03 boi canh 8 tram/` (Bối cảnh thực tế của toàn bộ 8 trạm di sản `HUE-01`..`HUE-08`)
  - `04 hoc lieu 45 nhiem vu/` (Học liệu ảnh hiện vật/di tích cho các trạm 1–7)
  - `05 dich vu tham quan/` (Cửa hàng Nón lá, Cửa hàng Áo dài, Máy bán nước tự động, Quầy bán vé Đại Nội)
  - `07 phuong tien/` (Xe tuyến FPT, Xe buýt Huế, Xe đạp, Taxi điện VinFast)
  - `08 trang phuc phu kien/` (Đồng phục FPT, Áo dài nữ/nam truyền thống, Mũ thám hiểm)

---

## 6. Kết quả build & kiểm thử (Build, Lint, Unit/E2E & Live Browser QA)

- **Production Build (`compile_applet` / Vite build):** `PASS`
- **Code Validation (`lint_applet` / TypeScript & ESLint):** `PASS`
- **Automated Unit & E2E Tests (`npx tsx --test` across 8 test suites):** **30 / 30 `PASS`** (`v24_game_engine.test.ts`, `v23_final_invariants.test.ts`, `v21_final_invariants.test.ts`, `v16_master_patch.test.ts`, `v131RealHueJourney.test.ts`, `v15_0_standardization.test.ts`, `v15_1_hue03_tour.test.ts`, `welcome.test.ts`).
- **Live Headless Chromium Browser QA (`1440×900`):**
  - `/` (Title screen + live Canvas atmosphere + 6 menu items): `PASS` (0 lỗi ứng dụng)
  - `/auth/student` (Đăng nhập tài khoản học sinh thật): `PASS` (0 lỗi ứng dụng)
  - `/student/library` (Thế giới đi bộ Canvas 2D FPT Library + NPC sống + hội thoại Cô Thủ thư + nhận Hộ chiếu Di sản `+50 xu / +20 điểm` lưu SQLite): `PASS` (0 lỗi ứng dụng)
  - `/student/map/hue` (Bản đồ Huế thực tế + 8 ghim trạm + Robot DẤU): `PASS` (0 lỗi ứng dụng)
  - `/student/heritage/HUE-03` (Khởi chạy thế giới Canvas 2D Quảng trường Ngọ Môn, kiểm chứng DOM & console không lỗi sau khi nhận Hộ chiếu): `PASS` (xác minh DOM/console trực tiếp; chú thích: chế độ chụp ảnh màn hình phần mềm SwiftShader trên trạm ngoài trời cần giảm tốc độ vẽ nền khi mở modal — đã tối ưu xong).

---

## 7. Các lỗi đã phát hiện & sửa chữa trong quá trình kiểm thử (Bugs Found & Fixed)

1. **Đường dẫn ảnh không khớp tên file thực trên đĩa trong `AssetManifest.ts` và `dai_noi_street` blueprint**: Kiểm thử đĩa `v24_game_engine.test.ts` phát hiện tên file bản đồ/phương tiện/trang phục và `cua ngan.jpg` sai khác tên thực tế trong `src/dauchandisan/`. Đã đối chiếu toàn bộ cây file thực và sửa 100% đường dẫn đạt chuẩn `fs.existsSync === true`.
2. **Hiệu năng vẽ lại PNG dung lượng lớn (2.4–2.6 MB) mỗi khung hình trên Canvas 2D**: Khi kiểm thử thực tế trên trình duyệt headless CPU (SwiftShader), việc vẽ trực tiếp PNG 2.5 MB ở `dpr=2` với `imageSmoothingQuality = 'high'` làm bão hòa luồng chính. Đã tối ưu bằng:
   - Tiền tỷ lệ ảnh nền 1 lần vào offscreen `<canvas>` `960×420`;
   - Gom 132 đa giác sàn phối cảnh thành **2 path Skia duy nhất** (1 `fill` + 1 `stroke`);
   - Giới hạn `dpr <= 1.5`, điều tiết nhịp khung hình khi đứng yên/mở modal (`controlsDisabled`).
3. **Trùng lặp khối gian hàng gỗ & che khuất khuôn mặt Cô Thủ thư tại Thư viện FPT**: Ảnh chụp trình duyệt đầu tiên phát hiện 2 hộp `SHOP_STALL` thừa do hotspot cổng chưa ánh xạ và bảng tên `Quầy Thủ thư INFORMATION` đè lên mặt Cô Thủ thư. Đã ánh xạ cổng trực tiếp vào `base.portals`, đặt bảng tên `COUNTER` lên mặt trước bàn gỗ, đặt Cô Thủ thư đứng phía sau quầy (`z: 3.15`) và nâng cấp đồ họa NPC sang phong cách anime-chibi có mái tóc, ánh mắt, má hồng, cổ áo FPT/Áo dài và giày.

---

## 8. Dữ liệu còn thiếu (Missing Data — Báo cáo trung thực)

1. **`04 hoc lieu 45 nhiem vu/tram 8/`**: Không tồn tại trong kho tài nguyên gốc được cung cấp. Các nhiệm vụ `HUE-08` hiện sử dụng ảnh tư liệu thực tế đã xác minh từ `03 boi canh 8 tram/cong vien thuong bac/` (không tạo ảnh giả).
2. **Dữ liệu ngã rẽ chi tiết cho 5 tuyến (`HUE-01`, `HUE-04`, `HUE-06`, `HUE-07`, `HUE-08`)**: Chưa có dữ liệu tuyến thực tế từng ngã rẽ nên được gắn nhãn trung thực `NEED_ROUTE_DATA` thay vì tự bịa đặt tên đường.

---

## 9. Hạng mục còn một phần / hướng mở rộng (Incomplete / Future Polish)

- Các phòng bên trong cửa hàng Đại Nội (`03B_HATS`, `03C_AODAI`, `03F_VENDING`, `03E_TICKET`) hiện giữ nguyên giao diện thử đồ/mua hàng đã kiểm thử E2E ổn định ở V15.1 (tích hợp trực tiếp với phố đi bộ Canvas 2D `03A_STREET` mới); có thể tiếp tục chuyển nội thất từng quầy sang phòng đi bộ Canvas ở phiên bản kế tiếp nếu cần.
- Nhạc nền bản quyền địa phương (âm thanh nền cố đô dạng file `.mp3`/`.ogg`) hiện chưa có file trong kho tài nguyên; hiệu ứng âm thanh ngũ cung/tương tác đang dùng Web Audio API tổng hợp sạch.

---

## 10. Tổng kết trạng thái phát hành (Release Status Summary)

| Hạng mục | Trạng thái |
| :--- | :--- |
| Kiến trúc động cơ game Canvas 2D (`AssetManifest`, `SpatialWorldEngine`, `PerspectiveWorldRenderer`, `SceneTransitionManager`) | **PASS** |
| 12 Không gian 2D đi bộ có va chạm & NPC sống (`fpt_lobby`, `fpt_library`, `fpt_campus`, `dai_noi_street`, `HUE-01`..`HUE-08`) | **PASS** |
| Màn hình tiêu đề động + 6 menu chuẩn game | **PASS** |
| 45 nhiệm vụ trên 8 cơ chế Canvas 2D tương tác | **PASS** |
| Hệ thống bản đồ thật (`00 ban do/`) & tuyến xác thực (`HUE-03`, `HUE-02`, `HUE-05`) | **PASS** |
| 5 tuyến chưa có dữ liệu ngã rẽ (`HUE-01`, `HUE-04`, `HUE-06`, `HUE-07`, `HUE-08`) & thư mục `tram 8/` | **PARTIAL** (Đã gắn nhãn `NEED_ROUTE_DATA` / dùng ảnh gốc `03 boi canh 8 tram/` trung thực) |
| Bảo toàn dữ liệu người dùng, SQLite, kinh tế, bạn bè, giáo viên & quản trị | **PASS** |
| Build (`compile_applet`), Lint (`lint_applet`), 30/30 Unit/E2E Tests & Browser QA | **PASS** |
