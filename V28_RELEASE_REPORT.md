# V28_RELEASE_REPORT.md — DẤU CHÂN DI SẢN (V28.0 TRUE 2D GAME)

## 1. Tổng quan chuyển đổi V28.0
- **Nhánh phát triển**: `v28-true-2d-game` (tạo từ `main` @ `1af05c495247a98dc01f74f388efd856c37f655a`; không force push, không ghi đè `main`).
- **Kiến trúc đồ họa & Camera linh hoạt (Adaptive Camera)**:
  - Xây dựng [ThreeQuarterWorldRenderer.ts](src/game/rendering/ThreeQuarterWorldRenderer.ts) — bộ dựng cảnh **Premium Hand-Painted 3/4 2D Adventure RPG** dùng chung hoàn toàn hệ simulation `SpatialWorldEngine`, va chạm quét (`resolveSpatialMovement`), `WorldSceneBlueprints` (12 không gian độc lập) và `LivingNPCStateMachine`.
  - Học sinh nhìn thấy trực tiếp nhân vật 2D tùy biến của mình (đồng phục FPT / Áo dài tà mềm / Nón lá / màu da / màu tóc / hoạt ảnh bước đi 4 hướng + bóng tiếp xúc) di chuyển quanh kệ sách, bàn cờ, quầy hàng, cây tán nhiều lớp, hồ sen và NPC sống động theo thứ tự che khuất Painter's Algorithm (theo trục Z).
  - Tích hợp nút chuyển góc nhìn tức thì **`2D RPG 3/4` ↔ `Góc nhìn 1`** (`data-testid="v28-camera-mode-toggle"`) trong [FirstPersonViewStage2D.tsx](src/world/components/FirstPersonViewStage2D.tsx).
- **45 Mini-game Canvas 2D tương tác**:
  - Tích hợp trực tiếp `<CanvasMissionEngine2D>` (8 archetype Canvas 2D: khai quật khảo cổ, phục dựng hiện vật, bản đồ 3 vòng thành, xưởng in tranh mộc bản Làng Sình, sân khấu nhạc cụ Ca Huế, phòng mô phỏng địa hình & rừng ngập mặn Rú Chá, quy hoạch đô thị xanh Huế, kính lúp giám định hiện vật) vào [ReusableIsometricStationScene.tsx](src/heritage/shared/engine/ReusableIsometricStationScene.tsx) cho toàn bộ Trạm 4–8 (29 nhiệm vụ), nối liền với Trạm 1–3 để bao phủ đủ **45/45 Mission ID**.

## 2. Kết quả kiểm thử & Trạng thái trung thực
| Hạng mục | Trạng thái | Chi tiết thực tế |
|---|---|---|
| TypeScript (`npm run lint`) | **PASS** | 0 lỗi |
| Production Build (`npm run build`) | **PASS** | 2,105 modules, `CanvasMissionEngine2D` tách chunk riêng (`20.92 kB`), build trong 17.10s |
| Kiểm thử V28 + V23 + V21 (`v28_true_2d_game.test.ts`, `v23_final_invariants.test.ts`, `v21_final_invariants.test.ts`) | **PASS** | **10/10 tests PASS** |
| Visual QA trực tiếp — Title Screen (`http://localhost:3000/`, `1366×768`) | **PASS** | 0 lỗi mạng, 0 lỗi React, Canvas hiệu ứng nền hoạt động mượt |
| Visual QA trực tiếp — FPT School 3/4 2D RPG (`/student/school`) | **PASS** | Nhân vật `Học sinh QA V21`, 3 NPC sống động, click sàn bước đi mượt (`0° → 81°`), chuyển đổi `2D RPG 3/4` ↔ `Góc nhìn 1` mượt |
| Visual QA trực tiếp — Trạm 05 Làng Sình (`/student/heritage/HUE-05`) | **PASS** | 0 lỗi mạng `>= 400`, 0 lỗi runtime React, bối cảnh 2D & NPC tương tác đầy đủ |
| RoadEngine & tuyến đường xác thực (`HUE-02`, `HUE-03`, `HUE-05`) | **PASS** | Tuyến chưa có dữ liệu thực (`HUE-01`, `HUE-04`, `HUE-06`, `HUE-07`, `HUE-08`) giữ trung thực `NEED_ROUTE_DATA` |
| Duyệt trực quan riêng lẻ toàn bộ 45 màn chơi mini-game & 6 trạm còn lại trên trình duyệt | **PARTIAL** | Đã kiểm duyệt trực quan Title Screen, `/student/school`, `/student/heritage/HUE-05` (và `HUE-03` + `H03_M01` ở vòng QA trước); kiểm chứng 45/45 mission mapping + 8 archetype bằng test tự động |

## 3. Các tệp đã thêm / cập nhật trên nhánh `v28-true-2d-game`
1. `src/game/rendering/ThreeQuarterWorldRenderer.ts` (mới)
2. `src/world/components/FirstPersonViewStage2D.tsx` (cập nhật Adaptive Camera 3/4 RPG + đồng bộ nhân vật)
3. `src/heritage/shared/engine/ReusableIsometricStationScene.tsx` (gắn `CanvasMissionEngine2D` cho Trạm 4–8)
4. `src/tests/v28_true_2d_game.test.ts` (mới)
5. `AGENTS.md`, `PROGRESS.md`, `V28_RELEASE_REPORT.md` (mới)

## 4. Kết quả V28 — VISUAL QUALITY GATE (Đánh giá bằng ảnh chụp thực tế sau nâng cấp)
- **Trạng thái nghiệm thu thị giác (`/student/school` & `/student/heritage/HUE-05`, `1366×768`)**: **PASS**
- **Kiểm chứng thực tế**:
  - **`/student/school` (PASS)**: `[data-testid="school-isometric-map"]` và `<canvas>` phủ kín `1366×768` (`100dvh`, hết hoàn toàn khoảng viền thừa dưới đáy); đã loại bỏ nhãn trùng `Cô giáo hướng dẫn`; sàn gỗ sáng kèm thảm dẫn lối giữa sảnh, cửa kính đón nắng và nhân vật 2D + 3 NPC sống động hiển thị sắc nét.
  - **`/student/heritage/HUE-05` (PASS)**: Loại bỏ hoàn toàn nền ảnh dán và nền ô vuông; tường hậu cảnh có mái ngói âm dương, 3 đèn lồng Huế đỏ-vàng, tán cây xanh sau tường; sân gạch đất nung so le kèm phiến đá bước dạo; `Giàn phơi tranh giấy dó` dựng thành khung tre treo tranh dân gian Làng Sình nhiều màu; bàn mộc bản có giấy dó + 3 chén màu tự nhiên; tủ trưng bày có phản chiếu kính; `0` chồng lấn HUD (`anyTopOverlap: false`, `chatOverlapsGallery: false`, `chatOverlapsNav: false`), `0` lỗi HTTP `>= 400`, `0` lỗi React.
- **Ghi chú nhỏ cho đợt tiếp theo**: Thư mục `04 hoc lieu 45 nhiem vu/tram 8/` chưa có trên GitHub nên `H08_M01..M06` tạm dùng ảnh `03 boi canh 8 tram/cong vien thuong bac/`.
