# V16.5 — GITHUB ASSET PULL, SYNC & VALIDATION REPORT

**Dự án:** DẤU CHÂN DI SẢN (Heritage Footprints — AI EduCamp 2027)  
**Ngày thực hiện:** 2026-12-10  
**Chế độ:** PULL + SYNC + VERIFY (Bảo toàn mã nguồn & dữ liệu V16.0 hiện tại)

---

## 1. Thông tin Repository & Commit đã đồng bộ

| Thông số | Giá trị xác minh |
| :--- | :--- |
| **GitHub Account** | `dhoangkha6-ship-it` |
| **Repository** | `dhoangkha6-ship-it/Dauchandisan` (Public) |
| **Branch** | `main` |
| **Commit mới nhất trên GitHub** | `8414594dd353d87acb163449bd623ef66f043f97` (`8414594`) |
| **Commit message** | `V16.4 - Add complete visual assets for Dau Chan Di San` |
| **Thời điểm commit** | `2026-12-10T08:35:11Z` |
| **Thư mục cha thực tế trong repo** | `src/dauchandisan/` |
| **Phương thức đồng bộ** | Kéo trực tiếp gói nén chính thức của commit `8414594` từ GitHub (`codeload.github.com`) và giải nén **chỉ** thư mục `src/dauchandisan/` vào workspace; **không** checkout ngược và **không** ghi đè bất kỳ mã nguồn V16.0, cơ sở dữ liệu hay dữ liệu người dùng nào hiện có. |

> **Ghi chú về Git cục bộ:** Workspace Google AI Studio không chứa thư mục `.git` cục bộ, nhưng có kết nối trực tiếp tới GitHub API & tarball của repository công khai `dhoangkha6-ship-it/Dauchandisan`, nên toàn bộ 320 tệp tài nguyên thật đã được tải trực tiếp và đối chiếu khớp **100% Git Blob SHA-1** với commit `8414594`.

---

## 2. Kết quả đồng bộ theo 7 thư mục mục tiêu

| Thư mục mục tiêu | Đường dẫn thực tế trong workspace | Nhóm ngữ nghĩa (`assetCategory`) | File trên GitHub | File trong workspace | Đồng bộ thành công | Thiếu | Lỗi (0B / hỏng / không đọc được / sai SHA) | Thư mục con |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `00 ban do/` | `src/dauchandisan/00 ban do` | `GEOGRAPHIC_MAPS` | 12 | 12 | 12 | 0 | 0 | `ban do fpt` (1), `ban do hue` (4), `ban do lich su` (3), `ban do viet nam` (3), `so do fpt hue` (1) |
| `01 truong fpt/` | `src/dauchandisan/01 truong fpt` | `FPT_SCHOOL_CAMPUS` | 10 | 10 | 10 | 0 | 0 | *(không có thư mục con)* |
| `03 boi canh 8 tram/` | `src/dauchandisan/03 boi canh 8 tram` | `STATION_ENVIRONMENTS` | 119 | 119 | 119 | 0 | 0 | `thap phu dien` (9), `trung tam van hoa huyen tran` (27), `dai noi hue` (22), `bao tang ho chi minh` (20), `tranh lang sinh` (9), `ben thuyen toa kham` (7), `ru cha tam giang` (16), `cong vien thuong bac` (9) |
| `04 hoc lieu 45 nhiem vu/` | `src/dauchandisan/04 hoc lieu 45 nhiem vu` | `MISSION_EDUCATIONAL_MEDIA` | 137 | 137 | 137 | 0 | 0 | `tram 1` (18), `tram 2` (10), `tram 3` (27), `tram 4` (18), `tram 5` (15), `tram 6` (30), `tram 7` (19) |
| `05 dich vu tham quan/` | `src/dauchandisan/05 dich vu tham quan` | `TOURIST_SERVICES` | 25 | 25 | 25 | 0 | 0 | `cua hang ao dai` (9), `cua hang non la` (9), `may ban nuoc` (4), `quay ban ve` (3) |
| `07 phuong tien/` | `src/dauchandisan/07 phuong tien` | `TRANSPORT_VEHICLES` | 7 | 7 | 7 | 0 | 0 | *(không có thư mục con)* |
| `08 trang phuc phu kien/` | `src/dauchandisan/08 trang phuc phu kien` | `COSTUMES_AND_ACCESSORIES` | 10 | 10 | 10 | 0 | 0 | *(không có thư mục con)* |
| **TỔNG CỘNG** | **`src/dauchandisan/`** | **7 nhóm tài nguyên** | **320** | **320** | **320** | **0** | **0** | **24 thư mục con** |

