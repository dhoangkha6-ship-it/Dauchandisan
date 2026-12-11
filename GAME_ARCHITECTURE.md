# GAME_ARCHITECTURE.md — DẤU CHÂN DI SẢN (V29.0 CONSOLIDATED)

## Single Authoritative Module Map (No Duplicate Engines)

| Subsystem | Authoritative Module | Classification | Notes |
|---|---|---|---|
| **2D World Renderer & Camera** | `src/game/rendering/ThreeQuarterWorldRenderer.ts` + `src/world/components/FirstPersonViewStage2D.tsx` | **KEEP / CONSOLIDATED** | Fullscreen 100vw×100dvh 3/4 2D RPG renderer, edge-to-edge camera follow, physical `e.code` WASD (IME-safe), anti-overlap book labels. |
| **World Blueprints & Collision** | `src/game/world/WorldSceneBlueprints.ts` + `src/game/world/SpatialWorldEngine.ts` | **KEEP** | Swept circle-vs-AABB collision, authentic Gamma 1.01 Library, FPT Lobby/Campus, Đại Nội Street, 8 Heritage Stations. |
| **Living NPCs** | `LivingNPCStateMachine` (`src/game/world/SpatialWorldEngine.ts`) | **KEEP** | Autonomous patrol/browse/sit/work/talk states; never inside solid furniture. |
| **Unified Avatar & Seamless Áo Dài** | `src/components/character2d/ChibiSprite2D.tsx` + `src/features/character/components/CharacterRenderer.tsx` | **CONSOLIDATED** | Gender-distinct default hairstyles (`hair_short_neat` / `hair_long_straight`), continuous collar-to-hem Áo Dài, synced into `ThreeQuarterWorldRenderer`. |
| **2D Road Engine (Zero Video Dep)** | `src/world/travel/RouteRegistry.ts` + `VehicleNavigationController.ts` + `TravelController.ts` + `TravelSceneRenderer.ts` | **CONSOLIDATED** | Pure 2D spline/polyline road geometry with OBB footprint validation, roundabout arcs, bridge decks, and 1-shot `ARRIVED` state machine (`HueStreetTransitScene.tsx`). Zero runtime `.mp4` dependency. |
| **Đại Nội 18-Step Tour Hub** | `src/heritage/stations/HUE_03/components/Hue03HeritageTourHub.tsx` | **KEEP** | Drop-off (03A) → Conical Hat Shop (03B) → Áo Dài Shop (03C) → Vending Machine (03F) → Walk Through Cửa Ngăn (03D) → Queue & Free Student Ticket (03E) → Ngọ Môn & Đại Nội (03G). |
| **Canvas Mini-Games (45 Missions)** | `src/heritage/shared/engine/CanvasMissionEngine2D.tsx` + `MissionStage` | **KEEP** | Fullscreen viewport mission stage decoupled from world layer (`EXPLORATION → NPC_DIALOGUE → MISSION_ACTIVE → MISSION_RESULT`). |
| **Scene Transitions** | `src/game/core/SceneTransitionManager.ts` | **KEEP** | Contextual doorway/archway transitions; always releases input lock on scene mount. |
| **Passport & Progression SoT** | `server/postgresDomainRoutes.ts` (`/api/passport/me`, `/api/passport/issue`, `/api/maps/hue/progress`) + `server/postgresApi.ts` (`studentProfile`) + `src/stores/passportStore.ts` | **CONSOLIDATED** | Database (`passports` + `users.passport_received`) is sole source of truth; returns synchronized `passportIssued`, `worldMapUnlocked`, `passportId`, `explorerCode`, `regions`, `stampSlots`, `summary`. |
| **Vercel Serverless Backend** | `vercel.json` → `api/index.ts` → `server/postgresApi.ts` + `server/postgresDomainRoutes.ts` | **KEEP** | Neon Serverless PostgreSQL (`@neondatabase/serverless`), Node `22.x`, strict RBAC (`401`/`403`), zero `/tmp` storage. |
| **Legacy / Fallback Renderers** | `src/game/rendering/PerspectiveWorldRenderer.ts`, `src/features/school/isometric/IsometricRenderer.ts` | **LEGACY** | Retained only as fallback/optional view mode; primary exploration uses `ThreeQuarterWorldRenderer`. |
