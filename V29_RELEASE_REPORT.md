# V29_RELEASE_REPORT.md — DẤU CHÂN DI SẢN (V29.0 FINAL CONSOLIDATION)

**Date**: 2026-12-11  
**Branch**: `v28-true-2d-game` (ready for PR merge to `main`)  
**Production URL**: `https://dauchandisan.vercel.app`  
**Database Engine**: Neon Serverless PostgreSQL (`@neondatabase/serverless`)  
**Node.js Runtime**: `22.x`

---

## 1. Kiến trúc chính thức (Consolidated Architecture)
- Chi tiết bảng phân loại `KEEP / CONSOLIDATE / REPLACE / LEGACY` được ghi nhận tại `GAME_ARCHITECTURE.md`.
- Không tạo thêm engine song song; toàn bộ khám phá 2D thống nhất trên `FirstPersonViewStage2D` + `ThreeQuarterWorldRenderer` + `SpatialWorldEngine` + `SceneTransitionManager`.

## 2. Các lỗi gốc đã xử lý triệt để
1. **Lỗi nhận hộ chiếu lặp lại khi vào Bản đồ Huế (V29.0 §3)**:
   - **Nguyên nhân**: `server/postgresApi.ts` (`buildAuthPayload`) chưa trả `worldMapUnlocked`, `passportId`, `passportIssuedAt` trong `studentProfile`, và `server/postgresDomainRoutes.ts` (`GET /api/maps/hue/progress`) chưa trả `passportIssued`, `passportId`, `earnedStamps`.
   - **Khắc phục**: Đồng bộ 100% từ bảng `passports` + `users` trên Neon PostgreSQL cho cả `/api/auth/session`, `/api/auth/me`, `/api/passport/me`, `/api/passport/issue` (idempotent) và `/api/maps/hue/progress`.
2. **Hành trình Đại Nội & Quầy vé (`Hue03HeritageTourHub` + `/api/economy/hue03/claim-ticket`)**:
   - Đã trả `ticketCode` thật, `hasTicket: true`, `alreadyClaimed` idempotent cho luồng: Điểm xuống xe (03A) → Nón lá (03B) → Áo dài (03C) → Máy bán nước (03F) → Đi xuyên Cửa Ngăn (03D) → Xếp hàng & nhận vé (03E) → Khám phá Ngọ Môn & Đại Nội (03G).
3. **RoadEngine 2D không phụ thuộc video**:
   - Đã xác nhận `src/world/travel/*` có **0 dependency runtime vào file `.mp4`**; sử dụng `RouteRegistry` + `VehicleNavigationController` (kiểm tra OBB footprint trong làn đường, vòng xuyến, mặt cầu) + 1-shot `ARRIVED` (`finishedRef.current`) trong `HueStreetTransitScene.tsx`.
4. **Kế thừa trọn vẹn V28.3 + V28.3.1 + V28.3.2 + V28.4**:
   - Character Creator phân biệt tóc nam/nữ mặc định, Áo Dài liền mạch không cắt ngang eo, di chuyển WASD hỗ trợ bộ gõ tiếng Việt (`e.code`), tách nhãn kệ sách khỏi đầu nhân vật, Fullscreen Camera 100% viewport + bố cục Thư viện Gamma 1.01 thực tế, đầy đủ 85+ API/KPI endpoints trên Neon Postgres.

## 3. Trạng thái Build & Kiểm thử
- `npx tsc --noEmit`: **PASS (0 lỗi)**.
- `npm run build` (`vite build`): **PASS (2,105 modules)**.
- **Production Vercel (`main` hiện tại)**: `/api/health` (200), `/api/auth/register` (201), `/api/passport/issue` (201 + 200 idempotent), `/api/library/progress` (200 merge), `/api/teacher/overview` (403 RBAC) đều **PASS**.
- **Lưu ý**: Bản sửa cuối V29.0 (đồng bộ `worldMapUnlocked`/`passportIssued` trong `buildAuthPayload` + `/api/maps/hue/progress` + `ticketCode` cho Đại Nội) cần merge từ `v28-true-2d-game` vào `main` để Vercel promote lên `https://dauchandisan.vercel.app`.
