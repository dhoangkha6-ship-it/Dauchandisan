import { ROUTES } from '../constants/routes';

export function buildHeritageRoute(heritageId: string): string {
  return ROUTES.STUDENT_HERITAGE.replace(':id', encodeURIComponent(heritageId));
}

export function buildMissionRoute(missionId: string): string {
  return ROUTES.STUDENT_MISSION.replace(':id', encodeURIComponent(missionId));
}

export function buildResultRoute(resultId: string): string {
  return ROUTES.STUDENT_RESULT.replace(':id', encodeURIComponent(resultId));
}

export function buildTeacherClassDetailRoute(classId: string): string {
  return ROUTES.TEACHER_CLASS_DETAIL.replace(':id', encodeURIComponent(classId));
}

export function buildTeacherHeritageEditRoute(heritageId: string): string {
  return ROUTES.TEACHER_HERITAGE_EDIT.replace(':id', encodeURIComponent(heritageId));
}

/**
 * Official ordered Student First-Time User Flow sequence (Section 10 / Section 7).
 * Must not be reordered without architectural approval.
 */
export const OFFICIAL_STUDENT_FIRST_TIME_FLOW = [
  { step: 1, label: 'Trang mở đầu', route: ROUTES.HOME },
  { step: 2, label: 'Lựa chọn vai trò', route: ROUTES.WELCOME },
  { step: 3, label: 'Đăng nhập', route: ROUTES.LOGIN },
  { step: 4, label: 'Tạo nhân vật', route: ROUTES.STUDENT_CHARACTER },
  { step: 5, label: 'FPT School Huế', route: ROUTES.STUDENT_SCHOOL },
  { step: 6, label: 'Thư viện & Nhận hộ chiếu', route: ROUTES.STUDENT_LIBRARY },
  { step: 7, label: 'Bản đồ Việt Nam', route: ROUTES.STUDENT_WORLD_MAP },
  { step: 8, label: 'Bản đồ Huế', route: ROUTES.STUDENT_MAP_HUE },
  { step: 9, label: 'Điểm khám phá & Hành trình 5K', route: ROUTES.STUDENT_HERITAGE },
  { step: 10, label: 'Hoàn thành nhiệm vụ', route: ROUTES.STUDENT_MISSION },
  { step: 11, label: 'Kết quả & Nhận con dấu', route: ROUTES.STUDENT_RESULT },
  { step: 12, label: 'Cập nhật Hộ chiếu', route: ROUTES.STUDENT_PASSPORT },
  { step: 13, label: 'Cập nhật Túi đồ', route: ROUTES.STUDENT_INVENTORY },
  { step: 14, label: 'Trở về Bản đồ Huế', route: ROUTES.STUDENT_MAP_HUE },
] as const;
