import { ROUTES } from '../../../constants/routes';
import { UserRole } from '../../../domain/types/enums';
import type {
  LoginInput,
  OwnerBootstrapInput,
  StudentProfileSnapshot,
  StudentRegisterInput,
  TeacherProfileSnapshot,
  TeacherRegisterInput,
  ValidationErrors,
} from '../types/auth.types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,40}$/;
const CLASS_CODE_PATTERN = /^[A-Za-z0-9_/-]{2,16}$/;
const INVITE_CODE_PATTERN = /^[A-Za-z0-9-]{6,24}$/;
const PASSWORD_HAS_LETTER = /[A-Za-z]/;
const PASSWORD_HAS_DIGIT = /\d/;

export function isValidLoginIdentifier(value: string): boolean {
  const trimmed = value.trim();
  return EMAIL_PATTERN.test(trimmed) || USERNAME_PATTERN.test(trimmed);
}

export function validateLoginInput(input: LoginInput): ValidationErrors<'identifier' | 'password'> {
  const errors: ValidationErrors<'identifier' | 'password'> = {};
  const identifier = input.identifier.trim();

  if (!identifier) {
    errors.identifier = 'Vui lòng nhập thông tin đăng nhập.';
  } else if (!isValidLoginIdentifier(identifier)) {
    errors.identifier = 'Tên tài khoản (3–40 ký tự) hoặc email chưa đúng định dạng.';
  }

  if (!input.password) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  } else if (input.password.length < 6) {
    errors.password = 'Mật khẩu cần tối thiểu 6 ký tự.';
  }

  return errors;
}

export function validateStudentRegisterInput(
  input: StudentRegisterInput,
): ValidationErrors<'displayName' | 'identifier' | 'password' | 'confirmPassword' | 'classCode'> {
  const errors: ValidationErrors<
    'displayName' | 'identifier' | 'password' | 'confirmPassword' | 'classCode'
  > = {};

  const displayName = input.displayName.trim();
  const identifier = input.identifier.trim();
  const classCode = (input.classCode ?? '').trim();

  if (!displayName) {
    errors.displayName = 'Vui lòng nhập biệt danh hoặc tên hiển thị.';
  } else if (displayName.length < 2 || displayName.length > 40) {
    errors.displayName = 'Tên hiển thị cần từ 2 đến 40 ký tự.';
  }

  if (!identifier) {
    errors.identifier = 'Vui lòng nhập tên đăng nhập hoặc email.';
  } else if (!isValidLoginIdentifier(identifier)) {
    errors.identifier = 'Tên đăng nhập (không dấu, 3–40 ký tự) hoặc email chưa hợp lệ.';
  }

  if (!input.password) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  } else if (
    input.password.length < 8 ||
    !PASSWORD_HAS_LETTER.test(input.password) ||
    !PASSWORD_HAS_DIGIT.test(input.password)
  ) {
    errors.password = 'Mật khẩu cần ít nhất 8 ký tự, gồm cả chữ cái và chữ số.';
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = 'Vui lòng nhập lại mật khẩu để xác nhận.';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận chưa trùng khớp.';
  }

  if (classCode && !CLASS_CODE_PATTERN.test(classCode)) {
    errors.classCode = 'Mã lớp học gồm 2–16 ký tự chữ, số, dấu gạch ngang hoặc gạch chéo (ví dụ: 6A1, 7A2, HUE-7A1).';
  }

  return errors;
}

export function validateTeacherRegisterInput(
  input: TeacherRegisterInput,
): ValidationErrors<
  'fullName' | 'workEmail' | 'organization' | 'password' | 'confirmPassword' | 'inviteCode'
> {
  const errors: ValidationErrors<
    'fullName' | 'workEmail' | 'organization' | 'password' | 'confirmPassword' | 'inviteCode'
  > = {};

  const fullName = input.fullName.trim();
  const workEmail = input.workEmail.trim();
  const organization = input.organization.trim();
  const inviteCode = (input.inviteCode ?? '').trim();

  if (!fullName) {
    errors.fullName = 'Vui lòng nhập họ và tên.';
  } else if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = 'Họ và tên cần từ 2 đến 80 ký tự.';
  }

  if (!workEmail) {
    errors.workEmail = 'Vui lòng nhập email công việc.';
  } else if (!EMAIL_PATTERN.test(workEmail)) {
    errors.workEmail = 'Địa chỉ email công việc chưa đúng định dạng.';
  }

  if (!organization) {
    errors.organization = 'Vui lòng nhập đơn vị công tác.';
  } else if (organization.length < 2 || organization.length > 100) {
    errors.organization = 'Đơn vị công tác cần từ 2 đến 100 ký tự.';
  }

  if (!input.password) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  } else if (
    input.password.length < 8 ||
    !PASSWORD_HAS_LETTER.test(input.password) ||
    !PASSWORD_HAS_DIGIT.test(input.password)
  ) {
    errors.password = 'Mật khẩu cần ít nhất 8 ký tự, gồm cả chữ cái và chữ số.';
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = 'Vui lòng xác nhận mật khẩu.';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận chưa trùng khớp.';
  }

  if (inviteCode && !INVITE_CODE_PATTERN.test(inviteCode)) {
    errors.inviteCode = 'Định dạng mã mời không hợp lệ (6–24 ký tự chữ, số hoặc dấu gạch ngang).';
  }

  return errors;
}

