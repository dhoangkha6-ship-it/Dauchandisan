import test from 'node:test';
import assert from 'node:assert/strict';
import { ROUTES } from '../constants/routes';
import { PassportStatus, UserRole } from '../domain/types/enums';
import { AUTH_CONFIG, parseAuthPortalRole } from '../features/auth/config/auth.config';
import {
  resolvePostAuthRedirect,
  sanitizeReturnPath,
  validateLoginInput,
  validateOwnerBootstrapInput,
  validateStudentRegisterInput,
  validateTeacherRegisterInput,
} from '../features/auth/validation/auth.validation';
import { useCharacterStore } from '../stores/characterStore';
import { useInventoryStore } from '../stores/inventoryStore';
import { useJourneyStore } from '../stores/journeyStore';
import { usePassportStore } from '../stores/passportStore';
import { useSessionStore } from '../stores/sessionStore';

test('AUTH_CONFIG enforces official Phase 03.2 assets, connected backend status, and zero forbidden names', () => {
  assert.equal(AUTH_CONFIG.sceneId, 'SC-02');
  assert.equal(AUTH_CONFIG.backendStatus, 'CONNECTED');
  assert.equal(AUTH_CONFIG.assets.welcomeBackdrop, '/assets/aistudio/trang-chu_bc378589.png');
  assert.equal(AUTH_CONFIG.assets.studentArtwork, '/assets/aistudio/hoc-sinh-khong-logo_b6987d3e.png');
  assert.equal(AUTH_CONFIG.assets.teacherArtwork, '/assets/aistudio/giao-vien-khong-logo_0f800a93.png');
  assert.equal(AUTH_CONFIG.messages.teacherPendingVerification, 'Tài khoản đang chờ xác nhận.');

  const serialized = JSON.stringify(AUTH_CONFIG);
  for (const forbidden of ['NOVA', 'GIEO', 'AI EDUCAMP']) {
    assert.equal(serialized.includes(forbidden), false);
  }
});

test('parseAuthPortalRole accepts only student/teacher and rejects admin or arbitrary strings', () => {
  assert.equal(parseAuthPortalRole('student'), 'student');
  assert.equal(parseAuthPortalRole('teacher'), 'teacher');
  assert.equal(parseAuthPortalRole(null), null);
  assert.equal(parseAuthPortalRole(''), null);
  assert.equal(parseAuthPortalRole('admin'), 'INVALID');
  assert.equal(parseAuthPortalRole('SUPER_ADMIN'), 'INVALID');
});

test('validateLoginInput, validateStudentRegisterInput, validateTeacherRegisterInput, and validateOwnerBootstrapInput enforce strong rules', () => {
  const emptyLogin = validateLoginInput({ portalRole: 'student', identifier: ' ', password: '' });
  assert.ok(emptyLogin.identifier);
  assert.ok(emptyLogin.password);

  assert.deepEqual(
    validateLoginInput({
      portalRole: 'teacher',
      identifier: 'giaovien@truong.edu.vn',
      password: 'Password123',
    }),
    {},
  );

  const weakStudent = validateStudentRegisterInput({
    displayName: 'A',
    identifier: 'ab',
    password: 'onlyletters',
    confirmPassword: 'different',
    classCode: 'INVALID SPACE!',
  });
  assert.ok(weakStudent.displayName);
  assert.ok(weakStudent.identifier);
  assert.ok(weakStudent.password);
  assert.ok(weakStudent.confirmPassword);
  assert.ok(weakStudent.classCode);

  const validTeacher = validateTeacherRegisterInput({
    fullName: 'Nguyễn Thị Di Sản',
    workEmail: 'gv.lichsu@school.edu.vn',
    organization: 'FPT School Huế',
    password: 'Password123',
    confirmPassword: 'Password123',
    inviteCode: 'GV-HUE-01',
  });
  assert.deepEqual(validTeacher, {});

  const badBootstrap = validateOwnerBootstrapInput({
    email: 'invalid-email',
    password: 'short',
    confirmPassword: 'other',
  });
  assert.ok(badBootstrap.email);
  assert.ok(badBootstrap.password);
  assert.ok(badBootstrap.confirmPassword);

  const goodBootstrap = validateOwnerBootstrapInput({
    email: 'owner@dauchandisan.edu.vn',
    displayName: 'Quản trị viên Dấu chân di sản',
    password: 'StrongPassword2026',
    confirmPassword: 'StrongPassword2026',
  });
  assert.deepEqual(goodBootstrap, {});
});

