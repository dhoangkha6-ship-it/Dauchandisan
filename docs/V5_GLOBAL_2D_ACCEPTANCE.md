# DẤU CHÂN DI SẢN — V5.0 Global 2D Educational Adventure Game Acceptance Report

**Architecture Standard**: Master Prompt V5.0 (Bright Daylight 2D Vietnamese Educational Adventure Game + Lazy-Loaded 3D Heritage Artifact Viewer Only)

## 1. Global Architecture & Preservation Lock

| Requirement | Status | Verification Evidence |
|---|---|---|
| Website name, Login/Register, Role Selection, RBAC, Access Codes, Password Reset, Admin & Teacher Portal preserved | **PASS** | `AppRouter.tsx` & `v4MasterUpgrade.test.ts` + `phase14To18.test.ts` |
| SQLite database, Student Accounts, Learning Progress, Passport, Stamps, Inventory, Outfits preserved without reset | **PASS** | Server API + SQLite verified across authenticated student flows |
| Homepage 100% static (no character/environment animation, no `FeatureShowcasePanel`) | **PASS** | `v5Global2dTransformation.test.ts` & `welcome.test.ts` |
| Auth & Role Selection static with 2D illustrations (zero 3D / zero blocky `CharacterRenderer`) | **PASS** | `v4MasterUpgrade.test.ts` |
| 8 Huế Heritage Stations (`HUE-01`..`HUE-08`), 45 Missions, Grade 6/7/8 GDĐP tracks, 5K model intact | **PASS** | `phase08HueWorldMap.test.ts`, `phase11To13.test.ts`, `phase14To18.test.ts` |

## 2. Three.js Isolation & 2D Transformation

| Requirement | Status | Verification Evidence |
|---|---|---|
| Three.js removed from all active world scenes (Homepage, Auth, Character Studio, School/Library, Huế Map, HUE-03 Imperial City) | **PASS** | `HueMapScene` -> `HueIllustratedMap2D`; `Hue03StationScene` -> 2D linked Ngọ Môn ↔ Inner Courtyard; `SchoolIsometricMap` -> 2D Hand-Painted Canvas (`FptHueWorld3DScene` removed); `CharacterPreview` -> `ChibiSprite2D` |
| Three.js strictly isolated to lazy-loaded `Artifact3DViewport` inside `HeritageArtifactViewerModal` | **PASS** | Dynamic `React.lazy(() => import('./Artifact3DViewport'))`, verified in `v5Global2dTransformation.test.ts` and live Chromium 3D modal inspection |
| Unified 2D Chibi Character (`ChibiSprite2D`) across Character Studio (stage + Step 01 cards), Passport Identity & Reveal, School HUD, Library HUD, Huế 2D Map, and Heritage Stations | **PASS** | Single-character square crop verified visually (zero sibling bleed) & enforced in `v5Global2dTransformation.test.ts` |

## 3. Guided Journey, Typography, Randomized Answers & Station Readiness

| Requirement | Status | Verification Evidence |
|---|---|---|
| Bright daylight V5.0 palette (`#FFF8E8`, `#FFFCF5`, `#A3DCF2`, `#79B98A`, `#F8CC65`, `#28584C`) & large classroom-readable typography (`v5-mission-title`, `v5-activity-title`, `v5-question-text`, `v5-answer-option`, `v5-game-btn`) | **PASS** | `tokens.css`, `index.css`, HUE-01/02/03/04/05–08 scenes & modals |
| Deterministic per-attempt answer shuffling (`randomizedAnswerEngine.ts`) with anchor-last option pinning (`Tất cả các đáp án trên` / `Cả A và B`) & strict `optionId` grading | **PASS** | `v5Global2dTransformation.test.ts` + wired in HUE-02 (`M01`–`M05`), HUE-03 (`M01`–`M06`), and Shared Interactive Games (`HUE-05`–`HUE-08`) |
| Guided 2D Journey (`MissionSequenceController` + `ArrivalStationBanner` + `NpcGuideDialogue` + `StationCompletionSummaryModal`) with grade tracks & mid-station resume | **PASS** | Unit-tested in `v5Global2dTransformation.test.ts` and integrated in HUE-02, HUE-03, HUE-04, HUE-05–08 |
| HUE-03 `Giải mã Hoàng thành` full 2D recovery (linked Ngọ Môn ↔ Inner Courtyard scenes, 2D Guide NPC `Cô Minh Khuê`, all 6 missions `H03_M01`–`H03_M06`, lazy 3D Artifact Viewer, server-validated `STAMP-HUE-03`) | **PASS** | Verified via unit tests and live Chromium walkthrough |
| HUE-04 `Dấu chân người đi trước` sunlit 2D Archive Gallery + Guide NPC `Cô Thảo Nguyên` + clickable exhibit preview (`H04_M01`–`H04_M03`) with honest `CONTENT REQUIRED` disclosure (zero fake stamp) | **PASS** | `HeritageStationShell.tsx` + live Chromium verification |
| Mission fullscreen toggle (`Maximize2` / `Minimize2`) across HUE-02, HUE-03, and HUE-05–08 modals | **PASS** | Verified in source & live Chromium |

## 4. Honest Asset & Content Disclosures (BLOCKED / Pending External Assets)

| Item | Status | Reason / Honest Fallback Active |
|---|---|---|
| Verified museum laser-scanned `.glb` 3D artifact files (`MISSING_3D_SCAN_MANIFEST`: Sa Huỳnh burial jar scan, Ngọ Môn archival scan, Nguyễn dynasty royal seal scan, etc.) | **BLOCKED (External Asset Required)** | `HeritageArtifactViewerModal` explicitly displays honest provenance labels (`Mô phỏng 3D giáo dục` or `Ảnh tư liệu độ phân giải cao`) and never mislabels reconstructions as museum laser scans |
| Official licensed Nhã nhạc cung đình Huế & ambient audio tracks | **BLOCKED (External Licensed Audio Required)** | `HeritageAudioEngine` & School/Library HUD default silently with honest disclosure (`AUDIO ASSET REQUIRED`) |
| Official teacher-published mission package for `HUE-04` | **CONTENT PENDING (Teacher/Curriculum Package)** | Sunlit Archive Gallery preview hall & 5K blueprint active; server strictly blocks fake `STAMP-HUE-04` issuance until official tasks are published |
