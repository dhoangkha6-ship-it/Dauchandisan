# PHASE 14 & 15 — PROGRESS REPORT
**Dự án:** DẤU CHÂN DI SẢN – AI EDUCAMP 2027  
**Phạm vi:** Phase 14 (`HUE-05` – Đôi tay giữ hồn di sản) & Phase 15 (`HUE-06` – Thanh âm xứ Huế)  
**Chế độ:** Accelerated Development – Credit Optimized Mode

## 1. Các module đã tái sử dụng
- `CharacterRenderer` (nhân vật Chibi 3D đã duyệt), `HeritageGameplayHUD`, `DauCompanionDrawer`, `AiLearningCompanion`, `KnowledgeJournalModal`, `PassportViewer`, `SourceCitationButton`, `GradeLearningBadge`, `heritageProgressService`, SQLite `server/heritageGameplayRoutes.ts` & `server/passportRoutes.ts`, và Kho tri thức GDĐP 6–7–8 (`content/`).

## 2. Các module mới / đã chỉnh sửa
- **Engine dùng chung:** `src/heritage/shared/engine/ReusableIsometricStationScene.tsx`, `src/heritage/shared/minigames/sharedGameTypes.ts`, `src/heritage/shared/minigames/SharedInteractiveGames.tsx`.
- **2 khả năng chuyên biệt mới:** `PaintingWorkshopGame.tsx` (`H05_M03`), `CulturalCardEditorGame.tsx` (`H06_M06`).
- **Trạm 05 (`HUE-05`):** `src/heritage/stations/HUE_05/station.data.ts`, `Hue05StationScene.tsx` (lazy-loaded).
- **Trạm 06 (`HUE-06`):** `src/heritage/stations/HUE_06/station.data.ts`, `Hue06StationScene.tsx` (lazy-loaded).
- **Tích hợp hệ thống:** `HeritageStationShell.tsx`, `HeritageStationRegistry.ts`, `server/heritageGameplayRoutes.ts`, `server/passportRoutes.ts`, `server/db.ts`, `TeacherPlaceholderPages.tsx`.

## 3. Danh sách 11 nhiệm vụ & trạng thái
| Mã | Trạm | Tên nhiệm vụ | Tuyến chính khóa | Nguồn GDĐP | Trạng thái |
| :--- | :---: | :--- | :--- | :--- | :-: |
| `H05_M01` | `HUE-05` | Câu chuyện Làng Sình | Lớp 7 | L7 tr.37–38 | **PASS** |
| `H05_M02` | `HUE-05` | Chọn đúng vật liệu | Lớp 7 | L7 tr.38–41 | **PASS** |
| `H05_M03` | `HUE-05` | Em làm nghệ nhân (4 bước + PNG) | Lớp 7 | L7 tr.38–40 | **PASS** |
| `H05_M04` | `HUE-05` | So sánh Tranh Làng Sình & Đông Hồ | Lớp 7 | L7 tr.37–38, 43 | **PASS** |
| `H05_M05` | `HUE-05` | Bảo tồn nghề truyền thống (Rubric) | L6, 7, 8 | L6/L7/L8 | **PASS** |
| `H06_M01` | `HUE-06` | Nghe Huế kể chuyện (4 nhóm + Ca dao) | Lớp 6 | L6 tr.29–38 | **PASS** |
| `H06_M02` | `HUE-06` | Em hiểu tiếng Huế (8 từ + 2 hội thoại) | Lớp 6 | L6 tr.39–42 | **PASS** |
| `H06_M03` | `HUE-06` | Mảnh ghép văn chương (phân hóa L7/L8) | Lớp 7, 8 | L7 tr.21–35 · L8 tr.25–41 | **PASS** |
| `H06_M04` | `HUE-06` | Chiếc hộp âm thanh (L6/L8 không audio giả) | Lớp 6, 8 | L6 tr.55–61 · L8 tr.42–50 | **PASS** |
| `H06_M05` | `HUE-06` | Dàn nhạc của em (8 nhạc cụ: 4 Dây, 1 Hơi, 3 Gõ) | Lớp 6 | L6 tr.58–61 | **PASS** |
| `H06_M06` | `HUE-06` | Sứ giả văn hóa (Cultural Card + PNG + Rubric 8đ) | L6, 7, 8 | L6/L7/L8 | **PASS** |

## 4. Tài nguyên cần người dùng bổ sung (tùy chọn)
- Audio Nhã nhạc cung đình / Ca Huế có bản quyền thực tế (hiện `H06_M04` và `H06_M05` hoạt động hoàn chỉnh qua ngữ cảnh tư liệu mà không tạo âm thanh giả).
- Mẫu tranh Làng Sình được cấp bản quyền (hiện `H05_M03` dùng mẫu hoa sen – sông Hương mô phỏng sư phạm có chú thích rõ).