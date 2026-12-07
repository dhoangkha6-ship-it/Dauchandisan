# DESIGN SYSTEM — TECHNICAL SPECIFICATION (PHASE 01)

## 1. Phong cách định hướng chính thức

**Premium 2D Educational Adventure Game** cho không gian học sinh và **Professional EdTech LMS** cho không gian giáo viên.

- Đồ họa 2D sắc nét, có chiều sâu đa lớp (background / midground / foreground).
- Mang bản sắc văn hóa Việt Nam và Huế, phù hợp lứa tuổi học sinh THCS.
- Không quá trẻ con, không mang cảm giác template đại trà, không dùng hình khối thô thay cho kiến trúc/nhân vật.

## 2. Bảng màu tham chiếu (`src/styles/tokens.css`)

> Lưu ý: Đây là bảng màu tham chiếu cấp độ kỹ thuật, chưa phải bộ nhận diện thương hiệu cuối cùng.

| Token | Hex | Vai trò |
|---|---|---|
| `--color-heritage-green` | `#294B3D` | Màu chủ đạo di sản, thanh điều hướng học sinh, nút chính |
| `--color-heritage-gold` | `#B38B48` | Điểm nhấn viền, focus ring, huy hiệu, hộ chiếu |
| `--color-parchment` | `#F3E9D2` | Nền giấy cổ / bề mặt khung kể chuyện |
| `--color-vermilion` | `#9C493D` | Màu son di sản, trạng thái cảnh báo/lỗi/chưa triển khai |
| `--color-deep-blue` | `#374F60` | Màu chủ đạo Cổng Giáo viên (`TeacherLayout`) |

## 3. Hệ thống Token đã khởi tạo

- Colors & Semantic Status Colors (`success`, `warning`, `danger`, `info`, `pending`, `neutral`).
- Typography (hỗ trợ đầy đủ dấu tiếng Việt; chờ font địa phương được phê duyệt đặt tại `/public/assets/fonts/`, không tự tải font từ nguồn không xác định).
- Spacing scale (`--space-1` đến `--space-16`).
- Border radius (`--radius-sm` đến `--radius-full`).
- Shadows & Elevation (`--shadow-xs` đến `--shadow-lg`, `--shadow-parchment`).
- Z-index hierarchy (`base` → `scene-bg/mid/fg` → `hud` → `sticky` → `dropdown` → `modal` → `toast` → `tooltip`).
- Animation duration + `prefers-reduced-motion`.
- Breakpoints & Focus states (`--focus-ring-color: #B38B48`).

## 4. Component nền tảng đã xây dựng (21 components)

- **UI Core:** `Button`, `IconButton`, `Card`, `Modal`, `Dialog`, `Toast`, `Tooltip`, `Badge`, `ProgressBar`.
- **Feedback:** `LoadingScreen`, `ErrorState`, `EmptyState`.
- **Common & Guards:** `PagePlaceholder`, `AssetPlaceholder`, `ProtectedRoute`, `RoleGuard`.
- **2D Scene & Animation:** `SceneContainer`, `SceneTransition`, `GameHUD`, `DialogueBox`, `MissionPanel`.

## 5. Component chuyên biệt (Đã định vị kiến trúc, triển khai ở các phase sau)

- `PassportBook` (PHASE 06 / 12)
- `InventoryGrid` (PHASE 12)
- `InteractiveMap` (PHASE 07 / 08)
- `CharacterCustomizer` (PHASE 04)
