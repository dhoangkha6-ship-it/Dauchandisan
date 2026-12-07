import test from 'node:test';
import assert from 'node:assert/strict';
import { PENDING_SCENES, ROUTE_REGISTRY, ROUTES } from '../constants/routes';
import { FEATURE_MODULE_REGISTRY } from '../features/registry';
import { UserRole } from '../domain/types/enums';
import {
  buildHeritageRoute,
  buildMissionRoute,
  buildResultRoute,
  buildTeacherClassDetailRoute,
  buildTeacherHeritageEditRoute,
  OFFICIAL_STUDENT_FIRST_TIME_FLOW,
} from '../utils/routeHelpers';

test('ROUTE_REGISTRY declares all 46 routes (8 public, 14 student, 12 teacher, 12 admin)', () => {
  assert.equal(ROUTE_REGISTRY.length, 46);

  const publicRoutes = ROUTE_REGISTRY.filter((r) => r.group === 'public');
  const studentRoutes = ROUTE_REGISTRY.filter((r) => r.group === 'student');
  const teacherRoutes = ROUTE_REGISTRY.filter((r) => r.group === 'teacher');
  const adminRoutes = ROUTE_REGISTRY.filter((r) => r.group === 'admin');

  assert.equal(publicRoutes.length, 8);
  assert.equal(studentRoutes.length, 14);
  assert.equal(teacherRoutes.length, 12);
  assert.equal(adminRoutes.length, 12);
});

test('all route codes and paths are unique and Phase 03–04 priority routes are IMPLEMENTED', () => {
  const codes = new Set(ROUTE_REGISTRY.map((r) => r.code));
  const paths = new Set(ROUTE_REGISTRY.map((r) => r.path));

  assert.equal(codes.size, 46);
  assert.equal(paths.size, 46);

  const implementedCodes = new Set([
    'P00',
    'P01',
    'P01B',
    'P02',
    'P03',
    'P06',
    'S01',
    'S02',
    'S03',
    'S10',
    'A01',
    'A02',
    'A03',
    'A05',
    'A11',
    'A12',
  ]);
  for (const code of implementedCodes) {
    const item = ROUTE_REGISTRY.find((r) => r.code === code);
    assert.equal(item?.status, 'IMPLEMENTED', `Expected ${code} to be IMPLEMENTED`);
  }
});

test('student, teacher, and super admin layouts and roles are strictly separated', () => {
  const studentRoutes = ROUTE_REGISTRY.filter((r) => r.group === 'student');
  const teacherRoutes = ROUTE_REGISTRY.filter((r) => r.group === 'teacher');
  const adminRoutes = ROUTE_REGISTRY.filter((r) => r.group === 'admin');

  for (const route of studentRoutes) {
    assert.ok(route.layout === 'student' || route.layout === 'game');
    assert.deepEqual(route.allowedRoles, [UserRole.STUDENT]);
  }

  for (const route of teacherRoutes) {
    assert.equal(route.layout, 'teacher');
    assert.deepEqual(route.allowedRoles, [UserRole.TEACHER]);
  }

  for (const route of adminRoutes) {
    assert.equal(route.layout, 'admin');
    assert.deepEqual(route.allowedRoles, [UserRole.SUPER_ADMIN]);
  }
});

test('technical error routes and all 15 pending scenes (SC-01..SC-15) are registered', () => {
  assert.equal(ROUTES.ERROR_FORBIDDEN, '/error/403');
  assert.equal(ROUTES.ERROR_DATA, '/error/data');
  assert.equal(ROUTES.ERROR_NOT_FOUND, '/404');
  assert.equal(PENDING_SCENES.length, 15);
  assert.equal(PENDING_SCENES[0].id, 'SC-01');
  assert.equal(PENDING_SCENES[14].id, 'SC-15');
});

test('feature registry covers welcome, auth, character, school, library & passport plus 12 NOT_IMPLEMENTED feature modules', () => {
  assert.equal(FEATURE_MODULE_REGISTRY.length, 18);
  const ids = new Set(FEATURE_MODULE_REGISTRY.map((m) => m.id));
  assert.equal(ids.size, 18);
  const activeIds = ['welcome', 'auth', 'character', 'school', 'library', 'passport'];
  for (const activeId of activeIds) {
    assert.equal(
      FEATURE_MODULE_REGISTRY.find((m) => m.id === activeId)?.status,
      'TECHNICAL_PREVIEW_PENDING_VISUAL',
    );
  }
  const pendingFeatures = FEATURE_MODULE_REGISTRY.filter((m) => !activeIds.includes(m.id));
  assert.equal(pendingFeatures.length, 12);
  assert.ok(pendingFeatures.every((m) => m.status === 'NOT_IMPLEMENTED'));
});

test('dynamic route helpers and official first-time student user flow order are valid', () => {
  assert.equal(buildHeritageRoute('HUE-01'), '/student/heritage/HUE-01');
  assert.equal(buildMissionRoute('M-01'), '/student/mission/M-01');
  assert.equal(buildResultRoute('R-01'), '/student/result/R-01');
  assert.equal(buildTeacherClassDetailRoute('C-01'), '/teacher/classes/C-01');
  assert.equal(buildTeacherHeritageEditRoute('HUE-01'), '/teacher/heritages/edit/HUE-01');

  assert.equal(OFFICIAL_STUDENT_FIRST_TIME_FLOW[0].route, ROUTES.HOME);
  assert.equal(OFFICIAL_STUDENT_FIRST_TIME_FLOW[1].route, ROUTES.WELCOME);
  assert.equal(OFFICIAL_STUDENT_FIRST_TIME_FLOW[2].route, ROUTES.LOGIN);
  assert.equal(OFFICIAL_STUDENT_FIRST_TIME_FLOW[3].route, ROUTES.STUDENT_CHARACTER);
  assert.equal(OFFICIAL_STUDENT_FIRST_TIME_FLOW[4].route, ROUTES.STUDENT_SCHOOL);
  assert.equal(OFFICIAL_STUDENT_FIRST_TIME_FLOW[5].route, ROUTES.STUDENT_LIBRARY);
  assert.equal(OFFICIAL_STUDENT_FIRST_TIME_FLOW[6].route, ROUTES.STUDENT_WORLD_MAP);
  assert.equal(OFFICIAL_STUDENT_FIRST_TIME_FLOW[7].route, ROUTES.STUDENT_MAP_HUE);
  assert.equal(
    OFFICIAL_STUDENT_FIRST_TIME_FLOW[OFFICIAL_STUDENT_FIRST_TIME_FLOW.length - 1].route,
    ROUTES.STUDENT_MAP_HUE,
  );
});
