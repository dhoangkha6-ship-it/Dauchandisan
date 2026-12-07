import { ROUTES } from '../../../constants/routes';
import { PassportStatus, UserRole } from '../../../domain/types/enums';
import type { ExploreContextSnapshot, FrameDimensions } from '../types/welcome.types';

/**
 * Pure navigation resolver for the "Khám phá" button (Section 8).
 * Enforces the official User Flow without ever skipping mandatory onboarding steps:
 * - Unauthenticated -> /welcome (role selection)
 * - Teacher -> /teacher/dashboard
 * - Student -> character creation -> school -> library/passport -> last student route or world map
 */
export function resolveExploreDestination(context: ExploreContextSnapshot): string {
  if (context.authStatus === 'UNAUTHENTICATED' || !context.role) {
    return ROUTES.AUTH;
  }

  if (context.role === UserRole.SUPER_ADMIN) {
    return ROUTES.ADMIN_DASHBOARD;
  }

  if (context.role === UserRole.TEACHER) {
    return ROUTES.TEACHER_DASHBOARD;
  }

  // Student mandatory initialization order (never bypass character creation or school/library passport)
  if (!context.characterInitialized) {
    return ROUTES.STUDENT_CHARACTER;
  }

  if (context.passportStatus !== PassportStatus.ISSUED) {
    if (context.lastVisitedRoute === ROUTES.STUDENT_LIBRARY) {
      return ROUTES.STUDENT_LIBRARY;
    }
    return ROUTES.STUDENT_SCHOOL;
  }

  if (context.lastVisitedRoute && context.lastVisitedRoute.startsWith('/student/')) {
    return context.lastVisitedRoute;
  }

  return ROUTES.STUDENT_WORLD_MAP;
}

/**
 * Pure containment math guaranteeing the 1672 × 941 reference frame fits inside any
 * viewport without stretching or uncontrolled object-fit: cover cropping.
 */
export function computeContainedFrameDimensions(
  viewportWidth: number,
  viewportHeight: number,
  refWidth: number,
  refHeight: number,
): FrameDimensions {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);
  const scale = Math.min(safeW / refWidth, safeH / refHeight);
  return {
    width: Math.round(refWidth * scale * 100) / 100,
    height: Math.round(refHeight * scale * 100) / 100,
    scale,
  };
}
