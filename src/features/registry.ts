import { ROUTES } from '../constants/routes';

export interface FeatureModuleDescriptor {
  id: string;
  directory: string;
  responsibility: string;
  ownedRoutes: string[];
  targetPhase: string;
  status: 'NOT_IMPLEMENTED' | 'TECHNICAL_PREVIEW_PENDING_VISUAL';
}

/**
 * Feature-based architecture registry for planned domain feature modules.
 * Enforces explicit ownership boundaries so modules do not reach across responsibilities.
 */
export const FEATURE_MODULE_REGISTRY: readonly FeatureModuleDescriptor[] = [
  {
    id: 'welcome',
    directory: 'src/features/welcome',
    responsibility:
      'Phân cảnh mở đầu SC-01 (kiến trúc 2.5D đa lớp, parallax, hiệu ứng khí quyển, thanh điều hướng & CTA độc lập).',
    ownedRoutes: [ROUTES.HOME],
    targetPhase: 'PHASE 02 / 03–04',
    status: 'TECHNICAL_PREVIEW_PENDING_VISUAL',
  },
  {
    id: 'auth',
    directory: 'src/features/auth',
    responsibility:
      'Xác thực tài khoản tích hợp SC-02 (/auth, /admin/login, tương thích /welcome, /login, /register kết nối backend SQLite).',
    ownedRoutes: [ROUTES.AUTH, ROUTES.WELCOME, ROUTES.LOGIN, ROUTES.REGISTER, ROUTES.ADMIN_LOGIN],
    targetPhase: 'PHASE 03.2',
    status: 'TECHNICAL_PREVIEW_PENDING_VISUAL',
  },
  {
    id: 'character',
    directory: 'src/features/character',
    responsibility:
      'Phòng khởi tạo nhân vật 16:9 SC-03 (Nam/Nữ áo cam đồng phục sạch không logo, phụ kiện đa lớp, animation & lưu SQLite).',
    ownedRoutes: [ROUTES.STUDENT_CHARACTER],
    targetPhase: 'PHASE 04',
    status: 'TECHNICAL_PREVIEW_PENDING_VISUAL',
  },
  {
    id: 'school',
    directory: 'src/features/school',
    responsibility:
      'Phân cảnh 2.5D FPT School Huế (SC-04): di chuyển Point-and-Click/WASD, collision, phối cảnh, Depth Sorting, NPC Cô giáo, nhiệm vụ INTRO-SCHOOL-001 & lối vào Thư viện.',
    ownedRoutes: [ROUTES.STUDENT_SCHOOL],
    targetPhase: 'PHASE 05',
    status: 'TECHNICAL_PREVIEW_PENDING_VISUAL',
  },
  {
    id: 'library',
    directory: 'src/features/library',
    responsibility:
      'Phân cảnh 2.5D Thư viện (SC-05/SC-06): di chuyển Point-and-Click/WASD, Y-depth sorting, Quản thủ thư viện, nhiệm vụ INTRO-LIBRARY-001, cấp Hộ chiếu Di sản & mở khóa Bản đồ Việt Nam.',
    ownedRoutes: [ROUTES.STUDENT_LIBRARY],
    targetPhase: 'PHASE 06',
    status: 'TECHNICAL_PREVIEW_PENDING_VISUAL',
  },
  {
    id: 'world-map',
    directory: 'src/features/world-map',
    responsibility: 'Bản đồ Việt Nam được kiểm chứng chủ quyền (bao gồm Hoàng Sa, Trường Sa).',
    ownedRoutes: [ROUTES.STUDENT_WORLD_MAP],
    targetPhase: 'PHASE 07',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'regional-map',
    directory: 'src/features/regional-map',
    responsibility: 'Bản đồ Huế gồm 8 điểm đánh số (ẩn tên di sản cho đến khi người chơi chọn).',
    ownedRoutes: [ROUTES.STUDENT_MAP_HUE],
    targetPhase: 'PHASE 08',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'heritage',
    directory: 'src/features/heritage',
    responsibility: 'Heritage Module Engine dùng chung theo mô hình học tập 5K.',
    ownedRoutes: [ROUTES.STUDENT_HERITAGE, ROUTES.TEACHER_HERITAGES, ROUTES.TEACHER_HERITAGE_EDIT],
    targetPhase: 'PHASE 09–10',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'missions',
    directory: 'src/features/missions',
    responsibility: 'Mission Engine hỗ trợ 12 kiểu tương tác tái sử dụng giữa các di sản.',
    ownedRoutes: [ROUTES.STUDENT_MISSION, ROUTES.STUDENT_RESULT, ROUTES.TEACHER_MISSIONS, ROUTES.TEACHER_MISSION_CREATE],
    targetPhase: 'PHASE 11',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'passport',
    directory: 'src/features/passport',
    responsibility:
      'Hộ chiếu Di sản duy nhất (sách điện tử 2 trang, mã DCDS-HUE-XXXXXX, 8 ô dấu Huế trống sẵn sàng cho PHASE 09+, cấp phát idempotent trên SQLite).',
    ownedRoutes: [ROUTES.STUDENT_PASSPORT],
    targetPhase: 'PHASE 06',
    status: 'TECHNICAL_PREVIEW_PENDING_VISUAL',
  },
  {
    id: 'inventory',
    directory: 'src/features/inventory',
    responsibility: 'Túi đồ trang phục, vật phẩm (chỉ hiển thị con dấu ở danh mục tích lũy).',
    ownedRoutes: [ROUTES.STUDENT_INVENTORY],
    targetPhase: 'PHASE 12',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'achievements',
    directory: 'src/features/achievements',
    responsibility: 'Tổng hợp thành tích và mốc năng lực di sản.',
    ownedRoutes: [ROUTES.STUDENT_ACHIEVEMENTS],
    targetPhase: 'PHASE 12',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'journal',
    directory: 'src/features/journal',
    responsibility: 'Nhật ký học tập và sản phẩm phản tư K5 Kết nối.',
    ownedRoutes: [ROUTES.STUDENT_JOURNAL],
    targetPhase: 'PHASE 12',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'classroom',
    directory: 'src/features/classroom',
    responsibility: 'Quản lý lớp học và danh sách thành viên thuộc phạm vi giáo viên phụ trách.',
    ownedRoutes: [ROUTES.TEACHER_DASHBOARD, ROUTES.TEACHER_CLASSES, ROUTES.TEACHER_CLASS_DETAIL],
    targetPhase: 'PHASE 13',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'assignments',
    directory: 'src/features/assignments',
    responsibility: 'Giao và theo dõi hành trình học tập (tách biệt dữ liệu với Khám phá tự do).',
    ownedRoutes: [ROUTES.STUDENT_ASSIGNMENTS, ROUTES.TEACHER_ASSIGNMENTS],
    targetPhase: 'PHASE 13',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'assessment',
    directory: 'src/features/assessment',
    responsibility: 'Đánh giá rubric, duyệt nhiệm vụ PENDING_REVIEW và gửi nhận xét.',
    ownedRoutes: [ROUTES.TEACHER_ASSESSMENT],
    targetPhase: 'PHASE 13',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'reports',
    directory: 'src/features/reports',
    responsibility: 'Tổng hợp báo cáo tiến độ và kết quả theo lớp học/di sản.',
    ownedRoutes: [ROUTES.TEACHER_REPORTS],
    targetPhase: 'PHASE 13',
    status: 'NOT_IMPLEMENTED',
  },
  {
    id: 'ai-assistant',
    directory: 'src/features/ai-assistant',
    responsibility: 'Module dự phòng hỗ trợ học liệu qua lớp AI phía máy chủ (không PII).',
    ownedRoutes: [ROUTES.TEACHER_AI_ASSISTANT],
    targetPhase: 'PHASE 15',
    status: 'NOT_IMPLEMENTED',
  },
];