export function validateOwnerBootstrapInput(
  input: OwnerBootstrapInput,
): ValidationErrors<'email' | 'displayName' | 'password' | 'confirmPassword'> {
  const errors: ValidationErrors<'email' | 'displayName' | 'password' | 'confirmPassword'> = {};
  const email = input.email.trim();
  const displayName = (input.displayName ?? '').trim();

  if (!email) {
    errors.email = 'Vui lòng nhập email quản trị của chủ sở hữu.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Địa chỉ email quản trị chưa đúng định dạng.';
  }

  if (displayName && (displayName.length < 2 || displayName.length > 80)) {
    errors.displayName = 'Tên hiển thị cần từ 2 đến 80 ký tự.';
  }

  if (!input.password) {
    errors.password = 'Vui lòng thiết lập mật khẩu Super Admin.';
  } else if (
    input.password.length < 8 ||
    !PASSWORD_HAS_LETTER.test(input.password) ||
    !PASSWORD_HAS_DIGIT.test(input.password)
  ) {
    errors.password = 'Mật khẩu cần tối thiểu 8 ký tự, gồm cả chữ cái và chữ số.';
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = 'Vui lòng xác nhận mật khẩu.';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Mật khẩu xác nhận chưa trùng khớp.';
  }

  return errors;
}

/**
 * Prevents open redirects and cross-role escalation when restoring a return URL.
 */
export function sanitizeReturnPath(
  candidate: string | null | undefined,
  verifiedRole: UserRole,
): string | null {
  if (!candidate || typeof candidate !== 'string') return null;
  const trimmed = candidate.trim();

  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('://')) {
    return null;
  }

  if (verifiedRole === UserRole.SUPER_ADMIN && trimmed.startsWith('/admin/') && trimmed !== ROUTES.ADMIN_LOGIN) {
    return trimmed;
  }

  if (verifiedRole === UserRole.STUDENT && trimmed.startsWith('/student/')) {
    return trimmed;
  }

  if (verifiedRole === UserRole.TEACHER && trimmed.startsWith('/teacher/')) {
    return trimmed;
  }

  return null;
}

/**
 * Official post-authentication destination resolver (PHASE 03.2 Section 10).
 * Enforces SUPER_ADMIN -> /admin/dashboard, verified TEACHER -> /teacher/dashboard,
 * and mandatory STUDENT onboarding order.
 */
export function resolvePostAuthRedirect(params: {
  verifiedRole: UserRole;
  studentProfile?: StudentProfileSnapshot | null;
  teacherProfile?: TeacherProfileSnapshot | null;
  requestedReturnPath?: string | null;
}): string {
  const { verifiedRole, studentProfile, requestedReturnPath } = params;

  if (verifiedRole === UserRole.SUPER_ADMIN) {
    const safeAdminReturn = sanitizeReturnPath(requestedReturnPath, UserRole.SUPER_ADMIN);
    return safeAdminReturn ?? ROUTES.ADMIN_DASHBOARD;
  }

  if (verifiedRole === UserRole.TEACHER) {
    if (params.teacherProfile && params.teacherProfile.verificationStatus !== 'ACTIVE') {
      return `${ROUTES.AUTH}?role=teacher&status=pending`;
    }
    const safeTeacherReturn = sanitizeReturnPath(requestedReturnPath, UserRole.TEACHER);
    return safeTeacherReturn ?? ROUTES.TEACHER_DASHBOARD;
  }

  if (verifiedRole === UserRole.STUDENT) {
    if (!studentProfile?.characterCreated) {
      return ROUTES.STUDENT_CHARACTER;
    }

    if (!studentProfile.passportReceived) {
      if (studentProfile.schoolIntroCompleted) {
        return ROUTES.STUDENT_LIBRARY;
      }
      return ROUTES.STUDENT_SCHOOL;
    }

    const safeRequested = sanitizeReturnPath(requestedReturnPath, UserRole.STUDENT);
    if (safeRequested && safeRequested !== ROUTES.STUDENT_CHARACTER) {
      return safeRequested;
    }

    const safeLastVisited = sanitizeReturnPath(studentProfile.lastVisitedRoute, UserRole.STUDENT);
    if (safeLastVisited && safeLastVisited !== ROUTES.STUDENT_CHARACTER) {
      return safeLastVisited;
    }

    return ROUTES.STUDENT_WORLD_MAP;
  }

  return ROUTES.AUTH;
}
