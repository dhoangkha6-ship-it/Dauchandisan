# V19.0 — DẤU CHÂN DI SẢN: UNIFIED FIRST-PERSON 3D GAME ARCHITECTURE

## 1. Architectural Shift (Website → Immersive 3D Educational Role-Playing Game)
Version 19.0 transforms **Dấu Chân Di Sản** into a cohesive browser-based **First-Person 3D Educational Life & Heritage Simulator** built on Three.js (`three@^0.187.0`), while preserving 100% of the existing Express + SQLite backend (`data/dau-chan-di-san.sqlite`), student/teacher/admin authentication, Heritage Coins wallet, Passport stamp ledger, Knowledge Arena, and all 45 GDĐP missions (`H01_M01`..`H08_M06`).

## 2. Core 3D Engine Modules (`src/game3d/`)
- **`src/game3d/types.ts`**: Data-driven `GameWorldSceneDef`, `AabbCollider`, `WorldInteractableDef`, `WorldNpcDef`, `PhotoExhibitDef`, `FirstPersonHandItem`, and persisted `FirstPersonSettings` (`fov 70°–85°`, `reducedMotion`, `mouseSensitivity`, `graphicsQuality`, `audioMuted`).
- **`src/game3d/physics.ts`**: Pure deterministic XZ physics & targeting module (zero DOM requirement for `node:test`):
  - `clampSimulationDt` (frame-spike cap `0.05s`)
  - `resolveCircleAabbCollision` & `stepFirstPersonMotion` (swept sub-stepping against walls, locked doors, furniture, NPCs, and moat water)
  - `findAimedInteractable` (single centered reticle prompt within interaction range and view cone)
  - `sampleVehicleRoutePose` (smooth road-tangent pose interpolation across 3D Hue route waypoints)
- **`src/game3d/materials.ts`**: Procedural HTML5 Canvas PBR texture bank (`floorCreamTile`, `floorStoneCourtyard`, `floorWoodPlank`, `floorTerracottaBrick`, `groundGrass`, `roadAsphalt`, `roofImperialGold`, `wallChamBrick`) with `SRGBColorSpace` + anisotropy, framed authentic `src/dauchandisan/` photo exhibits (`createFramedPhotoExhibitMesh`), and Vietnamese canvas plaques (`createSignPlaqueMesh`).
- **`src/game3d/proceduralModels.ts`**: Multi-part composite 3D models (`createNpcAvatar3D` including `ROBOT_DAU`, `createHueTree3D`, `createBookshelf3D`, `createMissionPedestal3D`, `createFptShuttleBus3D`, `createHue03ServicePavilion3D` for `03B_HATS`, `03C_AODAI`, `03E_TICKET`, `03F_VENDING`, and `createFirstPersonHandRig` synced to student skin tone & outfit sleeve for Passport and Drinking Water animations).
- **`src/game3d/sceneBuilders.ts`**:
  - `buildFptSchoolWorld3D`: `fpt_lobby` (default spawn), `fpt_library` (Gamma 1.01), `fpt_campus` (outdoor pickup bus & gate)
  - `buildHue03ImperialCityWorld3D`: Flagship HUE-03 Imperial City with Cửa Ngăn archway, Imperial Moat with solid water colliders, Kỳ Đài, Ngọ Môn & Lầu Ngũ Phụng, 4 independent 3D service pavilions, framed authentic `tram 3/` photos, and 6 mission pedestals
  - `buildHeritageStationWorld3D`: Dedicated 3D worlds for all 8 stations (`HUE-01`..`HUE-08`)
- **`src/game3d/FirstPersonWorldViewport.tsx`**: Unified WebGL renderer with `RoomEnvironment` IBL, warm Hue directional sun + cool hemisphere fill, horizon fog, software WebGL (`SwiftShader`) detection and `fenceSync` `afterDraw` pacing, `WASD`/Arrow + drag/PointerLock look + `E` interact + `P`/`Esc` Pause & Settings modal, compact SVG minimap, touch controls, and strict unmount disposal.
- **`src/game3d/FirstPersonVehicleTransit.tsx`**: First-person 3D vehicle simulator along the locked Hue street route (`FPT School Huế → Hoàng Quốc Việt → Võ Chí Công → Tố Hữu → Cầu Phú Xuân (Sông Hương) → Lê Duẩn → Cửa Ngăn → 23 Tháng 8 → Quảng trường Ngọ Môn`) with mode-specific 3D interior/handlebars rigs (`SCHOOL_SHUTTLE`, `PUBLIC_BUS`, `TAXI`, `ELECTRIC_SHUTTLE`, `BICYCLE`, `CYCLO`, `DRAGON_BOAT`).

## 3. Game UI & 45-Mission Visual Integration
- **Full-Viewport Game Title Screen (`src/features/welcome/components/WelcomeScene.tsx`)**: Removes website `<header>` and `<footer>`; displays full-bleed key art, bespoke Vietnamese Heritage Compass SVG crest, `BẮT ĐẦU HÀNH TRÌNH` (`Enter`/`Space`), `HƯỚNG DẪN`, `CÀI ĐẶT`, and quiet corner links for Teacher & Admin portals.
- **Upgraded `H03_M01` 3-Ring Map Game (`src/heritage/stations/HUE_03/components/Hue03MissionGames.tsx`)**: Interactive zoomable authentic maps (`Bản_đồ_Kinh_thành_Huế.jpg` & `ban-do-dai-noi-hue-05.jpg`) with clickable concentric rings and real-world photo reveals (`NGO MON HUE 4.jpg`, `Net-dep-uy-nghi-va-quyen-luc-cua-Dien-Thai-Hoa.png`, `lau-ngu-phung-hue-4.jpg`).
- **45-Mission Authentic Photo Integration (`src/heritage/shared/components/FullscreenMissionPlayer.tsx` & `V19_MISSION_ASSET_MAPPING.json`)**: Maps all 45 unique mission IDs to verified `src/dauchandisan/` files (with transparent `NEED_ASSET` flagging for missing `tram 8/` folder) and displays clickable zoomable reference photography inside `FullscreenMissionPlayer`.
