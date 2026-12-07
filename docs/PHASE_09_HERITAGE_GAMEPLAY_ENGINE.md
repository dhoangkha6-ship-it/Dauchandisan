# PHASE 09 — HERITAGE GAMEPLAY ENGINE ARCHITECTURE & TECHNICAL SPECIFICATION

## 1. Kiến trúc tổng thể (Shared Gameplay Engine)
Hệ thống **Heritage Gameplay Engine** nằm gọn tại `src/heritage/` và API máy chủ tại `server/heritageGameplayRoutes.ts`, được thiết kế theo hướng **cấu hình hóa (Configuration-Driven)** và **hướng sự kiện (Event-Driven)** để tái sử dụng nguyên vẹn cho toàn bộ **8 Trạm Di sản Huế (`HUE-01` .. `HUE-08`)** và **45 trò chơi học tập Canvas độc lập** ở Phase 10+.

```
src/heritage/
├── core/
│   ├── gameplay/GameplayEventBus.ts          # Bus sự kiện chống trùng lặp & chống đệ quy vô hạn
│   ├── scenes/HeritageSceneManager.ts        # Nạp cấu hình trạm/phân cảnh theo nhu cầu + Passport Guard
│   ├── interactions/InteractionEngine.ts     # Phát hiện khoảng cách NPC/vật thể + kiểm điều kiện quest
│   ├── dialogue/DialogueEngine.ts            # Hội thoại tuyến tính, phân nhánh và đổi thoại theo trạng thái quest
│   ├── quests/QuestEngine.ts                 # 6 trạng thái quest + 10 loại mục tiêu + xác thực hoàn thành nghiêm ngặt
│   ├── discovery/DiscoverySystem.ts          # Ghi nhận khám phá chống trùng + Knowledge Registry + Sổ tay khám phá
│   ├── discovery/KnowledgeJournalModal.tsx   # Giao diện Sổ tay khám phá (tách biệt Hộ chiếu Di sản)
│   ├── minigames/MinigameFramework.ts        # Danh mục 15 cơ chế game + MinigameRegistry nạp lười (lazy-load)
│   ├── minigames/CanvasMinigameHost.tsx      # Khung host HTML5 Canvas dùng chung + Pause/Restart/Hint/Feedback/Destroy
│   ├── assessment/AssessmentEngine.ts        # Đánh giá kiến tạo, thử lại không trừ điểm, ghi nhận tiến bộ
│   ├── assessment/ReflectionModal.tsx        # Biểu mẫu Phản tư & Hành động bảo tồn (chặng K4)
│   ├── ai/AiLearningCompanion.ts             # Robot AI DẤU với 4 mức gợi ý sư phạm + kiểm soát theo tư liệu
│   ├── ai/DauCompanionDrawer.tsx             # Khung trợ lý gọn góc trái dưới, minh bạch AI CONNECTION REQUIRED
│   ├── audio/HeritageAudioEngine.ts          # 4 kênh âm lượng độc lập + Mute + tuân thủ autoplay
│   └── progress/HeritageProgressService.ts   # Adapter gọi API SQLite (chặn tuyệt đối dữ liệu Sandbox)
├── shared/
│   ├── types/heritageGameplay.types.ts       # Toàn bộ TypeScript Contracts chuẩn hóa
│   └── components/
│       ├── HeritageGameplayHUD.tsx           # HUD tối giản dùng chung (Top + Bottom Dock)
│       ├── StampRewardCinematic.tsx          # Hiệu ứng Khắc dấu trang trọng (phân tách Sandbox / Thật)
│       └── HeritageStationShell.tsx          # Khung vỏ Trạm di sản gắn vào /student/heritage/:id
├── sandbox/
│   ├── SandboxTestMinigame.ts                # Trò chơi Canvas kỹ thuật (không thuộc 45 game chính thức)
│   └── GameplaySandboxScene.tsx              # Phòng kiểm thử nội bộ tại /student/heritage/sandbox
└── templates/                                # Bộ mẫu tạo nhanh Station, Quest, Minigame cho Phase 10+
```

