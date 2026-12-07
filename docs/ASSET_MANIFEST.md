# ASSET MANIFEST & 2D GRAPHICS GOVERNANCE

> **Trạng thái kiểm định (PHASE 01.1):** Đã rà soát toàn bộ thư mục `/public/assets/`. Không có đường dẫn hình ảnh lỗi, không có tài nguyên tự vẽ thay thế, toàn bộ tài nguyên người dùng hiện có được giữ nguyên.

## 1. Bảng kiểm kê tài nguyên theo quy chuẩn PHASE 01.1

| Tên tài nguyên | Đường dẫn | Module sử dụng | Nguồn | Trạng thái | Tài nguyên còn thiếu |
|---|---|---|---|---|---|
| Tài liệu đính kèm người dùng (nguyên bản) | `/public/assets/aistudio/Paste_December_02__2026_-_10_26AM_bad94674` | Lưu trữ gốc | Người dùng cung cấp | PRESERVED | Không |
| Nhận diện thương hiệu & Logo chính thức | `/public/assets/branding/` | `PublicLayout`, `P00` (`SC-01`) | Chờ người dùng phê duyệt | ASSET REQUIRED | Logo chính thức, favicon, biểu trưng sản phẩm |
| Bối cảnh Trang mở đầu (đa lớp 2D) | `/public/assets/environments/welcome/` | `P00` (`SC-01`) | Chờ người dùng phê duyệt | ASSET REQUIRED | Background / Midground / Foreground 2D |
| Bối cảnh FPT School Huế (đa lớp 2D) | `/public/assets/environments/school/` | `S02` (`SC-04`) | Chờ người dùng cung cấp | ASSET REQUIRED | Kiến trúc trường học 2D (không tự vẽ) |
| Bối cảnh Thư viện trường (đa lớp 2D) | `/public/assets/environments/library/` | `S03` (`SC-05`) | Chờ người dùng cung cấp | ASSET REQUIRED | Không gian thư viện 2D (không tự vẽ) |
| Bối cảnh 8 Di sản Huế (đa lớp 2D) | `/public/assets/environments/heritages/` | `S06` (`SC-09`) | Chờ người dùng cung cấp | ASSET REQUIRED | Bộ bối cảnh cho `HUE-01` đến `HUE-08` |
| Nhân vật học sinh (Nam/Nữ) & Hướng dẫn viên | `/public/assets/characters/` | `S01`, `S03`, `S06` (`SC-03`, `SC-05`) | Chờ người dùng cung cấp | ASSET REQUIRED | Sprite nam/nữ (tham chiếu đồng phục FPT, không tự gắn logo), nhân vật hướng dẫn |
| Bản đồ Việt Nam & Bản đồ Huế | `/public/assets/maps/` | `S04`, `S05` (`SC-07`, `SC-08`) | Người dùng cung cấp & kiểm chứng | ASSET REQUIRED | Bản đồ VN đầy đủ Hoàng Sa & Trường Sa; bản đồ Huế 8 điểm đánh số không ghi tên di sản |
| Đồ họa Sổ Hộ chiếu Di sản | `/public/assets/passport/` | `S03`, `S10` (`SC-06`, `SC-13`) | Chờ người dùng phê duyệt | ASSET REQUIRED | Bìa và trang trong hộ chiếu 2D |
| Bộ con dấu di sản Huế | `/public/assets/stamps/` | `S08`, `S09`, `S10` (`SC-11..13`) | Chờ người dùng phê duyệt | ASSET REQUIRED | `STAMP-HUE-01` đến `STAMP-HUE-08` |
| Biểu tượng vật phẩm & trang phục Túi đồ | `/public/assets/inventory/` | `S09` (`SC-12`) | Chờ người dùng phê duyệt | ASSET REQUIRED | Icon trang phục, phụ kiện, danh mục tích lũy |
| Âm thanh môi trường & hiệu ứng | `/public/assets/audio/` | `GameLayout`, `S06` | Nguồn có bản quyền/phê duyệt | ASSET REQUIRED | Nhạc nền dịu nhẹ & SFX tương tác |
| Font chữ tiếng Việt nội bộ | `/public/assets/fonts/` | Toàn hệ thống (`tokens.css`) | Nguồn được phê duyệt | ASSET REQUIRED | File `.woff2` font tiếng Việt (không tải tự động từ nguồn lạ) |
| Biểu tượng UI mở rộng | `/public/assets/icons/` | `components/ui`, `GameHUD` | Nội bộ / phê duyệt | ASSET REQUIRED | Bộ icon 2D mang sắc thái di sản (nếu bổ sung ngoài `lucide-react`) |

