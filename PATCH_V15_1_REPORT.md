# PATCH V15.1 — ĐẠI NỘI HUẾ: IMMERSIVE HERITAGE TOUR REPORT

## 1. Modified & Added Files
- `server/economyService.ts`: Extended shared project Economy (no separate wallet) with `hue03_tour_state` SQLite table, 3 Conical Hats (`25/40/50 xu`), 7 Áo dài rentals (`30/50 xu`), 3 Vending Drinks (`5/10/15 xu`), Free Learning Ticket (`0 xu`), idempotent `rentHue03AoDai`, `returnHue03AoDai`, `claimHue03FreeTicket`, `equipHue03Hat`, `buyHue03VendingDrink`, and `consumeHue03Drink`.
- `server/economyRoutes.ts`: Added `/api/economy/hue03/tour-state`, `claim-ticket`, `rent-aodai`, `return-aodai`, `equip-hat`, `buy-drink`, `use-drink`.
- `src/heritage/stations/HUE_03/components/Hue03HeritageTourHub.tsx`: New portaled interactive 2D tour hub covering Scenes **03A** (simulated cultural service street), **03B** (Conical Hat shop with live try-on), **03C** (7-style Áo dài fitting room with Front/Side/Back rotation + return to FPT uniform), **03D** (axial depth walk straight through Cửa Ngăn archway), **03E** (Ticket Counter with 0-xu Learning Ticket), **03F** (2D Vending Machine with drop animation & drink use), and **03G** (0-xu Ngọ Môn digital souvenir photo).
- `src/heritage/stations/HUE_03/scenes/Hue03StationScene.tsx`: Wired `WalletHudAndModal`, **"Phố dịch vụ & Quầy vé"** HUD button, `Hue03HeritageTourHub`, and persisted rented Áo dài / equipped Nón lá rendering across Station 03 scenes.
- `src/tests/v15_1_hue03_tour.test.ts`: Added live HTTP + SQLite E2E test suite verifying Scenarios 1–14.

## 2. Assets Reused
- `src/assets/images/hue_journey_t08_cua_ngan_gate_1796828717836.jpg` (Scene 03D Cửa Ngăn axial passage)
- `src/assets/images/dai_noi_ngomon_v12_1796805420091.jpg` (Scene 03G Ngọ Môn souvenir photo backdrop)
- Unified `ChibiSprite2D` avatar renderer (preserves student face, hair, skin tone & proportions across all try-ons and scenes)

## 3. Verification Results
- `npm run lint` (`tsc --noEmit`): **PASS** (0 errors)
- `npm run build` (`vite build`): **PASS**
- Live HTTP + SQLite E2E (`v15_1_hue03_tour.test.ts` + full regression across all 9 test suites): **PASS 31/31**
- Multi-viewport browser screenshot verification (`1920×1080`, `1366×768`, touch): **NOT RUN** (ready on request)