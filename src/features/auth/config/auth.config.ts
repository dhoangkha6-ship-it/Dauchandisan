import type { AuthPortalRole } from '../types/auth.types';

/**
 * Official PHASE 03.2 Unified Authentication configuration.
 * References the exact user-provided Chibi 3D-Look artworks directly.
 */
export const AUTH_CONFIG = {
  sceneId: 'SC-02',
  backendStatus: 'CONNECTED' as const,
  assets: {
    welcomeBackdrop: '/assets/aistudio/trang-chu_bc378589.png',
    studentArtwork: '/assets/aistudio/hoc-sinh-khong-logo_b6987d3e.png',
    teacherArtwork: '/assets/aistudio/giao-vien-khong-logo_0f800a93.png',
  },
  copy: {
    brandName: 'Dấu chân di sản',
  },
  messages: {
    teacherPendingVerification: 'Tài khoản đang chờ xác nhận.',
    teacherRoleMismatch: 'Tài khoản chưa được cấp quyền giáo viên.',
    studentRoleMismatch:
      'Tài khoản này thuộc vai trò giáo viên. Vui lòng chọn vai trò Giáo viên để đăng nhập.',
    accountSuspended: 'Tài khoản đang bị tạm khóa. Vui lòng liên hệ quản trị viên.',
    sessionExpired: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.',
  },
} as const;

export function parseAuthPortalRole(rawRole: string | null): AuthPortalRole | 'INVALID' | null {
  if (rawRole === null || rawRole === '') return null;
  if (rawRole === 'student' || rawRole === 'teacher') return rawRole;
  return 'INVALID';
}
