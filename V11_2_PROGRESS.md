# V11.2 PROGRESS CHECKPOINT — HERITAGE GAMEPLAY RECONSTRUCTION

## Completed Items
- **P0 — Fullscreen MissionStage & World Layer Unmount**:
  - `FullscreenMissionPlayer.tsx`: Expanded gameplay stage to `max-w-[1680px]` / `80–90%` viewport height for crisp 16:9 desktop immersion.
  - `Illustrated2DStage.tsx`, `Hue01StationScene.tsx`, `Hue02StationScene.tsx`, `ReusableIsometricStationScene.tsx`: Unmounted player avatar, NPCs, hotspots, multiplayer peers, and chat bubbles during `MISSION_ACTIVE` (fixes overlap across H01_M03/M04/M05, H02_M03, HUE-06, HUE-07).
- **P0 — Complete 5-Mission Station 4 (`HUE-04 — Dấu chân người đi trước`)**:
  - Created `src/heritage/stations/HUE_04/station.data.ts` (5 GDĐP-grounded interactive missions `H04_M01..H04_M05` across 4 mechanics: `HOTSPOT_MATCH`, `CATEGORY_SORT`, `SEQUENCE_TIMELINE`, `SCENARIO_DECISION`).
  - Created `src/heritage/stations/HUE_04/scenes/Hue04StationScene.tsx`, wired into `HeritageStationShell.tsx` and `DEFAULT_SERVER_STATION_POLICIES['HUE-04']`.
- **P1 — Heritage Asset & Mapping Corrections**:
  - `src/heritage/stations/HUE_01/station.assets.ts`: Wired verified real photos `/assets/verified/hue_phu_dien_tower_real.jpg`, `/assets/verified/artifact_sa_huynh_jar_real.jpg`, and `/assets/verified/artifact_stone_tools_real.jpg`.
  - `src/heritage/shared/visuals/heritageVisualRegistry.ts`: Fixed `H06_M01..H06_M06` visual mapping so `H06_M01` (*Nghe Huế kể chuyện*) maps strictly to folk storytelling & ca dao (removed mismatched *Hương vị & Nếp sống / Áo dài* banner).
- **P1 — Hue GeoDataRegistry Verification**:
  - `src/features/maps/hue/HueGeoRegistry.ts`: Linked `HUE-03` verified `7.5 km` road route to `/assets/verified/hue_fpt_to_citadel_route.jpg`; kept all unverified station road distances strictly `null` (honest pending status).
- **P2 — Verification**: DONE — `tsc --noEmit` (0 errors), `vite build` (✓ built in 3.22s, 0 errors), 21/21 automated tests PASS (`welcome`, `v9_platform`, `phase20_qa`, `v11_1_stabilization`, `v11_2_gameplay`).