Phân bố định dạng file thực tế trong `src/dauchandisan/`: **227 `.jpg`**, **65 `.png`**, **27 `.webp`**, **1 `.jpeg`**.

---

## 3. Kiểm tra tính toàn vẹn & khả năng phục vụ (Dev + Production Build)

| Hạng mục kiểm tra | Kết quả | Chi tiết |
| :--- | :---: | :--- |
| **Đối chiếu số lượng file GitHub ↔ Workspace** | **PASS (320 / 320)** | Không thiếu file, không phát sinh file thừa hay thư mục trùng lặp. |
| **Đối chiếu Git Blob SHA-1 & kích thước byte** | **PASS (320 / 320)** | 100% file khớp tuyệt đối từng byte với commit `8414594`. |
| **File dung lượng 0 byte** | **0 file** | Không có file rỗng. |
| **File bị hỏng (kiểm tra magic bytes nhị phân)** | **0 file** | Toàn bộ 320 file đều có header ảnh hợp lệ (JPEG / PNG / WEBP). |
| **File không thể đọc (`R_OK`)** | **0 file** | Tất cả file đọc bình thường. |
| **Đường dẫn không hợp lệ / mã hóa URL hai lần** | **0 file** | Hỗ trợ chuẩn đường dẫn có khoảng trắng, dấu tiếng Việt và hoa/thường bằng `encodeURIComponent` từng phân đoạn, tuyệt đối không tạo `%25xx`. |
| **Phục vụ qua HTTP trong môi trường Dev (`localhost:3000`)** | **PASS (5/5 mẫu kiểm tra)** | Trả về `HTTP 200` + đúng `Content-Type` + khớp chính xác số byte cho cả tên file có dấu tiếng Việt & khoảng trắng (VD: `/src/dauchandisan/01%20truong%20fpt/G%C3%B3c%20F-Star%20gi%E1%BB%AFa%20d%E1%BA%A3i%20ng%C3%A2n%20h%C3%A0.png`). |
| **Phục vụ trong Production Build (`dist/`)** | **PASS (320 / 320)** | Đã cập nhật plugin `copy-unbundled-src-assets` trong `vite.config.ts` để sao chép `src/dauchandisan` → `dist/src/dauchandisan` khi build; đã xác minh sau `npm run build` có đủ **320 file** trong `dist/src/dauchandisan`. |
| **Cảnh báo nhỏ — Sai lệch đuôi mở rộng so với định dạng nhị phân** | **1 file (không lỗi)** | `src/dauchandisan/04 hoc lieu 45 nhiem vu/tram 7/day-nui-dai-nhat-viet-nam-3.png` có đuôi `.png` nhưng dữ liệu nhị phân bên trong là ảnh **JPEG hợp lệ** (trình duyệt vẫn hiển thị bình thường). Giữ nguyên tên file gốc theo quy tắc bảo toàn. |
| **Nhóm file trùng nội dung (SHA-256 giống nhau giữa 2 thư mục)** | **11 nhóm (22 bản sao)** | Giữ nguyên cấu trúc và tên file theo GitHub, ghi nhận rõ để V17.0 cân nhắc tái sử dụng tham chiếu:<br>• `SAM_9194.jpg` trùng giữa `03 boi canh 8 tram/trung tam van hoa huyen tran/` và `04 hoc lieu 45 nhiem vu/tram 2/` (1 cặp).<br>• 9 file `Ảnh chụp màn hình 2026-12-10 140021.png` → `140134.png` trùng giữa `05 dich vu tham quan/cua hang ao dai/` và `05 dich vu tham quan/cua hang non la/` (9 cặp).<br>• `Ảnh chụp màn hình 2026-12-10 140243.png` trùng giữa `05 dich vu tham quan/may ban nuoc/` và `05 dich vu tham quan/quay ban ve/` (1 cặp). |