## 2. Phân loại tài nguyên chuẩn (11 nhóm — `AssetCategory`)

`background`, `midground`, `foreground`, `character_sprite`, `character_layer`, `map_asset`, `interactive_object`, `ui_element`, `stamp_asset`, `audio_asset`, `animation_asset`.

## 3. Quy tắc bảo toàn bắt buộc cho các phase sau

1. Tuyệt đối không tự vẽ lại FPT School Huế, Thư viện trường, Kiến trúc di sản, Bản đồ Việt Nam, Bản đồ Huế, Nhân vật chính thức hoặc Logo chính thức.
2. Bản đồ Việt Nam phải dùng nguồn được kiểm chứng, thể hiện đầy đủ chủ quyền lãnh thổ bao gồm quần đảo Hoàng Sa và Trường Sa.
3. Bản đồ Huế chỉ hiển thị 8 điểm đánh số; không ghi trực tiếp tên di sản trên bản đồ. Tên di sản chỉ xuất hiện khi người chơi chọn và bắt đầu khám phá.
4. Nhân vật học sinh gồm 2 lựa chọn nam và nữ; trang phục tham chiếu đồng phục FPT nhưng không tự thêm logo lên áo.
5. Túi đồ chỉ hiển thị con dấu khi người chơi mở danh mục tích lũy.

## 4. Danh sách tài nguyên cần bổ sung cho PHASE 02.1 (`SC-01 — Welcome Screen`)

### A. Tài nguyên bắt buộc cho Level 01 (Pixel-Faithful)

| Slot ID | Tên tệp chính thức | Đường dẫn thực tế | Kích thước / Định dạng | Vai trò | Trạng thái |
|---|---|---|---|---|---|
| `reference-artwork` | `trang-chu_bc378589.png` | `/public/assets/aistudio/trang-chu_bc378589.png` | `1672 × 941 px` (`.png`) | Nguồn thiết kế duy nhất (Single Source of Truth) cho Level 01 `SC-01` | `INTEGRATED (VERIFIED IN BROWSER)` |

### B. 14 tài nguyên tách lớp cần bổ sung để nâng cấp lên Level 02 (`LEVEL_02_LAYER_SLOTS`)

| # | Tên lớp | Đường dẫn đề xuất | Vai trò & Chuyển động dự kiến | Trạng thái |
|---|---|---|---|---|
| 01 | Background Sky | `/public/assets/environments/welcome/layers/01-background-sky.webp` | Bầu trời xanh tĩnh làm nền độ sâu | `ASSET REQUIRED` |
| 02 | Cloud Layer | `/public/assets/environments/welcome/layers/02-cloud-layer.png` | Mây trắng trôi ngang chậm | `ASSET REQUIRED` |
| 03 | Distant Mountains | `/public/assets/environments/welcome/layers/03-distant-mountains.png` | Núi đá và vịnh biển phía phải | `ASSET REQUIRED` |
| 04 | Heritage Architecture | `/public/assets/environments/welcome/layers/04-heritage-architecture.png` | Kiến trúc cung đình phía trái | `ASSET REQUIRED` |
| 05 | Water Surface | `/public/assets/environments/welcome/layers/05-water-surface.png` | Mặt nước gợn sóng phản chiếu ánh sáng nhẹ | `ASSET REQUIRED` |
| 06 | Ancient Town | `/public/assets/environments/welcome/layers/06-ancient-town.png` | Không gian phố cổ trung cảnh | `ASSET REQUIRED` |
| 07 | Boat Layer | `/public/assets/environments/welcome/layers/07-boat-layer.png` | Thuyền buồm chuyển động chậm | `ASSET REQUIRED` |
| 08 | Character Layer | `/public/assets/environments/welcome/layers/08-character-layer.png` | Hai nhân vật chibi góc dưới trái (kèm sprite chớp mắt/thở nhẹ) | `ASSET REQUIRED` |
| 09 | Lotus Foreground | `/public/assets/environments/welcome/layers/09-lotus-foreground.png` | Cây xanh và hoa sen tiền cảnh đung đưa nhẹ | `ASSET REQUIRED` |
| 10 | Brand Logo | `/public/assets/environments/welcome/layers/10-brand-logo.png` | Logo dấu chân góc trên trái | `ASSET REQUIRED` |
| 11 | Title Artwork | `/public/assets/environments/welcome/layers/11-title-artwork.png` | Tiêu đề viết tay "Dấu chân di sản" (fade-in rồi cố định) | `ASSET REQUIRED` |
| 12 | Navigation UI | `/public/assets/environments/welcome/layers/12-navigation-ui.png` | Thanh điều hướng viên thuốc & nút Đăng nhập | `ASSET REQUIRED` |
| 13 | Primary CTA | `/public/assets/environments/welcome/layers/13-primary-cta.png` | Nút "Bắt đầu hành trình" nền vàng cam | `ASSET REQUIRED` |
| 14 | Secondary CTA | `/public/assets/environments/welcome/layers/14-secondary-cta.png` | Nút "Xem giới thiệu" nền trắng kem | `ASSET REQUIRED` |

