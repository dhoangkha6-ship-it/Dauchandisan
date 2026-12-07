import { useParams } from 'react-router-dom';
import { ROUTE_REGISTRY, ROUTES } from '../../constants/routes';
import { PagePlaceholder, type RelatedLink } from '../../components/common/PagePlaceholder';
import { EmptyState } from '../../components/feedback/EmptyState';

function getRouteMeta(code: string) {
  const found = ROUTE_REGISTRY.find((r) => r.code === code);
  if (!found) {
    throw new Error(`Missing route metadata for code ${code}`);
  }
  return found;
}

const TEACHER_LINKS: RelatedLink[] = [
  { code: 'T01', label: 'Tổng quan', to: ROUTES.TEACHER_DASHBOARD },
  { code: 'T02', label: 'Quản lý lớp', to: ROUTES.TEACHER_CLASSES },
  { code: 'T03', label: 'Chi tiết lớp (mẫu)', to: '/teacher/classes/CLASS-DRAFT-01' },
  { code: 'T04', label: 'Kho di sản', to: ROUTES.TEACHER_HERITAGES },
  { code: 'T05', label: 'Biên tập di sản (HUE-01)', to: '/teacher/heritages/edit/HUE-01' },
  { code: 'T06', label: 'Ngân hàng nhiệm vụ', to: ROUTES.TEACHER_MISSIONS },
  { code: 'T07', label: 'Thiết kế nhiệm vụ', to: ROUTES.TEACHER_MISSION_CREATE },
  { code: 'T08', label: 'Giao hành trình', to: ROUTES.TEACHER_ASSIGNMENTS },
  { code: 'T09', label: 'Đánh giá', to: ROUTES.TEACHER_ASSESSMENT },
  { code: 'T10', label: 'Báo cáo', to: ROUTES.TEACHER_REPORTS },
  { code: 'T11', label: 'Trợ lý AI', to: ROUTES.TEACHER_AI_ASSISTANT },
  { code: 'T12', label: 'Cài đặt', to: ROUTES.TEACHER_SETTINGS },
];

function TeacherRoutePlaceholder({
  code,
  backTo,
  backLabel,
  paramId,
  extra,
}: {
  code: string;
  backTo: string;
  backLabel: string;
  paramId?: string;
  extra?: React.ReactNode;
}) {
  const meta = getRouteMeta(code);
  const title = paramId ? `${meta.name} (${paramId})` : meta.name;

  return (
    <PagePlaceholder
      moduleCode={meta.code}
      moduleName={title}
      purpose={meta.purpose}
      phaseTarget={meta.phaseTarget}
      sceneId={meta.sceneId}
      backTo={backTo}
      backLabel={backLabel}
      surface="teacher"
      contentPendingNote="Không tạo danh sách học sinh, điểm số hoặc dữ liệu thực nghiệm giả trong PHASE 01. Dữ liệu thật sẽ được kết nối khi hoàn thiện PHASE 13 & PHASE 14."
      relatedLinks={TEACHER_LINKS.filter((l) => l.code !== code).slice(0, 6)}
      extra={extra}
    />
  );
}

export function TeacherDashboardPage() {
  return (
    <TeacherRoutePlaceholder
      code="T01"
      backTo={ROUTES.HOME}
      backLabel="Về trang mở đầu (P00)"
      extra={
        <EmptyState
          title="Chưa có dữ liệu lớp học và báo cáo"
          description="Teacher Dashboard chỉ khởi tạo khung giao diện quản lý và điều hướng trong PHASE 01. Không hiển thị số liệu học sinh giả."
        />
      }
    />
  );
}

export function TeacherClassesPage() {
  return (
    <TeacherRoutePlaceholder
      code="T02"
      backTo={ROUTES.TEACHER_DASHBOARD}
      backLabel="Về Tổng quan (T01)"
    />
  );
}

export function TeacherClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <TeacherRoutePlaceholder
      code="T03"
      paramId={id}
      backTo={ROUTES.TEACHER_CLASSES}
      backLabel="Về Quản lý lớp (T02)"
    />
  );
}

export function TeacherHeritagesPage() {
  return (
    <TeacherRoutePlaceholder
      code="T04"
      backTo={ROUTES.TEACHER_DASHBOARD}
      backLabel="Về Tổng quan (T01)"
    />
  );
}

export function TeacherHeritageEditPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <TeacherRoutePlaceholder
      code="T05"
      paramId={id}
      backTo={ROUTES.TEACHER_HERITAGES}
      backLabel="Về Kho di sản (T04)"
    />
  );
}

export function TeacherMissionsPage() {
  return (
    <TeacherRoutePlaceholder
      code="T06"
      backTo={ROUTES.TEACHER_DASHBOARD}
      backLabel="Về Tổng quan (T01)"
    />
  );
}

export function TeacherMissionCreatePage() {
  return (
    <TeacherRoutePlaceholder
      code="T07"
      backTo={ROUTES.TEACHER_MISSIONS}
      backLabel="Về Ngân hàng nhiệm vụ (T06)"
    />
  );
}

export function TeacherAssignmentsPage() {
  return (
    <TeacherRoutePlaceholder
      code="T08"
      backTo={ROUTES.TEACHER_DASHBOARD}
      backLabel="Về Tổng quan (T01)"
    />
  );
}

export function TeacherAssessmentPage() {
  return (
    <TeacherRoutePlaceholder
      code="T09"
      backTo={ROUTES.TEACHER_DASHBOARD}
      backLabel="Về Tổng quan (T01)"
    />
  );
}

export function TeacherReportsPage() {
  return (
    <TeacherRoutePlaceholder
      code="T10"
      backTo={ROUTES.TEACHER_DASHBOARD}
      backLabel="Về Tổng quan (T01)"
    />
  );
}

export function TeacherAIAssistantPage() {
  return (
    <TeacherRoutePlaceholder
      code="T11"
      backTo={ROUTES.TEACHER_DASHBOARD}
      backLabel="Về Tổng quan (T01)"
      extra={
        <EmptyState
          badgeText="AI LAYER RESERVED — PHASE 15"
          title="AI Integration Layer chưa kích hoạt"
          description="Trong PHASE 01, lớp AI chỉ tồn tại ở dạng TypeScript interface dự phòng và tuyệt đối không gửi dữ liệu hay gọi API AI bên ngoài."
        />
      }
    />
  );
}

export function TeacherSettingsPage() {
  return (
    <TeacherRoutePlaceholder
      code="T12"
      backTo={ROUTES.TEACHER_DASHBOARD}
      backLabel="Về Tổng quan (T01)"
    />
  );
}
