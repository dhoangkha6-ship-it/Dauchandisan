# PROGRESS.md — V28.0 TRUE 2D GAME TRANSFORMATION

- **Branch**: `v28-true-2d-game` (created from `main` @ `1af05c495247a98dc01f74f388efd856c37f655a`)
- **Phase 01 (Audit & Preservation)**: DONE — Synced `main` (`1af05c49`), created `v28-true-2d-game`, `AGENTS.md`, `PROGRESS.md`.
- **Phase 02 (2D GameEngine & Adaptive Camera)**: DONE — Built `src/game/rendering/ThreeQuarterWorldRenderer.ts` (Premium Hand-Painted 3/4 2D Adventure RPG renderer with depth sorting, textured walls/floors/bookshelves/stalls/trees/lotus ponds, animated student avatar & living NPCs) and wired Adaptive Camera (`2D RPG 3/4` default ↔ `Góc nhìn 1`) into `src/world/components/FirstPersonViewStage2D.tsx`.
- **Phase 03 (Title Screen, Auth & Character Creator)**: DONE — Verified `WelcomeScene.tsx` full-viewport 2D Game Title Screen + atmospheric canvas + live `useCharacterStore` avatar sync into 3/4 RPG scenes.
- **Phase 04 (AvatarRenderer, NPCs & FPT School 2D)**: DONE — Verified live in `/student/school`: customized 2D student avatar walks smoothly on floor clicks/WASD around furniture & living NPCs (`Minh Khôi`, `Cô giáo hướng dẫn`, `Thảo Vy`).
- **Phase 05–06 (RoadEngine, Vehicles & Maps)**: DONE — Verified `RoadGeometryEngine.ts` (verified `HUE-02`, `HUE-03`, `HUE-05`; honest `NEED_ROUTE_DATA` elsewhere) & real Vietnam/Hue maps (`v23_final_invariants.test.ts` PASS).
- **Phase 07–08 (Đại Nội, Service Street & 8 Heritage Stations)**: DONE — Verified 2D RPG/Canvas exploration across all 8 stations (`HUE-01`..`HUE-08`) with zero heavy 3D exploration blocks and live `/student/heritage/HUE-05` verification.
- **Phase 09 (45 Canvas Mini-Games)**: DONE — Wired `CanvasMissionEngine2D` (all 8 tactile Canvas 2D gameplay archetypes) directly into `ReusableIsometricStationScene.tsx` for Stations 4–8 (29 missions), uniting all 45 missions under interactive Canvas 2D gameplay.
- **Phase 10 (Build, Tests, Live Visual QA & GitHub Push)**: DONE — `tsc --noEmit` (0 errors), `vite build` (2,105 modules), 10/10 V28/V23/V21 unit tests PASS, live Visual QA (`1366×768`) PASS, `V28_RELEASE_REPORT.md` written, pushed to `v28-true-2d-game`.
