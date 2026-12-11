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

## V28.3 + V28.3.1 — Character, Authentic Ao Dai, Movement, Library Labels & Fullscreen Viewport (2026-12-11)
- **Root Causes Fixed**:
  1. `CustomizationPanel.tsx` switched `gender` without updating `hairStyleId`, causing male presets to retain long hair; `CharacterRenderer.tsx` omitted `hairStyleId`. Fixed gender-distinct defaults (`hair_short_neat` / `hair_long_straight`) and forwarded `hairStyleId` + `gender` into `ThreeQuarterWorldRenderer.ts`.
  2. `ChibiSprite2D.tsx` previously rendered Áo Dài as two separate paths with a horizontal waist cut, and `FirstPersonViewStage2D.tsx` checked `outfitId.includes('aodai')` (missing `outfit_ao_dai_*`). Rebuilt Áo Dài as a single continuous collar-to-hem silhouette with silk trousers peeking at side slits, flowing back tà, mandarin collar, and diagonal clasp; fixed `ao_dai` detection in world renderer.
  3. `FirstPersonViewStage2D.tsx` checked `e.key.toLowerCase()`, which failed when Windows Vietnamese IME (`VIE` / Telex) was active (`W` → `ư`, `D` → `đ`), and could keep transition locks stale across scene switches. Switched movement listener to physical `e.code` (`KeyW`/`KeyA`/`KeyS`/`KeyD`/Arrows) and reset `SceneTransitionManager` + `keysRef` on scene switch.
  4. `ThreeQuarterWorldRenderer.ts` floated bookshelf/object plaques above the player's head zone. Strictly separated `CharacterNameplate` from `ObjectLabel`/`BOOKSHELF` markers.
  5. `GameLayout.tsx`, `SceneContainer.tsx`, `StudentLayout.tsx`, `CharacterCreationPage.tsx`, and `WelcomeScene.tsx` had `max-w-7xl` / `max-w-[1380px]` / `p-6` wrappers shrinking the game viewport. Upgraded to true `100vw × 100dvh` fullscreen viewport with real Fullscreen API toggle and disabled `"Tiếp tục hành trình"` when no saved session exists.
- **Verification**: `tsc --noEmit` (0 errors), `vite build` (2,105 modules PASS).

## V28.4 — Critical Gameplay Recovery: Passport Bundle API, Fullscreen 3/4 Camera & Authentic Gamma 1.01 Library (2026-12-11)
- **Passport API Root Cause**: `PassportRepository.ts` expects full `PassportApiBundleResponse` (`status`, `alreadyIssued`, `passport`, `character`, `explorerDisplayName`, `regions`, `stampSlots`, `earnedStamps`, `summary`, `worldMapUnlocked`, `libraryIntroCompleted`), and `POST /api/library/progress` previously overwrote partial updates instead of merging.
- **Fixes Applied**:
  - `server/postgresDomainRoutes.ts`: Upgraded `GET /api/passport/me` & `POST /api/passport/issue` to return complete idempotent `PassportApiBundleResponse` persisted to Neon PostgreSQL (`passports`, `users`, `library_progress`).
  - `server/postgresApi.ts`: Updated `POST /api/library/progress` & `POST /api/school/progress` to merge partial updates cleanly without wiping `passportReceived`/`worldMapUnlocked`.
  - `src/game/rendering/ThreeQuarterWorldRenderer.ts`: Fixed `computeThreeQuarterCamera` (removed 68px/m cap that shrunk rooms into centered rectangles with blank side margins) to cover 100% viewport width & height edge-to-edge with smooth RPG camera follow while preserving 0.72 foreshortening.
  - `src/game/world/WorldSceneBlueprints.ts`: Rebuilt `fpt_library` to match authentic Gamma 1.01 layout (left curved white/orange `INFORMATION` counter, left sunlit window reading tables, back-wall wooden house reading nooks, center-right white/orange double bookshelves, right glass partition with F-STAR view, single authentic sliding glass door back to Sảnh chính).
  - Node.js runtime aligned to `"node": "22.x"` in `package.json`.
