# GAME RULES & 5K PEDAGOGICAL ENGINE RULES

## 1. Mô hình học tập 5K (Bắt buộc cho mọi module di sản)

1. **K1 — KHỞI HÀNH (Engagement):** Tiếp nhận bối cảnh, vấn đề lịch sử, câu hỏi trọng tâm và nhiệm vụ.
2. **K2 — KHÁM PHÁ (Exploration):** Quan sát, khai thác hình ảnh, hiện vật, bản đồ và tư liệu lịch sử.
3. **K3 — KIẾN TẠO (Knowledge Construction):** Phân tích, so sánh, giải mã, kết nối thông tin và xây dựng kiến thức.
4. **K4 — KIỂM CHỨNG (Verification):** Thực hiện nhiệm vụ đánh giá, đối chiếu kết quả và nhận phản hồi.
5. **K5 — KẾT NỐI (Connection):** Vận dụng kiến thức, liên hệ thực tiễn, đề xuất hành động bảo tồn và phát huy giá trị di sản.

## 2. Kiến trúc Heritage Module Engine & Danh mục Huế dự kiến

Toàn bộ di sản sử dụng chung một **Heritage Module Engine** hướng dữ liệu (không hard-code 8 hệ thống riêng). Danh mục dự kiến (ở trạng thái `draft`, có thể chỉnh sửa không đổi kiến trúc):

- `HUE-01`: Đại Nội Huế (*Giải mã Hoàng thành*)
- `HUE-02`: Lăng Khải Định
- `HUE-03`: Chùa Thiên Mụ
- `HUE-04`: Nhã nhạc cung đình
- `HUE-05`: Làng tranh Sình
- `HUE-06`: Làng hoa giấy Thanh Tiên
- `HUE-07`: Nghề làm nón Huế
- `HUE-08`: Nghề đúc đồng Huế

- Ngưỡng điểm tự động `70%` chỉ là giá trị cấu hình đề xuất (`minimumAutoScore`), có thể điều chỉnh theo từng module.
- **Quy tắc xuất bản:** Không đưa module sang `published` nếu thiếu học liệu/nhiệm vụ, thiếu nguồn tham khảo (`references`) hoặc chưa có xác nhận kiểm duyệt (`reviewStatus === 'approved'`).

## 3. Bộ máy nhiệm vụ (Mission Engine — 12 loại tương tác)

`HOTSPOT_EXPLORATION`, `MULTIPLE_CHOICE`, `MULTIPLE_SELECT`, `MATCHING`, `DRAG_AND_DROP`, `TIMELINE_ORDERING`, `IMAGE_ANALYSIS`, `EVIDENCE_COLLECTION`, `AUDIO_RECOGNITION`, `CRAFT_SIMULATION`, `SHORT_ANSWER`, `OPEN_ENDED_RESPONSE`.

## 4. Quy tắc trạng thái & vận hành hành trình

### Trạng thái nhiệm vụ (`MissionStatus`)
`NOT_STARTED` → `IN_PROGRESS` → `SUBMITTED` → (`PENDING_REVIEW` | `NEEDS_REVISION` | `PASSED`) → `COMPLETED`.

### Trạng thái di sản (`HeritageStatus`)
`LOCKED` | `AVAILABLE` | `IN_PROGRESS` | `COMPLETED`.

### Các quy tắc bất biến
- Người chơi chỉ nhận **một Hộ chiếu Di sản chính duy nhất**.
- **Không nhân đôi con dấu** của cùng một di sản.
- **Không tự cấp con dấu** khi chưa hoàn thành đủ chặng 5K bắt buộc hoặc có nhiệm vụ chưa đạt/đang chờ duyệt.
- Nhiệm vụ yêu cầu giáo viên đánh giá phải chuyển sang `PENDING_REVIEW`.
- Cho phép làm lại nhiệm vụ và ghi nhận đầy đủ lịch sử các lần thực hiện (`attemptNumber`).
- Lưu tiến độ sau từng nhiệm vụ; không mất dữ liệu khi tải lại trang (lưu cục bộ ở giai đoạn đầu; đồng bộ đa thiết bị hoàn thiện ở PHASE 14 khi có backend).
- Không tự chuyển cảnh khi người chơi chưa hoàn thành điều kiện.
- Thành tích **Khám phá tự do** (`FREE_EXPLORATION`) và kết quả **Hành trình được giao** (`ASSIGNED_JOURNEY`) luôn được phân biệt.

## 5. Quy tắc hiển thị Bản đồ & Túi đồ (Bắt buộc giữ xuyên suốt các phase)

- **Bản đồ Huế:** Chỉ hiển thị **8 điểm đánh số**, không ghi trực tiếp tên di sản trên bản đồ. Tên di sản chỉ xuất hiện khi người chơi lựa chọn và bắt đầu khám phá.
- **Túi đồ (Inventory):** Chỉ hiển thị con dấu khi người chơi mở **danh mục tích lũy**.
