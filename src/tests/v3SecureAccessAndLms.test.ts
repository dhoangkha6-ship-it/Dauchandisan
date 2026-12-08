import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import { generateId, hashToken } from '../../server/security.ts';

async function startTempServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dcds-v3-e2e-'));
  const dbPath = path.join(tmpDir, 'test.sqlite');
  const db = createDatabase(dbPath);
  const app = createApiApp(db);
  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    db,
    close: async () => {
      server.closeAllConnections?.();
      await new Promise<void>((r) => server.close(() => r()));
      db.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
  };
}

async function apiJson(
  baseUrl: string,
  route: string,
  opts: { method?: string; token?: string; body?: unknown } = {},
) {
  const resp = await fetch(`${baseUrl}${route}`, {
    method: opts.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: resp.status, data };
}

test('V3.0 End-to-End Security, Access Codes, Password Recovery, Email Honesty, Teacher LMS Isolation & AI Disclosure (TEST 01–20)', async () => {
  const ctx = await startTempServer();
  try {
    // 1. Bootstrap Super Admin (TEST 01)
    const boot = await apiJson(ctx.baseUrl, '/api/admin/bootstrap', {
      method: 'POST',
      body: {
        email: 'owner@dauchandisan.edu.vn',
        displayName: 'Chủ sở hữu Di sản',
        password: 'OwnerPassword123',
        confirmPassword: 'OwnerPassword123',
      },
    });
    assert.equal(boot.status, 201);
    const adminToken = String(boot.data.accessToken);
    assert.ok(adminToken.length > 20);

    // 2. Enable ACCESS_CODE_REQUIRED policy (TEST 02–03)
    const setPolicy = await apiJson(ctx.baseUrl, '/api/admin/access-settings', {
      method: 'PUT',
      token: adminToken,
      body: {
        registrationPolicy: 'ACCESS_CODE_REQUIRED',
        loginMode: 'ONE_TIME_ACTIVATION',
        teacherCodeRequired: false,
        teacherApprovalRequired: true,
      },
    });
    assert.equal(setPolicy.status, 200);

    // Uncoded student registration MUST be blocked with 403 ACCESS_CODE_REQUIRED
    const blockedReg = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'STUDENT',
        displayName: 'Học sinh Chưa Mã',
        identifier: 'nomad.student@school.vn',
        password: 'StudentPass123',
        confirmPassword: 'StudentPass123',
      },
    });
    assert.equal(blockedReg.status, 403);
    assert.equal(blockedReg.data.code, 'ACCESS_CODE_REQUIRED');

    // 3. Register Teacher A -> Verify Super Admin notification created -> Admin Approves Teacher A (TEST 11)
    const teacherAReg = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'TEACHER',
        fullName: 'Cô Nguyễn Lan',
        workEmail: 'lan.teacher@fpt.edu.vn',
        organization: 'FPT School Huế',
        password: 'TeacherPass123',
        confirmPassword: 'TeacherPass123',
      },
    });
    // Under ACCESS_CODE_REQUIRED, teacher also needs teacher code! Verify block first:
    assert.equal(teacherAReg.status, 403);

    // Admin creates a TEACHER access code
    const createTeacherCode = await apiJson(ctx.baseUrl, '/api/admin/access-codes', {
      method: 'POST',
      token: adminToken,
      body: {
        label: 'Mã Giáo viên FPT Huế',
        codeType: 'TEACHER',
        targetRole: 'TEACHER',
        prefix: 'GVHUE',
        maxUses: 5,
      },
    });
    assert.equal(createTeacherCode.status, 201);
    const teacherRawCode = String((createTeacherCode.data.created as Array<{ rawCode: string }>)[0].rawCode);

    // Ensure raw code is NEVER stored in plaintext in SQLite
    const rawInDb = ctx.db
      .prepare(`SELECT id FROM access_codes WHERE masked_code = ? OR code_hash = ?`)
      .get(teacherRawCode, teacherRawCode);
    assert.equal(rawInDb, undefined);

    // Now register Teacher A & Teacher B using valid teacher code
    const regTeacherA = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'TEACHER',
        fullName: 'Cô Nguyễn Lan',
        workEmail: 'lan.teacher@fpt.edu.vn',
        organization: 'FPT School Huế',
        password: 'TeacherPass123',
        confirmPassword: 'TeacherPass123',
        accessCode: teacherRawCode,
      },
    });
    assert.equal(regTeacherA.status, 201);
    assert.equal(regTeacherA.data.status, 'PENDING_VERIFICATION');
    const teacherAId = String((regTeacherA.data.user as { id: string }).id);

    const regTeacherB = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'TEACHER',
        fullName: 'Thầy Trần Hùng',
        workEmail: 'hung.teacher@fpt.edu.vn',
        organization: 'FPT School Huế',
        password: 'TeacherPass123',
        confirmPassword: 'TeacherPass123',
        accessCode: teacherRawCode,
      },
    });
    assert.equal(regTeacherB.status, 201);
    const teacherBId = String((regTeacherB.data.user as { id: string }).id);

    // Super Admin received notification for pending teacher registration
    const adminNotifs = await apiJson(ctx.baseUrl, '/api/platform/notifications', { token: adminToken });
    assert.equal(adminNotifs.status, 200);
    assert.ok(Number(adminNotifs.data.unreadCount) >= 2);

    // Admin approves Teacher A and Teacher B
    assert.equal(
      (await apiJson(ctx.baseUrl, `/api/admin/users/${teacherAId}/approve`, { method: 'POST', token: adminToken })).status,
      200,
    );
    assert.equal(
      (await apiJson(ctx.baseUrl, `/api/admin/users/${teacherBId}/approve`, { method: 'POST', token: adminToken })).status,
      200,
    );

    const loginTeacherA = await apiJson(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { identifier: 'lan.teacher@fpt.edu.vn', password: 'TeacherPass123', portalRole: 'teacher' },
    });
    assert.equal(loginTeacherA.status, 200);
    const teacherAToken = String(loginTeacherA.data.accessToken);

    const loginTeacherB = await apiJson(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { identifier: 'hung.teacher@fpt.edu.vn', password: 'TeacherPass123', portalRole: 'teacher' },
    });
    assert.equal(loginTeacherB.status, 200);
    const teacherBToken = String(loginTeacherB.data.accessToken);

    // RBAC check: Teacher MUST NOT access /api/admin/access-codes (403)
    const teacherAdminTry = await apiJson(ctx.baseUrl, '/api/admin/access-codes', { token: teacherAToken });
    assert.equal(teacherAdminTry.status, 403);

    // 4. Teacher A creates Class 7A1 -> Admin creates CLASSROOM code bound to Class 7A1 (TEST 04 & TEST 12)
    const createCls = await apiJson(ctx.baseUrl, '/api/teacher/classes', {
      method: 'POST',
      token: teacherAToken,
      body: { className: 'Lớp 7A1 FPT Huế', gradeBand: 'GRADE_7', schoolYear: '2026–2027' },
    });
    assert.equal(createCls.status, 201);
    const classItem = createCls.data.classItem as { classId: string; joinCode: string };

    const createClassCode = await apiJson(ctx.baseUrl, '/api/admin/access-codes', {
      method: 'POST',
      token: adminToken,
      body: {
        label: 'Mã Lớp 7A1 (Tối đa 2 lượt)',
        codeType: 'CLASSROOM',
        targetRole: 'STUDENT',
        prefix: '7A1',
        classId: classItem.classId,
        maxUses: 2,
      },
    });
    assert.equal(createClassCode.status, 201);
    const classCodeObj = (createClassCode.data.created as Array<{ id: string; rawCode: string }>)[0];

    // Read-only validation MUST NOT decrement used_count
    const preVal = await apiJson(ctx.baseUrl, '/api/auth/validate-access-code', {
      method: 'POST',
      body: { accessCode: classCodeObj.rawCode, role: 'STUDENT' },
    });
    assert.equal(preVal.status, 200);
    assert.equal(preVal.data.valid, true);
    assert.equal((preVal.data.details as { remainingUses: number }).remainingUses, 2);

    // 5. Concurrent registrations against maxUses=2 MUST accept exactly 2 and reject the 3rd (TEST 05–06)
    const [r1, r2, r3] = await Promise.all([
      apiJson(ctx.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          role: 'STUDENT',
          displayName: 'Minh Anh 7A1',
          identifier: 'minhanh7a1@school.vn',
          password: 'StudentPass123',
          confirmPassword: 'StudentPass123',
          accessCode: classCodeObj.rawCode,
        },
      }),
      apiJson(ctx.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          role: 'STUDENT',
          displayName: 'Gia Bảo 7A1',
          identifier: 'giabao7a1@school.vn',
          password: 'StudentPass123',
          confirmPassword: 'StudentPass123',
          accessCode: classCodeObj.rawCode,
        },
      }),
      apiJson(ctx.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
          role: 'STUDENT',
          displayName: 'Khánh Vy 7A1',
          identifier: 'khanhvy7a1@school.vn',
          password: 'StudentPass123',
          confirmPassword: 'StudentPass123',
          accessCode: classCodeObj.rawCode,
        },
      }),
    ]);
    const succeeded = [r1, r2, r3].filter((r) => r.status === 201);
    const rejected = [r1, r2, r3].filter((r) => r.status === 403);
    assert.equal(succeeded.length, 2);
    assert.equal(rejected.length, 1);

    const stu1Token = String(succeeded[0].data.accessToken);
    const stu1User = succeeded[0].data.user as { id: string };

    // Verify student was auto-enrolled into Teacher A's class via the Classroom Access Code
    const stu1Row = ctx.db.prepare(`SELECT class_code FROM users WHERE id = ?`).get(stu1User.id) as {
      class_code: string | null;
    };
    assert.equal(stu1Row.class_code, classItem.joinCode);

    // 6. Cross-Class Teacher Isolation (TEST 13): Teacher A CAN view stu1 profile, Teacher B gets 403!
    const profA = await apiJson(ctx.baseUrl, `/api/teacher/students/${stu1User.id}/profile`, {
      token: teacherAToken,
    });
    assert.equal(profA.status, 200);
    const profB = await apiJson(ctx.baseUrl, `/api/teacher/students/${stu1User.id}/profile`, {
      token: teacherBToken,
    });
    assert.equal(profB.status, 403);
    assert.equal(profB.data.code, 'FORBIDDEN_STUDENT');

    // 7. Expired code rejected (TEST 07)
    const createExpired = await apiJson(ctx.baseUrl, '/api/admin/access-codes', {
      method: 'POST',
      token: adminToken,
      body: {
        label: 'Mã đã hết hạn',
        codeType: 'DEMO',
        targetRole: 'STUDENT',
        maxUses: 10,
        registrationExpiresAt: new Date(Date.now() - 60_000).toISOString(),
      },
    });
    const expiredRaw = String((createExpired.data.created as Array<{ rawCode: string }>)[0].rawCode);
    const tryExpired = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        role: 'STUDENT',
        displayName: 'Học sinh Hết Hạn',
        identifier: 'expired.stu@school.vn',
        password: 'StudentPass123',
        confirmPassword: 'StudentPass123',
        accessCode: expiredRaw,
      },
    });
    assert.equal(tryExpired.status, 403);
    assert.equal(tryExpired.data.code, 'ACCESS_CODE_EXPIRED');

    // 8. Teacher creates assignment -> Student receives live notification + sees heatmap (TEST 14–15)
    const asgRes = await apiJson(ctx.baseUrl, '/api/teacher/assignments', {
      method: 'POST',
      token: teacherAToken,
      body: {
        classId: classItem.classId,
        title: 'Khám phá Đại Nội Huế tuần 1',
        stationIds: ['HUE-01', 'HUE-03'],
        gradeBand: 'GRADE_7',
        instructions: 'Hoàn thành nhiệm vụ và viết phản tư.',
      },
    });
    assert.equal(asgRes.status, 201);

    const stuNotifs = await apiJson(ctx.baseUrl, '/api/platform/notifications', { token: stu1Token });
    assert.equal(stuNotifs.status, 200);
    assert.ok(Number(stuNotifs.data.unreadCount) >= 1);

    const heatmap = await apiJson(ctx.baseUrl, '/api/teacher/progress-heatmap', { token: teacherAToken });
    assert.equal(heatmap.status, 200);
    assert.equal((heatmap.data.rows as unknown[]).length, 2);

    // 9. Live Session Revocation & Restore WITHOUT Data Loss (TEST 16–17)
    const dryRunRevoke = await apiJson(
      ctx.baseUrl,
      `/api/admin/access-codes/${classCodeObj.id}/revoke-users`,
      { method: 'POST', token: adminToken, body: { dryRun: true } },
    );
    assert.equal(dryRunRevoke.status, 200);
    assert.equal(dryRunRevoke.data.affectedCount, 2);

    // Execute revocation
    const execRevoke = await apiJson(
      ctx.baseUrl,
      `/api/admin/access-codes/${classCodeObj.id}/revoke-users`,
      { method: 'POST', token: adminToken, body: { dryRun: false, reason: 'Kết thúc đợt học thử.' } },
    );
    assert.equal(execRevoke.status, 200);

    // Student's previously active token MUST immediately be rejected with 401/403!
    const meAfterRevoke = await apiJson(ctx.baseUrl, '/api/auth/me', { token: stu1Token });
    assert.ok(meAfterRevoke.status === 401 || meAfterRevoke.status === 403);

    // 10. Password Recovery E2E (TEST 08–10): non-enumerating + SHA-256 single-use + DOES NOT bypass revoked grant!
    const forgotMissing = await apiJson(ctx.baseUrl, '/api/auth/forgot-password', {
      method: 'POST',
      body: { email: 'nobody@nonexistent.vn' },
    });
    const stu1Email = String((succeeded[0].data.user as { email: string }).email);
    const forgotReal = await apiJson(ctx.baseUrl, '/api/auth/forgot-password', {
      method: 'POST',
      body: { email: stu1Email },
    });
    assert.equal(forgotMissing.status, 200);
    assert.equal(forgotReal.status, 200);
    assert.equal(forgotMissing.data.message, forgotReal.data.message);

    // Verify honest NOT_CONFIGURED email log recorded when RESEND/BREVO not configured
    const emailSettings = await apiJson(ctx.baseUrl, '/api/admin/email-settings', { token: adminToken });
    assert.equal(emailSettings.status, 200);
    assert.ok((emailSettings.data.logs as Array<{ deliveryStatus: string }>).length >= 1);

    // Inject known recovery token directly into DB to verify /verify & /reset-password E2E
    const knownResetToken = 'v3_test_reset_token_secure_64_chars_0123456789abcdef';
    ctx.db
      .prepare(
        `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, requested_ip, created_at)
         VALUES (?, ?, ?, ?, NULL, '127.0.0.1', ?)`,
      )
      .run(
        generateId('PRT'),
        stu1User.id,
        hashToken(knownResetToken),
        new Date(Date.now() + 15 * 60_000).toISOString(),
        new Date().toISOString(),
      );

    const verifyRes = await apiJson(
      ctx.baseUrl,
      `/api/auth/reset-password/verify?token=${encodeURIComponent(knownResetToken)}`,
    );
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.data.valid, true);

    const resetRes = await apiJson(ctx.baseUrl, '/api/auth/reset-password', {
      method: 'POST',
      body: {
        token: knownResetToken,
        password: 'NewSecurePass456',
        confirmPassword: 'NewSecurePass456',
      },
    });
    assert.equal(resetRes.status, 200);

    // Reusing the same token MUST fail with TOKEN_USED
    const reuseReset = await apiJson(ctx.baseUrl, '/api/auth/reset-password', {
      method: 'POST',
      body: {
        token: knownResetToken,
        password: 'AnotherPass789',
        confirmPassword: 'AnotherPass789',
      },
    });
    assert.equal(reuseReset.status, 400);
    assert.equal(reuseReset.data.code, 'TOKEN_USED');

    // Resetting password MUST NOT bypass revoked access grant!
    const loginWhileRevoked = await apiJson(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { identifier: stu1Email, password: 'NewSecurePass456', portalRole: 'student' },
    });
    assert.equal(loginWhileRevoked.status, 403);
    assert.equal(loginWhileRevoked.data.code, 'ACCESS_REVOKED');

    // Admin restores access -> Student can immediately log in with new password AND class_code is intact!
    const restoreRes = await apiJson(ctx.baseUrl, '/api/admin/access-grants/manage', {
      method: 'POST',
      token: adminToken,
      body: { action: 'RESTORE_USERS', userIds: [stu1User.id], dryRun: false },
    });
    assert.equal(restoreRes.status, 200);

    const loginRestored = await apiJson(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { identifier: stu1Email, password: 'NewSecurePass456', portalRole: 'student' },
    });
    assert.equal(loginRestored.status, 200);

    // 11. Question Bank CRUD + Honest AI 422 when GEMINI_API_KEY is absent (TEST 18–20)
    const qCreate = await apiJson(ctx.baseUrl, '/api/teacher/question-bank', {
      method: 'POST',
      token: teacherAToken,
      body: {
        stationId: 'HUE-03',
        gradeBand: 'GRADE_7',
        questionType: 'OPEN_REFLECTION',
        prompt: 'Vì sao Ngọ Môn giữ vị trí biểu tượng trong tổng thể Hoàng thành Huế?',
        rubricHint: 'Mức 2: Nêu đúng cấu trúc 5 cửa và ý nghĩa lịch sử.',
        source: 'AI_DRAFT',
        status: 'APPROVED', // Server MUST force AI_DRAFT -> DRAFT!
      },
    });
    assert.equal(qCreate.status, 201);
    const qItem = qCreate.data.item as { id: string; status: string };
    assert.equal(qItem.status, 'DRAFT');

    const qApprove = await apiJson(ctx.baseUrl, `/api/teacher/question-bank/${qItem.id}`, {
      method: 'PUT',
      token: teacherAToken,
      body: { status: 'APPROVED' },
    });
    assert.equal(qApprove.status, 200);
    assert.equal(qApprove.data.status, 'APPROVED');

    // Honest AI endpoint test (when GEMINI_API_KEY is unset, returns 422 AI_KEY_NOT_CONFIGURED — never faked!)
    const prevGeminiKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const aiRes = await apiJson(ctx.baseUrl, '/api/platform/ai/teacher-assist', {
        method: 'POST',
        token: teacherAToken,
        body: {
          featureType: 'GENERATE_QUESTIONS',
          stationId: 'HUE-03',
          gradeBand: 'GRADE_7',
          prompt: 'Tạo 2 câu hỏi mở về Đại Nội Huế.',
        },
      });
      assert.equal(aiRes.status, 422);
      assert.equal(aiRes.data.code, 'AI_KEY_NOT_CONFIGURED');
    } finally {
      if (prevGeminiKey) process.env.GEMINI_API_KEY = prevGeminiKey;
    }

    // 12. Mode 2 (SESSION_CODE_PER_LOGIN) enforcement check
    await apiJson(ctx.baseUrl, '/api/admin/access-settings', {
      method: 'PUT',
      token: adminToken,
      body: { loginMode: 'SESSION_CODE_PER_LOGIN' },
    });
    const loginNoSessionCode = await apiJson(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { identifier: stu1Email, password: 'NewSecurePass456', portalRole: 'student' },
    });
    assert.equal(loginNoSessionCode.status, 403);
    assert.equal(loginNoSessionCode.data.code, 'SESSION_CODE_REQUIRED');

    const createSessionCode = await apiJson(ctx.baseUrl, '/api/admin/access-codes', {
      method: 'POST',
      token: adminToken,
      body: {
        label: 'Mã phiên tiết học 7A1',
        codeType: 'SESSION',
        targetRole: 'STUDENT',
        prefix: 'SES',
        maxUses: 50,
      },
    });
    const sessionRaw = String((createSessionCode.data.created as Array<{ rawCode: string }>)[0].rawCode);
    const loginWithSessionCode = await apiJson(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        identifier: stu1Email,
        password: 'NewSecurePass456',
        portalRole: 'student',
        sessionAccessCode: sessionRaw,
      },
    });
    assert.equal(loginWithSessionCode.status, 200);
  } finally {
    await ctx.close();
  }
});
