import { Link } from 'react-router-dom';
import { Clock, ArrowLeft } from 'lucide-react';
import { ROUTES } from '../../../constants/routes';

interface PendingModuleProps {
  title: string;
  phaseTarget: string;
  description: string;
}

function AdminPendingModuleView({ title, phaseTarget, description }: PendingModuleProps) {
  return (
    <section className="rounded-2xl border border-[#e3dac7] bg-white p-6 shadow-xs sm:p-8">
      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e5d2a4] bg-[#fcf6e8] px-3 py-1 text-xs font-semibold text-[#7b5716]">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Đang phát triển theo lộ trình ({phaseTarget})</span>
      </div>

      <h2 className="mt-4 font-display text-xl font-bold text-[#1a4d3a]">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4f5e56]">{description}</p>

      <div className="mt-5 rounded-xl border border-dashed border-[#dfd6c3] bg-[#faf8f2] p-4 text-xs text-[#64736b]">
        Module này đã được đăng ký sẵn trong kiến trúc Super Admin Portal (PHASE 03.2) để bảo đảm
        tính thống nhất của hệ thống định tuyến và phân quyền RBAC. Hệ thống không tạo dữ liệu giả
        trước khi phase nghiệp vụ tương ứng được triển khai.
      </div>

      <div className="mt-6">
        <Link
          to={ROUTES.ADMIN_DASHBOARD}
          className="inline-flex items-center gap-1.5 rounded-xl bg-heritage-green px-4 py-2 text-xs font-semibold text-white hover:bg-heritage-green-light"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại Tổng quan hệ thống</span>
        </Link>
      </div>
    </section>
  );
}

export function AdminClassesPage() {
  return (
    <AdminPendingModuleView
      title="Quản lý lớp học toàn hệ thống"
      phaseTarget="PHASE 13 — LMS & Class Management"
      description="Module quản trị danh sách lớp học, mã tham gia và phân công giáo viên phụ trách sẽ được kích hoạt khi triển khai phân hệ LMS."
    />
  );
}

export function AdminHeritagesPage() {
  return (
    <AdminPendingModuleView
      title="Quản lý kho di sản 5K"
      phaseTarget="PHASE 09–10 — Heritage Module Engine"
      description="Module kiểm duyệt, xuất bản và quản trị danh mục địa điểm di sản toàn quốc sẽ được kích hoạt khi triển khai Heritage Module Engine."
    />
  );
}

export function AdminMissionsPage() {
  return (
    <AdminPendingModuleView
      title="Quản lý ngân hàng nhiệm vụ"
      phaseTarget="PHASE 11 — Mission Engine"
      description="Module kiểm duyệt nhiệm vụ học tập 5K và chuẩn đánh giá rubric toàn hệ thống sẽ được kích hoạt ở PHASE 11."
    />
  );
}

export function AdminAssetsPage() {
  return (
    <AdminPendingModuleView
      title="Quản lý tài nguyên đồ họa & âm thanh"
      phaseTarget="PHASE 09–12 — Asset Management"
      description="Module quản trị kho tài nguyên minh họa 2D/Chibi, bản đồ đã kiểm chứng chủ quyền và âm thanh học liệu sẽ được mở khi tích hợp kho tài nguyên."
    />
  );
}

export function AdminReportsPage() {
  return (
    <AdminPendingModuleView
      title="Báo cáo & thống kê giáo dục"
      phaseTarget="PHASE 13 — Reports & Analytics"
      description="Module tổng hợp báo cáo tiến độ hoàn thành hành trình 5K và xuất dữ liệu đánh giá cấp trường sẽ được triển khai đồng bộ với LMS."
    />
  );
}

export function AdminSettingsPage() {
  return (
    <AdminPendingModuleView
      title="Cài đặt nền tảng mở rộng"
      phaseTarget="PHASE 14 — System Configuration"
      description="Các tham số bảo mật, ngưỡng hoạt động gần đây và thời hạn phiên đã hoạt động trực tiếp tại mục Bảo mật & Nhật ký (/admin/security). Các cấu hình mở rộng khác sẽ bổ sung ở PHASE 14."
    />
  );
}
