# MISSIONSTAGE ENGINE FIX V11.2.1 — REPORT

## 1. Root Causes Identified

1. **Cramped Centered Canvas (`CanvasMinigameHost.tsx`, HUE-01 `H01_M01..M05`)**:
   - The `<canvas width={820} height={460}>` was constrained by hardcoded `max-w-[820px] max-h-[58vh]`, shrinking all HUE-01 canvas minigames (including `H01_M03`, `H01_M04`, `H01_M05`) into a small centered box with large empty margins.
   - Host rendered inline inside the station DOM instead of portaling to `document.body`.
2. **Inline Non-Portaled Hosts & Width Caps (`FullscreenMissionPlayer.tsx`, `Hue02StationScene.tsx`, `Hue03MissionGames.tsx`)**:
   - `FullscreenMissionPlayer` (used by Stations 4–8) was rendered inline and capped inner workspace width to `max-w-[1680px]` without explicit layout presets.
   - `Hue02MissionModal` (`Hue02StationScene.tsx`) rendered inside a centered backdrop with `max-w-5xl` fallback and displayed raw technical mission IDs (`H02_M01 ·`..`H02_M05 ·`, `{missionId}`) in the student header.
   - `Hue03MissionGameModal` (`Hue03MissionGames.tsx`) wrapped gameplay in centered `max-w-6xl` / `max-w-4xl` cards.
3. **Exploration World & Avatars Overlapping Missions (`ReusableIsometricStationScene.tsx`, `Hue03StationScene.tsx`)**:
   - In `ReusableIsometricStationScene.tsx` (Stations 4, 5, 6, 7, 8), only `SocialAndPresenceOverlay` was conditionally unmounted during `activeMission`; the exploration `<section ref={worldStageRef}>` (containing the Guide NPC, student `ChibiSprite2D` avatar, hotspots, and top bar) remained mounted in the DOM.
   - In `Hue03StationScene.tsx` (Station 3), `hue03-2d-world-stage` (Guide NPC, student avatar, area portal) and the exploration `<header>` remained mounted while `activeMission` was open.

---

## 2. Modified Files

- `src/heritage/shared/components/FullscreenMissionPlayer.tsx`:
  - Portaled to `document.body` (`createPortal`) at `fixed inset-0 z-[100] flex h-[100dvh] w-screen flex-col overflow-hidden`.
  - Removed `max-w-[1680px]` cap so gameplay claims full available width and ~85%+ height.
  - Added `layoutMode` (`DEFAULT | ARTIFACT_INSPECTION | PUZZLE_RESTORATION | TIMELINE | SIMULATION | INVESTIGATION | QUIZ`), optional `onRestart` & `footerSlot`, `min-h-[44px]` touch targets, and body scroll lock/restore.
- `src/heritage/core/minigames/CanvasMinigameHost.tsx`:
  - Portaled to `document.body` at `fixed inset-0 z-[100] h-[100dvh] w-screen`.
  - Removed `max-w-[820px]` and `max-h-[58vh]`; added `ResizeObserver` on the `flex-1 min-h-0` viewport container to scale the 16:9 canvas to fill the entire available stage while preserving exact `getBoundingClientRect()` pointer/drag-and-drop coordinates.
  - Upgraded header/overlay controls to `min-h-[44px]` and added Browser Fullscreen API toggle.
- `src/heritage/stations/HUE_02/scenes/Hue02StationScene.tsx`:
  - Portaled `Hue02MissionModal` to `document.body` at `fixed inset-0 z-[100] h-[100dvh] w-screen` with zero centered modal framing.
  - Removed raw technical mission codes (`H02_M01`..`H02_M05`) from student-facing header.
- `src/heritage/stations/HUE_03/components/Hue03MissionGames.tsx`:
  - Portaled `Hue03MissionGameModal` to `document.body` at `fixed inset-0 z-[100] h-[100dvh] w-screen`, removed `max-w-6xl` / `max-w-4xl` constraints.
- `src/heritage/stations/HUE_03/scenes/Hue03StationScene.tsx`:
  - Conditionally unmounted `hue03-2d-world-stage`, arrival banner, and exploration `<header>` whenever `activeMission !== null`.
- `src/heritage/shared/engine/ReusableIsometricStationScene.tsx`:
  - Conditionally unmounted the entire exploration container (top strip, `<section ref={worldStageRef}>`, NPC, student `ChibiSprite2D`, hotspots, and drawer) whenever `activeMission !== null` (applies to HUE-04, HUE-05, HUE-06, HUE-07, HUE-08).
  - Mapped `activeMission.gameType` to `FullscreenMissionPlayer` `layoutMode`.
- `src/tests/v11_2_gameplay.test.ts`:
  - Added automated regression assertions verifying portals, `ResizeObserver`, removal of `max-w-[820px]` / `max-h-[58vh]` / raw `H02_M03` header codes, and `MISSION_ACTIVE` world unmounting across all 8 stations.

---

## 3. Stations & Missions Covered

| Station | Host Engine | World Unmount on `MISSION_ACTIVE` | Portal Fullscreen (`100dvh`) |
|---|---|---|---|
| HUE-01 (`H01_M01..M05`, incl. `H01_M03/M04/M05`) | `CanvasMinigameHost` (ResizeObserver full-stage canvas) | `Illustrated2DStage` (`sceneState="MISSION_ACTIVE"`) | `createPortal(..., document.body)` |
| HUE-02 (`H02_M01..M05`, incl. `H02_M03`) | `Hue02MissionModal` | `Illustrated2DStage` (`sceneState="MISSION_ACTIVE"`) | `createPortal(..., document.body)` |
| HUE-03 (`H03_M01..M06` + 3D Artifact Viewer) | `Hue03MissionGameModal` | `{!activeMission && ...}` unmounts 2D world + HUD | `createPortal(..., document.body)` |
| HUE-04..HUE-08 (`H04..H08` incl. Trạm 6/7/8) | `FullscreenMissionPlayer` (`layoutMode`) | `{!activeMission && ...}` unmounts world stage + avatars + NPC | `createPortal(..., document.body)` |

---

## 4. Verification Results

| Check | Status | Notes |
|---|---|---|
| TypeScript typecheck (`npm run lint` / `tsc --noEmit`) | **PASS** | 0 errors |
| Production build (`npm run build` / `vite build`) | **PASS** | Built cleanly in 2.72s |
| Automated unit & MissionStage checks (`v11_2_gameplay.test.ts`, `welcome.test.ts`) | **PASS** | 11/11 passed |
| Automated API & stabilization regression (`v9_platform.test.ts`, `phase20_qa.test.ts`, `v11_1_stabilization.test.ts`) | **PASS** | All passed (zero regression) |
| Live multi-resolution browser screenshots (`1280×720`, `1366×768`, `1920×1080`, Tablet, Mobile) | **NOT RUN** | Not opened in live browser during this credit-optimized patch; ready to verify on local dev server if requested |
