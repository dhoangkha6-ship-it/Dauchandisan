# AGENTS.md — DẤU CHÂN DI SẢN (V28.0 TRUE 2D GAME)

## Non-Negotiable Rules
1. **Art Direction**: Premium Hand-painted 2D Adventure RPG for THCS students (Grades 6–8). Warm sunlit Vietnamese heritage palette, crisp Bézier/layered Canvas 2D geometry, contact shadows, architectural depth, full Vietnamese typography. NEVER use primitive placeholder blocks, stick figures, circle-only trees, photo-pasted rooms, or PowerPoint slides.
2. **Adaptive Camera (V28 §06)**: Choose the best camera perspective per scene — 3/4 Isometric 2D for FPT School, Library, Service Street & 8 Heritage Stations (so students see their own animated avatar, living NPCs, furniture/architecture depth occlusion, and walkable paths); Perspective Road / Passenger Cabin view for Hue transit; Fullscreen close-up Canvas 2D for all 45 interactive mini-games.
3. **Asset Integrity (V28 §04)**: Preserve all 7 official directories in `src/dauchandisan/` (`00 ban do`, `01 truong fpt`, `03 boi canh 8 tram`, `04 hoc lieu 45 nhiem vu`, `05 dich vu tham quan`, `07 phuong tien`, `08 trang phuc phu kien`). Use `REFERENCE` photos as architectural blueprints, `EVIDENCE` photos directly inside missions/inspectors, and `MAP` assets in geographical maps.
4. **System Preservation**: Keep Express backend, SQLite DB, RBAC, 13 FPT classes, 8 stations, 45 Mission IDs, Passport, Coins/Economy, Friends, 1v1 Arena, and Cross-grade rules untouched.
5. **Git Safety**: Develop on `v28-true-2d-game`. Never force push or overwrite `main`.
6. **Credit Efficiency**: Reuse `src/game/` core engine, `AvatarRenderer`/`ChibiSprite2D`, and shared `CanvasMissionEngine2D` templates; build & verify after each phase; track progress in `PROGRESS.md`.
