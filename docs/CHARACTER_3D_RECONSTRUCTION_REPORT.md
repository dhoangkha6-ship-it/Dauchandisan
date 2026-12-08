# BÁO CÁO TÁI DỰNG & TÍCH HỢP NHÂN VẬT 3D CHIBI V1.0 — DẤU CHÂN DI SẢN
**Dự án:** DẤU CHÂN DI SẢN — AI Educamp 2027  
**Ngày kiểm định:** 2026-12-08  
**Tuân thủ nghiêm ngặt:** Section 02 (Absolute Visual Lock), Section 25 (Autonomous Roadmap) & Section 27 (Honest Final Delivery)

---

## 1. Tóm tắt Trung thực & Kết luận Trạng thái

- **Trạng thái tổng thể:** **PARTIAL (Engine, Reference Lock, 7-Angle Lab & Dual Studio Integration: PASS | Sculpted Binary `.glb` Assets: BLOCKED — ASSET REQUIRED)**
- **Lý do BLOCKED cho 2 tệp nhị phân `.glb`:**
  1. Qua kiểm định trực tiếp repository (`Dauchandisan`), hiện **chưa tồn tại bất kỳ tệp `.glb`, `.gltf`, `.fbx`, `.obj` hay `.blend` gốc nào** của hai nhân vật Chibi nam/nữ.
  2. Môi trường máy cục bộ **không cài đặt Blender (`blender.exe`)**, ZBrush/Maya, và không cấu hình API trả phí Image-to-3D (Meshy / Tripo3D / Rodin) — đồng thời prompt nghiêm cấm tự ý phát sinh chi phí.
  3. Tuân thủ tuyệt đối **Section 02 – ABSOLUTE VISUAL LOCK** và **Section 27**, đội ngũ kỹ thuật **tuyệt đối không dựng nhân vật giả từ hình cầu, hình hộp, hình trụ nguyên thủy hoặc xuất tệp `.glb` rỗng/thô sơ** để tuyên bố hoàn thành.
- **Phần đã hoàn thiện 100% sẵn sàng cắm-và-chạy (Drop-in Ready):**
  - Toàn bộ bộ 6 ảnh tham chiếu chuẩn được lưu trữ chính thức, đồng bộ hóa vào hệ thống 3D WebGL (`CharacterLoader`, `CharacterRig`, `CharacterViewer`, `CharacterCustomization`, `CharacterPreview`, và `Character Lab 3D /character-test`).
  - Ngay khi chủ dự án đặt 2 tệp `public/assets/characters/student_male.glb` và `public/assets/characters/student_female.glb` vào đúng đường dẫn (hoặc kéo-thả trực tiếp vào `/character-test` hay `/student/character`), toàn bộ website sẽ tự động nhận diện, chuẩn hóa chiều cao, căn chân mặt đất `Y = 0`, kiểm định 20 xương chính + 6 nhóm xương phụ + 10 biểu cảm Morph Target + 25 clip hoạt ảnh và kích hoạt xoay 360° ngay lập tức **không cần sửa thêm dòng code nào**.

---

## 2. Danh sách Asset đã lưu trữ & Đường dẫn GLB Chuẩn