## 2. Cấu trúc định nghĩa Trạm & Phân cảnh (`StationDefinition`, `SceneDefinition`)
Mỗi trạm di sản là một đối tượng cấu hình gồm `stationId`, `entrySceneId`, `scenes` (hỗ trợ nhiều phân cảnh kết nối trong 1 trạm), `dialogueScripts`, `quests`, `minigameIds`, `completionPolicy` và `stampDefinition`. Sử dụng mẫu `src/heritage/templates/stationDefinition.template.ts` để khai báo trạm mới mà không cần sửa lõi Engine.

## 3. Gameplay Event Bus (`GameplayEventBus`)
Hỗ trợ đầy đủ 16 loại sự kiện chuẩn (`STATION_ENTERED`, `SCENE_LOADED`, `NPC_INTERACTED`, `DIALOGUE_COMPLETED`, `QUEST_ACCEPTED`, `OBJECT_OBSERVED`, `CLUE_DISCOVERED`, `RESOURCE_VIEWED`, `OBJECTIVE_COMPLETED`, `MINIGAME_STARTED`, `MINIGAME_FINISHED`, `LEARNING_RESPONSE_SUBMITTED`, `QUEST_COMPLETED`, `STATION_COMPLETED`, `STAMP_GRANTED`, `PROGRESS_SAVED`).
- Khử trùng lặp theo `eventId` (`hasProcessed`).
- Chống vòng lặp đệ quy vô hạn (`MAX_REENTRANCY_DEPTH = 12`).

## 4. Interaction Engine (`InteractionEngine`)
- `findNearestInteractable`: tính khoảng cách giữa nhân vật và NPC/vật thể trong `interactionRadius`, lọc theo `requiredCondition` (trạng thái quest tối thiểu).
- Không tự bật modal khi đi ngang qua — luôn yêu cầu tương tác chủ động từ học sinh.

## 5. Dialogue Engine (`DialogueEngine`)
- Hỗ trợ hội thoại tuyến tính (`nextDialogueId`), lựa chọn phân nhánh (`choices`), và tự động chọn nút bắt đầu theo trạng thái nhiệm vụ (`stateEntryNodes`: `ACCEPTED`, `IN_PROGRESS`, `READY_TO_COMPLETE`, `COMPLETED`).
- Cho phép phát sự kiện (`QUEST_ACCEPTED`, v.v.), mở Minigame hoặc mở biểu mẫu Phản tư trực tiếp từ lựa chọn thoại.

## 6. Quest Engine & 10 Loại Mục tiêu (`QuestEngine`)
- 6 trạng thái chuẩn: `NOT_STARTED` → `AVAILABLE` → `ACCEPTED` → `IN_PROGRESS` → `READY_TO_COMPLETE` → `COMPLETED`.
- 10 loại mục tiêu: `VISIT_LOCATION`, `TALK_TO_NPC`, `OBSERVE_OBJECT`, `COLLECT_CLUE`, `READ_RESOURCE`, `COMPARE_EVIDENCE`, `COMPLETE_MINIGAME`, `REACH_SCORE`, `SUBMIT_RESPONSE`, `REFLECT_ON_LEARNING`.
- **Nguyên tắc liêm chính học thuật**: Mở modal hoặc bắt đầu trò chơi KHÔNG BAO GIỜ tự đánh dấu hoàn thành nhiệm vụ.

## 7. Discovery System & Knowledge Journal (`Sổ tay khám phá`)
- `DiscoveryAndKnowledgeSystem` lưu khám phá chống trùng theo khóa `(stationId, objectId)`.
- `KnowledgeRegistry` chỉ trả kết quả từ học liệu có `verificationStatus === 'APPROVED'`. Khi chưa có bộ tài liệu GDĐP lớp 6–7–8, hệ thống trả trạng thái minh bạch `CONTENT_REQUIRED` và tuyệt đối không tự bịa sự kiện lịch sử.
- `KnowledgeJournalModal` tách biệt hoàn toàn với Hộ chiếu Di sản (`PassportViewer`).

## 8. Canvas Minigame Framework & 15 Archetypes
- `MINIGAME_ARCHETYPE_CATALOG` chuẩn hóa đủ 15 cơ chế (`GAME_TYPE_01` .. `GAME_TYPE_15`).
- `MinigameRegistry` hỗ trợ đăng ký lazy loader cho 45+ trò chơi độc lập ở Phase 10+.
- `CanvasMinigameHost` quản lý trọn vòng đời: `initialize` → `preload` → `start` → `pause`/`resume`/`restart` → `finish` → `destroy` (thu hồi sạch listener và animation loop).

