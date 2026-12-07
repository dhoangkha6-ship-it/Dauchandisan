# SYSTEM ARCHITECTURE — DẤU CHÂN DI SẢN

## 1. Kiến trúc công nghệ nền tảng (PHASE 01)

- **Frontend Framework:** React 19 + TypeScript + Vite 8.
- **Routing:** React Router (`react-router-dom`) với 32 tuyến nghiệp vụ và 3 tuyến xử lý lỗi kỹ thuật.
- **Styling:** Tailwind CSS v4 + Design System Tokens (`src/styles/tokens.css`).
- **State Management:** Zustand (`src/stores/*`) tách biệt thành 6 store chuyên trách.
- **Định hướng đồ họa:** 2D chất lượng cao (SVG, CSS Animation, tài nguyên 2D đa lớp parallax). **Không sử dụng Three.js, WebGL hoặc dựng hình 3D phức tạp.**
- **Backend & Database (dự kiến PHASE 14):** Định nghĩa bằng Repository & Service interfaces; chưa kết nối database bên ngoài trong PHASE 01.

## 2. Kiến trúc 6 lớp (Six-Layer Architecture)

1. **Lớp 1 — Presentation Layer (`src/layouts`, `src/components`, `src/pages`, `src/styles`)**
   - Tách biệt 4 layout: `PublicLayout`, `StudentLayout`, `GameLayout` (khung 2D đa lớp + HUD), và `TeacherLayout` (giao diện quản lý khoa học, phi-RPG).
   - Hệ thống Design Tokens và 21 component nền tảng.
2. **Lớp 2 — Application Layer (`src/app/router`, `src/app/guards`, `src/app/providers`, `src/app/config`, `src/stores`)**
   - Quản lý điều hướng, `ProtectedRoute`, `RoleGuard`, phiên làm việc và chuyển đổi phân cảnh.
3. **Lớp 3 — Domain Layer (`src/domain/types`, `src/domain/models`, `src/domain/policies`)**
   - Chứa quy tắc thuần túy (pure functions) cho mô hình 5K, chuyển trạng thái nhiệm vụ, cấp con dấu, kiểm duyệt xuất bản di sản, phân tách tiến độ Free/Assigned và phân quyền RBAC.
4. **Lớp 4 — Data Layer (`src/repositories`, `src/data`)**
   - Hợp đồng Repository cho 17 bảng dữ liệu và danh mục di sản nháp (`status: draft`, không có dữ liệu lịch sử giả).
5. **Lớp 5 — Service Layer (`src/services/contracts.ts`)**
   - Hợp đồng cho 8 dịch vụ backend: Authentication, Heritage, Mission, Progress, Reward, Classroom, Assessment, Storage.
6. **Lớp 6 — AI Integration Layer (`src/services/ai/aiService.interface.ts`)**
   - Chỉ tồn tại dưới dạng interface dự phòng và stub vô hiệu hóa (`isEnabled: false`). Không gọi API AI trong PHASE 01.

## 3. Nguyên tắc kiến trúc tuân thủ

- Modular Architecture & Separation of Concerns.
- Single Source of Truth (`src/constants/routes.ts`, `src/domain/*`).
- Data-driven Heritage Module Engine & Mission Engine (không hard-code 8 hệ thống di sản riêng lẻ).
- Role-based Access Control (RBAC) & Privacy by Design.
- Responsive Design, Accessibility và Progressive Enhancement.