### C. Tài nguyên âm thanh (Chờ bổ sung)

| Slot ID | Đường dẫn đề xuất | Vai trò | Trạng thái |
|---|---|---|---|
| `audio-ambient` | `/public/assets/audio/welcome/welcome-ambient.mp3` | Nhạc nền tươi sáng nhẹ nhàng (chỉ phát sau tương tác người dùng) | `AUDIO ASSET PENDING` |
| `audio-start-sfx` | `/public/assets/audio/welcome/welcome-start.mp3` | Âm thanh phản hồi khi nhấn `Bắt đầu hành trình` | `AUDIO ASSET PENDING` |
| `audio-hover-sfx` | `/public/assets/audio/welcome/welcome-hover.mp3` | Âm thanh nhẹ khi tương tác nút | `AUDIO ASSET PENDING` |

## 5. Tài nguyên đồ họa PHASE 03 (`SC-02 — Authentication & Role Selection`)

| Slot ID | Tên tệp / Nguồn | Đường dẫn thực tế | Kích thước | Vai trò | Trạng thái |
|---|---|---|---|---|---|
| `student-chibi-artwork` | `hoc-sinh-khong-logo_b6987d3e.png` | `/public/assets/aistudio/hoc-sinh-khong-logo_b6987d3e.png` | `1448 × 1086 px` (`.png`) | Minh họa 2 học sinh chibi + Đại Nội Huế cho `03A` (Thẻ Học sinh), `03B` (Đăng nhập HS) và `03C` (Đăng ký HS) — đã căn khung cắt sạch vùng nhân vật, không chồng form thật lên form tĩnh | `INTEGRATED (VERIFIED IN BROWSER)` |
| `teacher-chibi-artwork` | `giao-vien-khong-logo_0f800a93.png` | `/public/assets/aistudio/giao-vien-khong-logo_0f800a93.png` | `1448 × 1086 px` (`.png`) | Minh họa giáo viên chibi áo dài hoa sen + Đại Nội Huế cho `03A` (Thẻ Giáo viên), `03D` (Đăng nhập GV) và `03E` (Đăng ký GV) — đã căn khung cắt sạch vùng nhân vật, không chồng form thật lên form tĩnh | `INTEGRATED (VERIFIED IN BROWSER)` |
| `role-selection-clean-bg` | Bối cảnh sạch riêng cho `03A` (tùy chọn nâng cấp) | `/public/assets/environments/auth/` | Tùy chọn `16:9` | Nền phong cảnh di sản không chữ riêng cho `/welcome` | `OPTIONAL — CURRENTLY USING BLURRED SKY WASH` |
| `clean-character-sprites` | Nhân vật tách nền PNG trong suốt (tùy chọn nâng cấp) | `/public/assets/characters/auth/` | PNG nền trong suốt | Nâng cấp hiệu ứng nhân vật nổi tách nền cho `03A`–`03E` | `OPTIONAL ASSET PENDING` |

## 6. Tài nguyên 2.5D phân lớp Welcome Screen (`MODULE A — SC-01`)

