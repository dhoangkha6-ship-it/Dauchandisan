# V11.1 PROGRESS CHECKPOINT — DẤU CHÂN DI SẢN

## Completed Batches
- **Batch A (Architecture, State Machine, Walkable Polygons, Depth Scale)**: DONE
  - `src/heritage/core/scenes/Illustrated2DStage.tsx`: Added `SceneLifecycleState` (`EXPLORATION | NPC_DIALOGUE | MISSION_ACTIVE | MISSION_RESULT`), unmounts student avatar, NPCs, hotspots, ripples & multiplayer/bubbles + clears/pauses WASD during `MISSION_ACTIVE`; removed persistent floating text labels over NPCs/hotspots.
  - `src/heritage/stations/HUE_01/scenes/Hue01StationScene.tsx`: Passed `sceneState` to `Illustrated2DStage` (fixes character overlap during `H01_M04` and all `HUE-01` minigames).
- **Batch B (13 Classes, Strict Grade Lock, Sequential Mission Gating)**: DONE
  - `server/v9Schema.ts`: Verified all 13 official FPT School Huế classes (`6A1..6A6`, `7A1..7A5`, `8A1..8A2`) seeded idempotently + class-formatted access codes (`HUE-6A1-[RANDOM]`).
  - `src/heritage/core/journey/missionSequenceController.ts`: Added `MissionLockStatus` (`LOCKED | AVAILABLE | IN_PROGRESS | COMPLETED`) & `computeSequentialMissionStatuses`.
  - `server/heritageGameplayRoutes.ts`: Enforced server-side `GRADE_ACCESS_DENIED` + `PREREQUISITE_MISSION_LOCKED` (403) preventing Grade 7→8 access and out-of-order mission skipping.
  - `src/heritage/shared/engine/ReusableIsometricStationScene.tsx`: Removed student grade-switcher dropdown, synced authoritative grade from `/api/grade-access/me`, enforced sequential mission lock, and unmounted multiplayer/bubbles during `MISSION_ACTIVE`.
- **Batch C (Verified Real Photos, FPT Library, Asset Library)**: DONE
  - Copied all 14 real uploaded photos into `public/assets/verified/`.
  - `src/features/library/LibrarySceneConfig.ts`: Switched Library interior backdrop to `/assets/verified/fpt_hue_library_modern.jpg`.
  - `src/heritage/core/artifacts/artifactCatalog.ts`: Wired real Cửu Đỉnh, Ngọ Môn, Hoa văn khảm sành sứ, Mộ chum Sa Huỳnh, Công cụ đá, Tháp Chăm Phú Diên, and Hổ Quyền photos.
- **Batch D (Multiplayer, Friends Search & Moderated Chat)**: DONE
  - `server/socialRoutes.ts`: Added `GET /api/social/friends/search` (search by nickname/explorerCode/classCode without exposing PII).
- **Batch E (ĐẤU TRƯỜNG DI SẢN & Cross-Grade Mode)**: DONE
  - `src/features/arena/HeritageArenaPage.tsx`: Updated title to **ĐẤU TRƯỜNG DI SẢN** with explicit **Thi vượt cấp / Liên lớp** mode strictly isolated from official curriculum & Passport.
- **Batch F (QA Verification & Build)**: DONE — `tsc --noEmit` (0 errors), `vite build` (0 errors), 17/17 automated tests PASS (`welcome.test.ts`, `v9_platform.test.ts`, `phase20_qa.test.ts`, `v11_1_stabilization.test.ts`).