---

## 4. Hệ thống Asset Manifest & Tài nguyên kế thừa từ các phiên bản trước

- **File manifest mới tạo:** `/asset-manifest.json` (`schemaVersion: "V16.5"`).
  - Lập chỉ mục đầy đủ **320 tài nguyên mới đồng bộ** (`assets[]`) với đầy đủ các trường: `assetId`, `originalFilename`, `originalPath`, `publicUrl`, `moduleReference`, `assetCategory`, `folderGroup`, `subfolder`, `stationId`, `missionIds`, `fileSizeBytes`, `extension`, `detectedFormat`, `sha256`, `gitBlobSha`, `verificationStatus`.
  - Lập chỉ mục bổ sung **149 tài nguyên kế thừa sẵn có** (`legacyRepositoryAssets[]`) trong `src/assets/images/` và `public/assets/` gồm:
    - `ROUTE_SCENE_LEGACY`: 7 ảnh cảnh lộ trình (`T02`–`T08`, `vo_chi_cong_isometric_v133`).
    - `CHARACTER_NPC_LEGACY`: 29 ảnh nhân vật/bộ phận/chân dung NPC (`Cô Minh Khuê`, `Cô Thủ thư`, `Nhà khảo cổ`, `Người giữ sử liệu`, body-parts).
    - `VERIFIED_REFERENCE_LEGACY`: 21 ảnh tham khảo thực tế trong `public/assets/verified/` (FPT School Huế, Ngọ Môn, Cửu Đỉnh, Tháp Phú Diên, Hổ Quyền, gốm sứ…).
    - `WELCOME_UI_LEGACY`: 5 ảnh màn hình Chào mừng (`public/assets/welcome/`).
    - `LEGACY_REPO_ASSET`: 87 ảnh nền trạm/hiện vật/môi trường hiện có từ V8–V15.
  - Tuyệt đối không trỏ URL tải ảnh runtime từ GitHub Raw.

---

## 5. Các trường hợp chưa có trên GitHub / ghi chú cho V17.0

1. **Không có lỗi đồng bộ trong 7 thư mục mục tiêu (`0` file bị bỏ sót):** Tất cả 320 file thuộc 7 thư mục trên commit `8414594` đã có mặt đầy đủ trong workspace và `dist/`.
2. **Thiếu thư mục con `tram 8` trên GitHub:** Trong `src/dauchandisan/04 hoc lieu 45 nhiem vu/` trên commit `8414594` hiện chỉ có `tram 1` đến `tram 7` (chưa có `tram 8` trên GitHub).
3. **Các nhóm `02 lo trinh/` và `06 nhan vat/` chưa có trong commit `8414594`:** Lộ trình và NPC hiện sử dụng bộ tài nguyên kế thừa đã lập chỉ mục trong `legacyRepositoryAssets[]`.
4. **3 file video `.mp4` lịch sử nằm trong `public/assets/aistudio/` trên GitHub** (`1796797892038_...mp4`, `1796826737159_...mp4`, `Generating_3D_school_walkthrough_...mp4`) không nằm trong 7 thư mục tài nguyên mục tiêu của V16.5 và hiện chưa có trong `public/assets/aistudio/` cục bộ; nếu cần sử dụng ở V17.0 có thể kéo riêng.

---

## 6. Xác nhận bảo toàn dự án

- Không thay đổi giao diện, đồ họa, `MissionStage`, 45 nhiệm vụ GDĐP, cơ chế đăng nhập, hệ thống kinh tế hay dữ liệu SQLite.
- Không sinh ảnh bằng AI, không tạo file ảnh giả, không đổi tên file/thư mục.
- `tsc --noEmit` (**PASS**) và `npm run build` (**PASS**, xác nhận `dist/src/dauchandisan/` có đủ 320 file).
- Hệ thống tài nguyên đã sẵn sàng cho **Master Prompt V17.0 FINAL**.