| Layer | Tên tài nguyên | Đường dẫn thực tế | Vai trò & Chuyển động | Trạng thái |
|---|---|---|---|---|
| Layer 01 | Clean Heritage Landscape | `/public/assets/welcome/clean-landscape.webp` | Phông nền sạch Đại Nội Huế + vịnh đá vôi + phố cổ (không chữ, không nhân vật, không nút) | `INTEGRATED (VERIFIED IN BROWSER)` |
| Layer 06 | Sailing Boat | `/public/assets/welcome/sailing-boat.png` | Thuyền buồm vàng tách nền trong suốt, lướt êm trên mặt vịnh | `INTEGRATED (VERIFIED IN BROWSER)` |
| Layer 07 | Explorer Duo | `/public/assets/welcome/explorer-duo.png` | Hai nhân vật minh họa thương hiệu góc dưới trái, tách nền trong suốt, hiệu ứng thở nhẹ | `INTEGRATED (VERIFIED IN BROWSER)` |
| Layer 09a | Top-Left Leaves | `/public/assets/welcome/leaves-top-left.png` | Nhánh lá xanh tiền cảnh góc trên trái đung đưa nhẹ theo gió | `INTEGRATED (VERIFIED IN BROWSER)` |
| Layer 09b | Lotus Foreground | `/public/assets/welcome/lotus-right.png` | Đầm hoa sen hồng tiền cảnh góc dưới phải (tích hợp mặt nạ chuyển mềm chống lộ mép cắt) | `INTEGRATED (VERIFIED IN BROWSER)` |
| Layer 02/05/08 | Clouds, Water Shimmer, Sunlight Dust | CSS/SVG procedural GPU overlay trong `AtmosphericEffects.tsx` | Mây trôi ngang, ánh nắng lấp lánh mặt nước, hạt nắng vàng dịu | `INTEGRATED (REDUCED MOTION SAFE)` |
| Layer 10–12 | BrandTitle, NavigationBar, WelcomeCTA | Component React/HTML/CSS/SVG độc lập | Tiêu đề thư pháp, dải lụa 2 dòng, thanh điều hướng thật, nút CTA 3D thật | `INTEGRATED (VERIFIED IN BROWSER)` |
| Audio | Ambient & Interaction SFX | `/public/assets/audio/welcome/` | Chưa có tệp âm thanh chính thức; nút âm thanh giữ trạng thái vô hiệu hóa trung thực | `AUDIO ASSET PENDING` |

## 7. Tài nguyên Nhân vật Học sinh (`MODULE D — PHASE 04 — SC-03`)

| Slot ID | Tên tệp | Đường dẫn thực tế | Quy chuẩn kỹ thuật | Trạng thái |
|---|---|---|---|---|
| `student-boy-base` | `boy-base.png` | `/public/assets/characters/boy-base.png` | `768 × 1024 px`, PNG nền trong suốt, chibi 3D-look toàn thân, áo polo cam tham chiếu đồng phục **KHÔNG có logo FPT** | `INTEGRATED (VERIFIED IN BROWSER)` |
| `student-girl-base` | `girl-base.png` | `/public/assets/characters/girl-base.png` | `768 × 1024 px`, PNG nền trong suốt, chibi 3D-look toàn thân đồng nhất tỷ lệ với `boy-base.png`, áo polo cam **KHÔNG có logo FPT** | `INTEGRATED (VERIFIED IN BROWSER)` |
| `accessories-svg-layers` | 6 phụ kiện phân lớp | `src/features/character/components/CharacterRenderer.tsx` | Hệ tọa độ chuẩn hóa `768 × 1024` (Rear: `Balo hành trình`; Front: `Mũ thám hiểm`, `Kính trí thức`, `Khăn quàng đỏ`, `Máy ảnh di sản`, `La bàn định hướng`), hiệu chỉnh điểm neo riêng cho Nam & Nữ | `INTEGRATED (VERIFIED IN BROWSER)` |
| `reward-outfits` | Áo dài / Thám hiểm / Truyền thống | Slot mở rộng `OUTFIT_CATALOG` | Khóa đúng quy định Phase 04 (không tự cấp trang phục phần thưởng) | `LOCKED FOR FUTURE PHASES` |
| `rig-2d-spritesheet` | Khung xương 2.5D tách bộ phận (`boy`, `girl`, `teacher`) | `/public/assets/characters/body-parts/{boy,girl,teacher}/*.png` | 18 tệp PNG tách khớp sạch (`head`, `torso`, `left-arm`, `right-arm`, `left-leg`, `right-leg`, `768×1024`), hỗ trợ `IDLE`/`WAVE`/`WALK`/`CELEBRATE`/`TALK` & chớp mắt tự nhiên | `INTEGRATED (PHASE 04.1 — VERIFIED IN BROWSER)` |

## 8. Tài nguyên Phân cảnh FPT School Huế (`PHASE 05 — SC-04`)

