import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import { hashPassword, verifyPassword } from '../../server/security.ts';

async function startTestServer(options?: { loginMaxAttempts?: number }) {
  const db = createDatabase(':memory:');
  const app = createApiApp(db, {
    loginMaxAttempts: options?.loginMaxAttempts ?? 5,
    registerMaxAttempts: 50,
  });

  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    db,
    baseUrl,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      db.close();
    },
  };
}

async function apiJson(
  baseUrl: string,
  path: string,
  init: { method?: string; token?: string; body?: Record<string, unknown> } = {},
) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const data = (await response.json()) as Record<string, unknown>;
  return { status: response.status, data };
}

test('scrypt password hashing produces unique salted hashes and verifies accurately', () => {
  const h1 = hashPassword('Heritage2026!');
  const h2 = hashPassword('Heritage2026!');
  assert.notEqual(h1, h2);
  assert.equal(h1.includes('Heritage2026!'), false);
  assert.equal(verifyPassword('Heritage2026!', h1), true);
  assert.equal(verifyPassword('WrongPassword1', h1), false);
});

test('Full PHASE 03.2 backend lifecycle: one-time owner bootstrap, lock, student/teacher register, RBAC 403, approve/suspend, audit logs, and rate limit', async () => {
  const ctx = await startTestServer({ loginMaxAttempts: 3 });

  try {
    // 1. Fresh DB has zero users and unlocked bootstrap
    const st0 = await apiJson(ctx.baseUrl, '/api/auth/status');
    assert.equal(st0.status, 200);
    assert.equal(st0.data.backendConnected, true);
    assert.equal(st0.data.superAdminInitialized, false);
    assert.equal(st0.data.bootstrapLocked, false);

    // 2. Public registration NEVER allows SUPER_ADMIN
    const badRoleReg = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'SUPER_ADMIN',
        displayName: 'Intruder',
        identifier: 'intruder@example.com',
        password: 'Password123',
        confirmPassword: 'Password123',
      },
    });
    assert.equal(badRoleReg.status, 403);
    assert.equal(badRoleReg.data.code, 'FORBIDDEN_ROLE');

    // 3. Unauthenticated admin access -> 401
    const unauthDash = await apiJson(ctx.baseUrl, '/api/admin/dashboard');
    assert.equal(unauthDash.status, 401);

    // 4. One-time Owner Super Admin bootstrap succeeds & permanently locks bootstrap
    const boot1 = await apiJson(ctx.baseUrl, '/api/admin/bootstrap', {
      method: 'POST',
      body: {
        email: 'owner.admin@example.edu.vn',
        password: 'OwnerStrongPassword2026',
        confirmPassword: 'OwnerStrongPassword2026',
      },
    });
    assert.equal(boot1.status, 201);
    assert.equal(boot1.data.ok, true);
    const adminToken = String(boot1.data.accessToken);
    const adminUser = boot1.data.user as { id: string; role: string; displayName: string };
    assert.equal(adminUser.role, 'SUPER_ADMIN');
    assert.equal(adminUser.displayName, 'Quản trị viên Dấu chân di sản');

    // Second bootstrap MUST fail with 403 BOOTSTRAP_LOCKED
    const boot2 = await apiJson(ctx.baseUrl, '/api/admin/bootstrap', {
      method: 'POST',
      body: {
        email: 'second.admin@example.edu.vn',
        password: 'OwnerStrongPassword2026',
        confirmPassword: 'OwnerStrongPassword2026',
      },
    });
    assert.equal(boot2.status, 403);
    assert.equal(boot2.data.code, 'BOOTSTRAP_LOCKED');

    // 5. Register Student -> immediate ACTIVE session, cannot access /api/admin/* (403)
    const stuReg = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'STUDENT',
        displayName: 'Minh Anh 7A',
        identifier: 'minhanh.7a',
        password: 'StudentPass2026',
        confirmPassword: 'StudentPass2026',
        classCode: 'HUE-7A1',
      },
    });
    assert.equal(stuReg.status, 201);
    const stuToken = String(stuReg.data.accessToken);
    const stuUser = stuReg.data.user as { id: string; role: string; accountStatus: string };
    assert.equal(stuUser.role, 'STUDENT');
    assert.equal(stuUser.accountStatus, 'ACTIVE');

    const stuAdminTry = await apiJson(ctx.baseUrl, '/api/admin/dashboard', { token: stuToken });
    assert.equal(stuAdminTry.status, 403);
    assert.equal(stuAdminTry.data.code, 'SUPER_ADMIN_REQUIRED');

    // 6. Register Teacher -> PENDING_VERIFICATION, no accessToken, login blocked until Super Admin approves
    const tchReg = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'TEACHER',
        fullName: 'Trần Thu Hà',
        workEmail: 'thuha@fpt.edu.vn',
        organization: 'FPT School Huế',
        password: 'TeacherPass2026',
        confirmPassword: 'TeacherPass2026',
      },
    });
    assert.equal(tchReg.status, 201);
    assert.equal(tchReg.data.status, 'PENDING_VERIFICATION');
    assert.equal(tchReg.data.accessToken, undefined);
    const tchUser = tchReg.data.user as { id: string; accountStatus: string };
    assert.equal(tchUser.accountStatus, 'PENDING_VERIFICATION');

    const pendingLogin = await apiJson(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        identifier: 'thuha@fpt.edu.vn',
        password: 'TeacherPass2026',
        portalRole: 'teacher',
      },
    });
    assert.equal(pendingLogin.status, 403);
    assert.equal(pendingLogin.data.status, 'PENDING_VERIFICATION');

    // 7. Super Admin dashboard reflects exact real counts & zero exposed password hashes
    const dash = await apiJson(ctx.baseUrl, '/api/admin/dashboard?range=7d', { token: adminToken });
    assert.equal(dash.status, 200);
    const kpis = dash.data.kpis as Record<string, number>;
    assert.equal(kpis.totalUsers, 3);
    assert.equal(kpis.totalStudents, 1);
    assert.equal(kpis.totalTeachers, 1);
    assert.equal(kpis.pendingTeachers, 1);

    const usersList = await apiJson(ctx.baseUrl, '/api/admin/users', { token: adminToken });
    assert.equal(usersList.status, 200);
    assert.equal(JSON.stringify(usersList.data).includes('password_hash'), false);
    assert.equal(JSON.stringify(usersList.data).includes('scrypt$'), false);

    // 8. Super Admin approves teacher -> teacher can log in, still blocked from /api/admin/* (403)
    const approve = await apiJson(ctx.baseUrl, `/api/admin/users/${tchUser.id}/approve`, {
      method: 'POST',
      token: adminToken,
      body: { note: 'Xác minh hợp lệ' },
    });
    assert.equal(approve.status, 200);

    const tchLogin = await apiJson(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        identifier: 'thuha@fpt.edu.vn',
        password: 'TeacherPass2026',
        portalRole: 'teacher',
      },
    });
    assert.equal(tchLogin.status, 200);
    const tchToken = String(tchLogin.data.accessToken);

    const tchAdminTry = await apiJson(ctx.baseUrl, '/api/admin/users', { token: tchToken });
    assert.equal(tchAdminTry.status, 403);

    // 9. Super Admin suspends student -> immediately invalidates student's Bearer session
    const suspendStu = await apiJson(ctx.baseUrl, `/api/admin/users/${stuUser.id}/status`, {
      method: 'POST',
      token: adminToken,
      body: { status: 'SUSPENDED', reason: 'Kiểm thử khóa tài khoản' },
    });
    assert.equal(suspendStu.status, 200);

    const stuMeAfterSuspend = await apiJson(ctx.baseUrl, '/api/auth/me', { token: stuToken });
    assert.equal(stuMeAfterSuspend.status, 401);

    // 10. Protecting last active SUPER_ADMIN from self-suspension
    const lockLastAdmin = await apiJson(ctx.baseUrl, `/api/admin/users/${adminUser.id}/status`, {
      method: 'POST',
      token: adminToken,
      body: { status: 'SUSPENDED' },
    });
    assert.equal(lockLastAdmin.status, 400);
    assert.equal(lockLastAdmin.data.code, 'LAST_SUPER_ADMIN_PROTECTED');

    // 11. Heartbeat + Activity log + Security audit log verification
    const hb = await apiJson(ctx.baseUrl, '/api/auth/heartbeat', {
      method: 'POST',
      token: tchToken,
      body: { route: '/teacher/dashboard' },
    });
    assert.equal(hb.status, 200);

    const activity = await apiJson(ctx.baseUrl, '/api/admin/activity', { token: adminToken });
    assert.equal(activity.status, 200);
    assert.ok(Array.isArray(activity.data.events) && activity.data.events.length >= 5);

    const security = await apiJson(ctx.baseUrl, '/api/admin/security', { token: adminToken });
    assert.equal(security.status, 200);
    const auditLogs = security.data.auditLogs as Array<{ actionType: string }>;
    const actionTypes = auditLogs.map((l) => l.actionType);
    assert.ok(actionTypes.includes('SUPER_ADMIN_BOOTSTRAPPED'));
    assert.ok(actionTypes.includes('APPROVE_TEACHER'));
    assert.ok(actionTypes.includes('SUSPEND_USER'));

    // 12. Login rate-limiting triggers 429 after repeated failures
    for (let i = 0; i < 3; i += 1) {
      const fail = await apiJson(ctx.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { identifier: 'thuha@fpt.edu.vn', password: 'WrongPassword9', portalRole: 'teacher' },
      });
      assert.equal(fail.status, 401);
    }
    const limited = await apiJson(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { identifier: 'thuha@fpt.edu.vn', password: 'WrongPassword9', portalRole: 'teacher' },
    });
    assert.equal(limited.status, 429);
    assert.equal(limited.data.code, 'RATE_LIMITED');

    // 13. Logout revokes teacher session
    const logoutRes = await apiJson(ctx.baseUrl, '/api/auth/logout', {
      method: 'POST',
      token: tchToken,
    });
    assert.equal(logoutRes.status, 200);
    const tchMeAfterLogout = await apiJson(ctx.baseUrl, '/api/auth/me', { token: tchToken });
    assert.equal(tchMeAfterLogout.status, 401);
  } finally {
    await ctx.close();
  }
});