### A. 6 ảnh tham chiếu chính thức đã chuẩn hóa (`PASS`)
| Tệp | Đường dẫn trong repo | Mục đích đối chiếu |
|---|---|---|
| `ref_01_front.jpg` | `public/assets/characters/chibi/references/ref_01_front.jpg` | Chính diện 0° (khuôn mặt, mắt nâu, má hồng, áo trắng, cà vạt đỏ, quần short/váy xếp ly, giày) |
| `ref_02_top_down.jpg` | `public/assets/characters/chibi/references/ref_02_top_down.jpg` | Góc từ trên cao (đỉnh đầu, lọn tóc nâu hạt dẻ, tỷ lệ bản đồ 2.5D Isometric) |
| `ref_03_front_34.jpg` | `public/assets/characters/chibi/references/ref_03_front_34.jpg` | Góc 3/4 phía trước 45° (độ phồng tóc mái, nếp gấp váy xếp ly, quai ba lô vàng) |
| `ref_04_right_side.jpg` | `public/assets/characters/chibi/references/ref_04_right_side.jpg` | Góc nghiêng phải 90° (độ dày ba lô ôm lưng, túi phụ, đế giày) |
| `ref_05_left_34.jpg` | `public/assets/characters/chibi/references/ref_05_left_34.jpg` | Góc 3/4 bên trái 270° (búi tóc buộc hồng, đuôi tóc sau gáy nữ, tư thế vẫy tay) |
| `ref_06_back.jpg` | `public/assets/characters/chibi/references/ref_06_back.jpg` | Góc chính diện phía sau 180° (mặt sau ba lô xanh/hồng có chi tiết vàng) |

### B. Đường dẫn tệp 3D GLB cần bổ sung (`BLOCKED — ASSET REQUIRED`)
| Character ID | Đường dẫn thả tệp chuẩn | Chiều cao chuẩn | Ngân sách Triangles | Dung lượng mục tiêu |
|---|---|---|---|---|
| `student_male_chibi` | `public/assets/characters/student_male.glb` | `1.22m` (tỷ lệ 2.5–3 đầu) | `15,000 – 35,000 tris` | `≤ 6 MB` (Draco/WebP) |
| `student_female_chibi` | `public/assets/characters/student_female.glb` | `1.18m` (tỷ lệ 2.5–3 đầu) | `15,000 – 35,000 tris` | `≤ 6 MB` (Draco/WebP) |

---

## 3. Thông số Kỹ thuật Khung xương, Biểu cảm & Hoạt ảnh đã tích hợp trong Engine

- **Tệp cấu hình chuẩn:** `src/config/chibiCharacter3dConfig.ts`
- **20 xương Humanoid cốt lõi (`CharacterRig.ts`):** `Root`, `Hips/Pelvis`, `Spine`, `Chest`, `Neck`, `Head`, `Left/Right Shoulder`, `UpperArm`, `Forearm`, `Hand`, `Thigh`, `Shin`, `Foot` + tự đếm `Finger Bones` & `Toe Bones`.
- **6 nhóm xương chuyển động phụ (Secondary Motion Bones):** `hair`, `hairBuns`, `tie`, `backpackStraps`, `skirt` (váy xếp ly nữ), `backpack`.
- **10 kênh biểu cảm Morph Targets:** `neutral`, `happy`, `smile`, `blink_left`, `blink_right`, `blink_both`, `curious`, `surprised`, `talking`, `thinking`.
- **25 slot Animation Clips (Section 10):** 9 cơ bản (`Idle`, `Idle Look Around`, `Blink`, `Walk`, `Run`, `Turn Left/Right/Around`, `Stop`), 8 giao tiếp (`Wave`, `Talk`, `Listen`, `Nod`, `Point`, `Greet`, `Happy`, `Thank You`), 8 khám phá (`Look Curious`, `Think`, `Examine Object`, `Read Book`, `Receive/Open Passport`, `Receive Stamp`, `Celebrate`).
- **7 góc camera kiểm định (Section 22):** `front_0`, `front_45`, `left_90`, `right_270`, `back_225`, `back_180`, `top_down`.
- **Cảnh báo chống giả mạo khối nguyên thủy:** `CharacterRig.ts` tự động gắn cờ `isPrimitiveLowPolyWarning = true` nếu tổng tam giác `< 800`.
- **Bảo toàn dữ liệu cũ (`LEGACY_TO_CHIBI_CHARACTER_MAP`):** Ánh xạ tự động `student_boy_default → student_male_chibi` và `student_girl_default → student_female_chibi`, không mất dữ liệu học sinh đã lưu.

---

## 4. Quy trình Xuất 2 Tệp GLB Đạt Chuẩn Visual Lock (Đề xuất cho Chủ dự án)