| Slot ID | Tên tệp / Nguồn | Đường dẫn thực tế | Quy chuẩn kỹ thuật & Ghi chú trung thực | Trạng thái |
|---|---|---|---|---|
| `school-backdrop-preview` | `school-backdrop.webp` | `/public/assets/school/school-backdrop.webp` | `1376 × 768 px`, sân trường phong cách Huế nắng ấm (bản dựng minh họa `STYLIZED_PREVIEW_AWAITING_REAL_SCHOOL_PHOTOS`; **chờ người dùng cung cấp ảnh thật FPT School Huế để thay thế chính thức**) | `STYLIZED PREVIEW (REAL SCHOOL PHOTOS ASSET REQUIRED)` |
| `school-tree-prop` | `tree-prop.png` | `/public/assets/school/tree-prop.png` | `520 × 583 px`, PNG nền trong suốt đặt tại lớp trung cảnh Layer 05 hỗ trợ Y-based Depth Sorting | `INTEGRATED (VERIFIED IN BROWSER)` |
| `school-foreground-foliage` | `foreground-foliage.png` | `/public/assets/school/foreground-foliage.png` | `1376 × 768 px`, PNG nền trong suốt khung hoa sen & lá xanh tiền cảnh Layer 08 | `INTEGRATED (VERIFIED IN BROWSER)` |
| `npc-teacher-base` | `teacher-base.png` + 6 bộ phận rigged | `/public/assets/characters/npc/teacher-base.png` & `/public/assets/characters/body-parts/teacher/*.png` | `768 × 1024 px`, Cô giáo hướng dẫn áo dài hoa sen đồng bộ hệ khung xương dùng chung | `INTEGRATED (VERIFIED IN BROWSER)` |
| `school-audio` | Âm thanh sân trường & bước chân / thoại | `/public/assets/audio/school/` | Chưa có tệp âm thanh chính thức; nút âm thanh HUD hiển thị trạng thái trung thực | `AUDIO ASSET PENDING` |

## 9. Tài nguyên Phân cảnh Thư viện & Hộ chiếu Di sản (`PHASE 06 — SC-05 / SC-06 / SC-13`)

| Slot ID | Tên tệp / Nguồn | Đường dẫn thực tế | Quy chuẩn kỹ thuật & Ghi chú trung thực | Trạng thái |
|---|---|---|---|---|
| `library-interior-bg` | `library-interior-bg.webp` | `/public/assets/library/library-interior-bg.webp` | `1376 × 768 px`, không gian thư viện trường học nắng ấm (bản dựng minh họa `STYLIZED_PREVIEW_AWAITING_REAL_LIBRARY_PHOTOS`; **chờ người dùng cung cấp ảnh thật thư viện FPT School Huế để thay thế chính thức**) | `STYLIZED PREVIEW (REAL LIBRARY PHOTOS ASSET REQUIRED)` |
| `library-desk-prop` | `library-desk-prop.png` | `/public/assets/library/library-desk-prop.png` | PNG nền trong suốt, Quầy tiếp nhận Hộ chiếu gỗ ấm hỗ trợ sắp xếp độ sâu Y-sorting | `INTEGRATED (VERIFIED IN BROWSER)` |
| `library-table-prop` | `library-table-prop.png` | `/public/assets/library/library-table-prop.png` | PNG nền trong suốt, Bàn đọc sách gỗ trung cảnh hỗ trợ Y-sorting & va chạm nội thất | `INTEGRATED (VERIFIED IN BROWSER)` |
| `npc-librarian` | `librarian-npc.png` | `/public/assets/library/librarian-npc.png` | PNG nền trong suốt, nhân vật chibi Quản thủ thư viện thân thiện với chuyển động thở/chớp mắt nhẹ | `INTEGRATED (VERIFIED IN BROWSER)` |
| `heritage-passport-book` | Sổ Hộ chiếu Di sản điện tử (`PassportCover`, `PassportIdentityPage`, `PassportJourneyPage`, `PassportStampPage`) | `src/features/passport/` | Bìa da xanh di sản họa tiết đồng-vàng + dấu chân di sản (tuyệt đối không Quốc huy, không logo bên thứ ba), 8 ô con dấu Huế đánh số `#01`–`#08` trống/khóa | `INTEGRATED (PASSPORT DESIGN PENDING APPROVAL)` |
| `library-audio` | Âm thanh môi trường thư viện, lật trang sách & nhận hộ chiếu | `/public/assets/audio/library/` | Chưa có tệp âm thanh chính thức; mặc định im lặng và ghi nhận trung thực | `AUDIO ASSET REQUIRED` |