test('sanitizeReturnPath prevents open redirects and cross-role escalation across STUDENT, TEACHER, and SUPER_ADMIN', () => {
  assert.equal(sanitizeReturnPath('https://evil.example/steal', UserRole.STUDENT), null);
  assert.equal(sanitizeReturnPath('//evil.example', UserRole.SUPER_ADMIN), null);
  assert.equal(sanitizeReturnPath('/admin/dashboard', UserRole.STUDENT), null);
  assert.equal(sanitizeReturnPath('/admin/users', UserRole.TEACHER), null);
  assert.equal(sanitizeReturnPath('/admin/login', UserRole.SUPER_ADMIN), null);

  assert.equal(sanitizeReturnPath('/student/map/hue', UserRole.STUDENT), '/student/map/hue');
  assert.equal(sanitizeReturnPath('/teacher/classes', UserRole.TEACHER), '/teacher/classes');
  assert.equal(sanitizeReturnPath('/admin/users', UserRole.SUPER_ADMIN), '/admin/users');
});

test('resolvePostAuthRedirect routes SUPER_ADMIN, TEACHER, and STUDENT cleanly', () => {
  assert.equal(
    resolvePostAuthRedirect({
      verifiedRole: UserRole.SUPER_ADMIN,
      requestedReturnPath: null,
    }),
    ROUTES.ADMIN_DASHBOARD,
  );

  assert.equal(
    resolvePostAuthRedirect({
      verifiedRole: UserRole.SUPER_ADMIN,
      requestedReturnPath: '/admin/security',
    }),
    '/admin/security',
  );

  assert.equal(
    resolvePostAuthRedirect({
      verifiedRole: UserRole.STUDENT,
      studentProfile: {
        userId: 'S1',
        characterCreated: false,
        schoolIntroCompleted: false,
        passportReceived: false,
        lastVisitedRoute: null,
        activeJourneyId: null,
      },
      requestedReturnPath: '/student/world-map',
    }),
    ROUTES.STUDENT_CHARACTER,
  );

  assert.equal(
    resolvePostAuthRedirect({
      verifiedRole: UserRole.TEACHER,
      teacherProfile: {
        userId: 'T2',
        verificationStatus: 'PENDING_VERIFICATION',
        organization: 'FPT School Huế',
        authorizedClassIds: [],
      },
    }),
    `${ROUTES.AUTH}?role=teacher&status=pending`,
  );
});

test('SessionStore stores token strictly in memory, checks expiration, and clears cleanly', () => {
  const store = useSessionStore.getState();
  store.setSession({
    authStatus: 'AUTHENTICATED',
    userId: 'USER-TEST-01',
    displayName: 'Explorer Test',
    loginIdentifier: 'explorer@school.edu.vn',
    role: UserRole.STUDENT,
    accountStatus: 'ACTIVE',
    expiresAt: new Date(Date.now() - 1000).toISOString(),
    accessToken: 'abc123token',
  });
  assert.equal(useSessionStore.getState().isSessionExpired(), true);
  assert.equal(useSessionStore.getState().accessToken, 'abc123token');

  store.clearSession();
  useCharacterStore.getState().resetCharacter();
  usePassportStore.getState().resetPassport();
  useInventoryStore.getState().resetInventory();
  useJourneyStore.getState().resetJourney();

  assert.equal(useSessionStore.getState().authStatus, 'UNAUTHENTICATED');
  assert.equal(useSessionStore.getState().accessToken, null);
  assert.equal(usePassportStore.getState().passportStatus, PassportStatus.NOT_ISSUED);
});