1. **Bước 1 — Tái dựng 3D từ 6 ảnh đã lưu:** Nạp 6 ảnh trong `public/assets/characters/chibi/references/` (tách riêng nhân vật Nam và Nữ) vào công cụ Multi-view Image-to-3D (như Tripo3D Multi-view, Meshy Multi-view hoặc Rodin Gen-1.5) hoặc điêu khắc trực tiếp trong Blender.
2. **Bước 2 — Chỉnh sửa & Rigging trong Blender:**
   - Chuẩn hóa tỷ lệ Chibi 2.5–3 đầu, bàn chân chạm gốc `Z = 0` (Y = 0 trong glTF), mặt hướng `+Y` (Blender) / `+Z` (glTF).
   - Giữ chi tiết nếp gấp váy xếp ly 3D (nữ), búi tóc buộc dây hồng, ba lô ôm sát lưng có quai vàng.
   - Gắn Armature Humanoid 20 khớp + xương phụ (`HairBun_L/R`, `Skirt_*`, `Tie`, `Backpack`) và Shape Keys cho 10 biểu cảm (tối thiểu `Blink_Both`, `Smile`, `Talking`).
   - Xuất định dạng `glTF 2.0 Binary (.glb)` kèm texture PBR sRGB 1024–2048px (roughness vải/da ≥ 0.55, mắt bóng tự nhiên).
3. **Bước 3 — Kiểm định ngay trên website:**
   - Mở `http://localhost:3000/character-test`, chọn **Nam Chibi** hoặc **Nữ Chibi**, kéo thả tệp `.glb` vào sân khấu để đối chiếu cả 7 góc camera với **Bảng Ảnh mẫu 6 góc** và kiểm tra tỷ lệ khớp xương / Morph Targets.
   - Khi đạt chuẩn, chép 2 tệp vào `public/assets/characters/student_male.glb` và `public/assets/characters/student_female.glb` — Phòng tạo nhân vật (`/student/character`) sẽ tự động bật chế độ **3D GLB** cho cả Nam và Nữ.

---

## 5. Ma trận Nghiệm thu Theo Section 26 & 27

| Hạng mục | Trạng thái | Ghi chú kiểm chứng |
|---|---|---|
| Staging 6 ảnh tham chiếu chuẩn Chibi Nam & Nữ | **PASS** | 6/6 tệp xác minh tồn tại trong `public/assets/characters/chibi/references/`. |
| Kiến trúc 3D Engine kép (`student_male_chibi` & `student_female_chibi`) | **PASS** | `chibiCharacter3dConfig.ts`, `CharacterLoader.ts`, `CharacterRig.ts`, `CharacterViewer.tsx`. |
| Phòng kiểm thử 7 góc + Đối chiếu 6 ảnh mẫu (`/character-test`) | **PASS** | Đã xác minh trên trình duyệt `http://localhost:3000/character-test`. |
| Tích hợp Phòng tạo nhân vật Nam & Nữ (`/student/character`) | **PASS** | Hỗ trợ chuyển đổi & tự dò GLB cho cả Nam và Nữ, không phá vỡ dữ liệu cũ. |
| Build TypeScript & Vite + Bộ kiểm thử tự động | **PASS** | `tsc --noEmit` 0 lỗi, `vite build` thành công, **97/97 tests PASS**. |
| Tệp nhị phân `student_male.glb` & `student_female.glb` | **BLOCKED (ASSET REQUIRED)** | Cần tạo bằng Blender / công cụ Multi-view 3D ngoài môi trường hiện tại (tuyệt đối không giả mạo khối hộp). |
| Kiểm thử biến dạng Skinning / Weight Painting thực tế trên 2 file GLB | **NOT TESTED (BLOCKED BY ASSET)** | Chờ nạp 2 tệp `.glb` thực để chạy kiểm định trực tiếp tại `/character-test`. |