## 9. Assessment Engine & Non-Punitive Retry
- `evaluateMinigameAttempt` phân tích tiến bộ giữa các lượt chơi, liệt kê điểm làm tốt, gợi ý cải thiện và đề xuất mức gợi ý tiếp theo (`HINT_L1`..`HINT_L4`).
- Luôn giữ `canRetry: true`, không khóa tài khoản, không trừ điểm khi học sinh làm lại.

## 10. Robot AI DẤU (`AiLearningCompanion`)
- Hỗ trợ sư phạm 4 mức tăng dần: `HINT_L1` (gợi mở tư duy), `HINT_L2` (định hướng quan sát), `HINT_L3` (giải thích cơ sở), `HINT_L4` (phản hồi chi tiết sau khi đã thử/hoàn thành).
- Không tiết lộ đáp án đầy đủ ngay lần hỏi đầu, không cấp dấu hay hoàn thành nhiệm vụ qua trò chuyện, hiển thị rõ nhãn `AI CONNECTION REQUIRED`.

## 11. Audio Engine 4 Kênh (`HeritageAudioEngine`)
- Điều chỉnh độc lập 4 kênh: `music`, `environment`, `effects`, `voice` + công tắc `muted`, lưu trong `localStorage`.
- Chỉ khởi tạo `AudioContext` sau tương tác người dùng; không phụ thuộc file âm thanh ngoài.

## 12. Lưu trữ SQLite & Server-Validated Stamp Engine
- 4 bảng mới trong `server/db.ts`: `heritage_quest_progress`, `heritage_game_attempts`, `heritage_discoveries`, `heritage_reflections`.
- Router `server/heritageGameplayRoutes.ts` gắn tại `/api/heritage`:
  - Xác thực tài khoản học sinh đang hoạt động (`401`/`403`) và kiểm tra đã cấp Hộ chiếu Di sản (`403 PASSPORT_REQUIRED`).
  - Từ chối mọi `stationId` không thuộc `HUE-01..HUE-08` (chặn tuyệt đối dữ liệu Sandbox ghi vào SQLite).
  - `POST /api/heritage/stations/:stationId/complete`: chỉ cấp con dấu khi máy chủ xác minh đủ nhiệm vụ bắt buộc và phản tư theo chính sách trạm, đảm bảo idempotent (không bao giờ cấp trùng con dấu). Trạm chưa xuất bản nội dung trả `422 STATION_CONTENT_NOT_PUBLISHED`.

## 13. Teacher Analytics Integration
- `getTeacherHeritageAnalyticsSnapshot(db, stationId?)` tổng hợp từ dữ liệu thực trong SQLite: số nhiệm vụ hoàn thành, số lượt chơi Canvas, số khám phá Sổ tay, số bài phản tư, số lần dùng gợi ý và trạng thái con dấu theo từng học sinh.

## 14. Phòng Kiểm thử Nội bộ (Isolated Internal Testing Sandbox)
- Truy cập tại `/student/heritage/sandbox`.
- Tái sử dụng ảnh Sảnh FPT School Huế đã phê duyệt (`ENV_02`) — không tạo bối cảnh di tích giả.
- Dùng `SandboxTestMinigame` (`isTechnicalSandboxGame: true`, không thuộc 45 game chính thức) để kiểm chứng đủ chuỗi K1–K5 mà không chạm vào SQLite hay Hộ chiếu thật.

## 15. Hướng dẫn tích hợp Trạm & Trò chơi ở Phase 10+
1. Tạo cấu hình trạm từ `src/heritage/templates/stationDefinition.template.ts` kèm tài liệu GDĐP đã duyệt vào `KnowledgeRegistry`.
2. Khai báo các nhiệm vụ 5K từ `src/heritage/templates/questDefinition.template.ts` và đăng ký `StationServerPolicy` tương ứng phía máy chủ.
3. Tạo từng trò chơi Canvas từ `src/heritage/templates/minigameModule.template.ts` và đăng ký lazy loader vào `MinigameRegistry`.
4. Kiểm thử lại chuỗi 5K, xác thực idempotent của Stamp Engine và chạy toàn bộ bộ kiểm thử tự động `npx tsx --test src/tests/*.test.ts`.
