# DẤU CHÂN DI SẢN (HERITAGE FOOTPRINTS)

> **Mỗi dấu chân – Một câu chuyện – Một di sản.**

Nền tảng giáo dục di sản số dạng **Educational Adventure Web Game (2D)** kết hợp **Learning Management System (LMS)** thu gọn, phát triển cho học sinh THCS và giáo viên (đơn vị triển khai ban đầu: **FPT School Huế**).

## Trạng thái hiện tại: `PHASE 01 — SYSTEM FOUNDATION`

Dự án hiện hoàn thành nền tảng kiến trúc kỹ thuật 6 lớp, hệ thống điều hướng 32 tuyến nghiệp vụ (dạng placeholder), 4 layout tách biệt, Design System tokens, 21 component nền tảng, 6 Zustand stores, mô hình dữ liệu 5K/Mission/17 bảng DB, các contract dịch vụ và tài liệu kỹ thuật.

> **Lưu ý phạm vi:** Trong PHASE 01 chưa triển khai đồ họa hoàn chỉnh các phân cảnh (`SC-01..SC-15`), chưa tích hợp nội dung lịch sử, chưa kết nối cơ sở dữ liệu ngoài và chưa gọi API AI.

## Lệnh phát triển & kiểm thử

```bash
npm run dev      # Khởi chạy ứng dụng trên cổng 3000
npm run lint     # Kiểm tra kiểu TypeScript (tsc --noEmit)
npm run build    # Đóng gói bản build production với Vite
npx --yes tsx --test src/tests/*.test.ts  # Chạy bộ unit test kiến trúc & domain policies
```

## Tài liệu kỹ thuật (`/docs` — 14 tài liệu + `README.md`)

- `docs/PROJECT_OVERVIEW.md` — Tổng quan dự án & triết lý giáo dục
- `docs/ARCHITECTURE.md` — Kiến trúc 6 lớp & nguyên tắc kỹ thuật
- `docs/SITEMAP.md` — Sơ đồ 32 tuyến nghiệp vụ & trang lỗi
- `docs/USER_FLOW.md` — Luồng Học sinh (lần đầu / quay lại) & Giáo viên
- `docs/DESIGN_SYSTEM.md` — Tokens, bảng màu tham chiếu & component nền tảng
- `docs/DATA_SCHEMA.md` — Mô hình đề xuất 17 bảng dữ liệu
- `docs/GAME_RULES.md` — Mô hình 5K, Mission Engine & quy tắc vận hành
- `docs/ASSET_MANIFEST.md` — Kiểm kê & quản trị tài nguyên 2D, quy tắc bản đồ/nhân vật
- `docs/ROADMAP.md` — Lộ trình chính thức 18 phase
- `docs/SECURITY.md` — Phân quyền RBAC, bảo mật & Development Mode
- `docs/PROJECT_STATUS.md` — Nhật ký trạng thái dự án
- `docs/AUDIT_REPORT.md` — Báo cáo kiểm định hệ thống PHASE 01.1
- `docs/ACCEPTANCE_TESTS.md` — Minh chứng kiểm thử & bảng nghiệm thu 12 tiêu chí
- `docs/CHANGELOG.md` — Lịch sử thay đổi phiên bản
