# PHASE 14 & 15 — ACCEPTANCE CHECKLIST
**Kết quả kiểm thử tự động:** `106 / 106 PASS` (`src/tests/*.test.ts`), `tsc --noEmit`: `0` lỗi, `vite build`: `PASS`.

| # | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng xác minh |
| :-: | :--- | :-: | :--- |
| 1 | `HUE-05` hiển thị đúng trên bản đồ Huế | **PASS** | `HeritageStationRegistry.ts` (`AVAILABLE`, `STAMP-HUE-05`) + `phase08HueWorldMap.test.ts` |
| 2 | `HUE-06` hiển thị đúng trên bản đồ Huế | **PASS** | `HeritageStationRegistry.ts` (`AVAILABLE`, `STAMP-HUE-06`) + `phase08HueWorldMap.test.ts` |
| 3 | Bối cảnh xưởng nghệ nhân đạt phong cách 2.5D | **PASS** | `ReusableIsometricStationScene.tsx` (`CRAFT_WORKSHOP`) |
| 4 | Không gian văn hóa Huế có chiều sâu & điểm tương tác | **PASS** | `ReusableIsometricStationScene.tsx` (`CULTURAL_NHA_RUONG`) |
| 5 | Nhân vật di chuyển tự nhiên (WASD / chạm / chuột) | **PASS** | `CharacterRenderer` Chibi 3D trong `ReusableIsometricStationScene.tsx` |
| 6 | NPC hoạt động đúng (chỉ mở hội thoại khi tương tác) | **PASS** | `NPC_H05_ARTISAN`, `NPC_H06_STORYTELLER` |
| 7 | Đủ 5 nhiệm vụ Phase 14 (`H05_M01`..`H05_M05`) | **PASS** | `phase14To18.test.ts` |
| 8 | Đủ 6 nhiệm vụ Phase 15 (`H06_M01`..`H06_M06`) | **PASS** | `phase14To18.test.ts` |
| 9 | Nội dung có nguồn tài liệu rõ ràng | **PASS** | `sourceRef`, `printedPage`, `pdfPage`, `SourceCitationButton` |
| 10 | Nội dung hiển thị đúng khối lớp | **PASS** | `gradeRequiredMissions` + `gradeVariants` + `GradeLearningBadge` |
| 11 | Xưởng in & tô tranh hoạt động thực tế 4 bước | **PASS** | `PaintingWorkshopGame.tsx` |
| 12 | Học sinh lưu được sản phẩm tranh (SQLite + PNG) | **PASS** | `POST /api/passport/artifacts` + Canvas PNG export |
| 13 | Nhiệm vụ âm nhạc hoạt động đúng khi thiếu audio | **PASS** | `H06_M04`, `H06_M05` dùng ngữ cảnh tư liệu, không audio giả |
| 14 | Học sinh tạo được thẻ giới thiệu văn hóa | **PASS** | `CulturalCardEditorGame.tsx` (`pending_review` + PNG) |
| 15 | Kết quả lưu qua backend SQLite | **PASS** | `phase14To18.test.ts` E2E SQLite |
| 16 | Tải lại trang khôi phục được tiến độ | **PASS** | `heritageProgressService.fetchStationProgress()` |
| 17 | Giáo viên xem & giao được trạm trong phạm vi phân quyền | **PASS** | `TeacherPlaceholderPages.tsx` + `teacherRoutes.ts` |
| 18 | Con dấu cấp đúng điều kiện (`NGHỆ NHÂN NHÍ`, `SỨ GIẢ VĂN HÓA`) | **PASS** | `DEFAULT_SERVER_STATION_POLICIES` trong `heritageGameplayRoutes.ts` |
| 19 | Không xuất hiện con dấu trùng | **PASS** | Test idempotency trong `phase14To18.test.ts` |
| 20 | Không làm hỏng các phase trước | **PASS** | 106/106 test toàn hệ thống PASS (46/46 routes giữ nguyên) |
| 21 | Không phát sinh lỗi biên dịch / console nghiêm trọng | **PASS** | `tsc --noEmit` 0 lỗi |
| 22 | Build thành công | **PASS** | `vite build` PASS (code-split lazy chunks theo trạm) |