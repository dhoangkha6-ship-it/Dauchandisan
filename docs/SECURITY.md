# SECURITY, RBAC & PRIVACY BY DESIGN

## 1. Phân quyền theo vai trò (Role-Based Access Control)

Hệ thống định nghĩa 3 vai trò chính thức (`UserRole`):
- **`STUDENT`:** Chỉ truy cập dữ liệu cá nhân (nhân vật, hộ chiếu, túi đồ, nhật ký) và các hành trình được phép sử dụng (`/student/*`).
- **`TEACHER`:** Chỉ truy cập lớp học, bài giao và dữ liệu học sinh thuộc phạm vi lớp phụ trách (`/teacher/*`).
- **`ADMIN`:** Quản trị hệ thống theo chính sách được thiết lập.

### Nguyên tắc bảo mật xác thực
- **Tuyệt đối không cấp quyền `TEACHER` chỉ vì người dùng chọn vai trò giáo viên trên giao diện.** Quyền vai trò phải được xác thực từ nguồn tin cậy phía máy chủ khi tích hợp backend ở PHASE 14.
- Các store phía client (`useSessionStore`, `usePassportStore`, `useJourneyStore`) **không bao giờ** là nguồn xác thực quyền truy cập hoặc kết quả học tập chính thức.

## 2. Bảo vệ khóa bí mật & dữ liệu cá nhân (Privacy by Design)

- Không lưu API keys trong mã nguồn frontend (không dùng tiền tố `VITE_` cho khóa bí mật).
- Không hard-code mật khẩu, token hay thông tin xác thực trong mã nguồn.
- **Quy tắc bảo vệ dữ liệu học sinh khi tích hợp AI (PHASE 15):** Tuyệt đối không gửi họ tên, hình ảnh cá nhân, điểm số hoặc bất kỳ thông tin định danh cá nhân (PII) nào của học sinh đến dịch vụ AI bên ngoài. Interface `SanitizedEducationalContext` trong `src/services/ai/aiService.interface.ts` chỉ chấp nhận ngữ cảnh học liệu đã ẩn danh.

## 3. Chính sách Development Mode (PHASE 01)

Trước khi có backend ở PHASE 14, hệ thống chỉ cung cấp **Development Mode** để kiểm thử routing, 4 layout, `ProtectedRoute` và `RoleGuard`:
- Được gắn nhãn công khai `DEVELOPMENT MODE — Kiểm thử routing & layout (không phải xác thực thực tế)`.
- Chỉ sử dụng mã kỹ thuật tối thiểu (`DEV-STUDENT`, `DEV-TEACHER`, `DEV-ADMIN`), không chứa thông tin học sinh thật.
- **Tự động vô hiệu hóa trong bản build production** thông qua hàm `isDevelopmentModePermitted(import.meta.env.DEV, import.meta.env.VITE_ENABLE_DEV_MODE)` trong `src/app/config/appConfig.ts`.
