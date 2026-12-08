import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createDatabase } from '../../server/db.ts';
import { createApiApp } from '../../server/app.ts';
import { createDefaultCharacterDraft } from '../features/character/config/characterCatalog.ts';
import { CharacterGender } from '../domain/types/enums.ts';
import {
  evaluateHue02Completion,
  HUE02_GRADE_POLICIES,
  HUE02_MISSION_IDS,
  HUE02_STATION_CONFIG,
  normalizeHue02StationId,
} from '../heritage/stations/HUE_02/station.config.ts';
import {
  H02_M01_TIMELINE_BY_GRADE,
  H02_M02_THUAN_HOA_CARDS,
  H02_M03_FIGURES_BY_GRADE,
  H02_M04_EVIDENCE_BY_GRADE,
  HUE02_DAU_HINTS,
} from '../heritage/stations/HUE_02/station.content.ts';
import {
  evaluateHue03Completion,
  HUE03_GRADE_POLICIES,
  HUE03_MISSION_IDS,
  HUE03_REFERENCE_ASSETS,
  HUE03_STATION_CONFIG,
  normalizeHue03StationId,
} from '../heritage/stations/HUE_03/station.config.ts';
import {
  H03_M01_THREE_RINGS,
  H03_M02_MOTIF_HOTSPOTS,
  H03_M03_ARTIFACTS,
  H03_M04_COURT_ORGANS,
  H03_M04_TIMELINE_MILESTONES,
  H03_M05_INSTRUMENTS,
  H03_M06_CONSERVATION_SCENARIOS,
  HUE03_DAU_HINTS,
} from '../heritage/stations/HUE_03/station.content.ts';

async function startTestServer() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dcds-p11-13-'));
  const dbPath = path.join(tempDir, 'test.sqlite');
  const db = createDatabase(dbPath);
  const app = createApiApp(db);

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as AddressInfo).port;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    db,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      db.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    },
  };
}

async function apiJson(
  baseUrl: string,
  route: string,
  init: RequestInit = {},
): Promise<{ status: number; body: Record<string, unknown> }> {
  const res = await fetch(`${baseUrl}${route}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status, body };
}

test('Phase 11 HUE-02 Pure Logic: Identity, Grade 7/8 differentiation & grounded GDĐP content', () => {
  assert.equal(HUE02_STATION_CONFIG.canonicalStationId, 'HUE-02');
  assert.equal(normalizeHue02StationId('HUE_02'), 'HUE-02');
  assert.equal(HUE02_STATION_CONFIG.stamp.name, 'NGƯỜI GIẢI MÃ LỊCH SỬ');
  assert.equal(HUE02_MISSION_IDS.length, 5);
  assert.equal(H02_M01_TIMELINE_BY_GRADE.GRADE_7.length, 4);
  assert.equal(H02_M01_TIMELINE_BY_GRADE.GRADE_8.length, 4);
  assert.equal(H02_M02_THUAN_HOA_CARDS.length, 4);
  assert.equal(H02_M03_FIGURES_BY_GRADE.GRADE_7.length, 3);
  assert.equal(H02_M03_FIGURES_BY_GRADE.GRADE_8.length, 3);
  assert.equal(H02_M04_EVIDENCE_BY_GRADE.GRADE_7.rubricLevels.length, 3);

  for (const id of HUE02_MISSION_IDS) {
    assert.ok(HUE02_DAU_HINTS[id].HINT_L1 && HUE02_DAU_HINTS[id].HINT_L4);
  }

  // Grade 8 does NOT require H02_M02 (extended)
  assert.deepEqual(HUE02_GRADE_POLICIES.GRADE_8.optionalExtendedMissionIds, ['H02_M02']);
  const g8Eval = evaluateHue02Completion(
    'GRADE_8',
    new Set(['H02_M01', 'H02_M03', 'H02_M04', 'H02_M05']),
    true,
  );
  assert.equal(g8Eval.eligible, true);

  // Grade 7 requires all 5 missions
  const g7Missing = evaluateHue02Completion(
    'GRADE_7',
    new Set(['H02_M01', 'H02_M03', 'H02_M04', 'H02_M05']),
    true,
  );
  assert.equal(g7Missing.eligible, false);
  assert.deepEqual(g7Missing.missingMissionIds, ['H02_M02']);
});

test('Phase 12 HUE-03 Pure Logic: Đại Nội assets exist, 6 missions & Grade 6/7/8 differentiation', () => {
  assert.equal(HUE03_STATION_CONFIG.canonicalStationId, 'HUE-03');
  assert.equal(normalizeHue03StationId('HUE_03'), 'HUE-03');
  assert.equal(HUE03_STATION_CONFIG.stamp.name, 'NGƯỜI GÌN GIỮ CỐ ĐÔ');
  assert.equal(HUE03_MISSION_IDS.length, 6);
  assert.equal(H03_M01_THREE_RINGS.length, 3);
  assert.equal(H03_M02_MOTIF_HOTSPOTS.length, 4);
  assert.equal(H03_M03_ARTIFACTS.length, 5);
  assert.equal(H03_M04_COURT_ORGANS.length, 4);
  assert.equal(H03_M04_TIMELINE_MILESTONES.length, 3);
  assert.equal(H03_M05_INSTRUMENTS.length, 8);
  assert.equal(H03_M06_CONSERVATION_SCENARIOS.length, 4);

  for (const id of HUE03_MISSION_IDS) {
    assert.ok(HUE03_DAU_HINTS[id].HINT_L1 && HUE03_DAU_HINTS[id].HINT_L4);
  }

  // Official Đại Nội photos exist on disk under public/
  const publicRoot = path.resolve(process.cwd(), 'public');
  for (const rel of [
    HUE03_REFERENCE_ASSETS.ngoMonKyDai,
    HUE03_REFERENCE_ASSETS.daiNoiOverview,
    HUE03_REFERENCE_ASSETS.daiNoiTopdown,
    HUE03_REFERENCE_ASSETS.kinhThanhAerial,
  ]) {
    const abs = path.join(publicRoot, rel.replace(/^\//, ''));
    assert.ok(fs.existsSync(abs), `Missing Đại Nội asset: ${abs}`);
  }

  // Grade 6 only requires M05 + M06; Grade 8 requires M04 + M06
  assert.deepEqual(HUE03_GRADE_POLICIES.GRADE_6.requiredMissionIds, ['H03_M05', 'H03_M06']);
  assert.deepEqual(HUE03_GRADE_POLICIES.GRADE_8.requiredMissionIds, ['H03_M04', 'H03_M06']);
  assert.equal(evaluateHue03Completion('GRADE_6', new Set(['H03_M05', 'H03_M06']), true).eligible, true);
  assert.equal(evaluateHue03Completion('GRADE_6', new Set(['H03_M05', 'H03_M06']), false).eligible, false);
});

test('Phase 11–13 SQLite E2E: Grade-aware HUE-02/03 stamps + Teacher LMS RBAC, Classes, Assignments & Rubric 0–2 Review', async () => {
  const srv = await startTestServer();
  try {
    // 1. Bootstrap Super Admin
    const boot = await apiJson(srv.baseUrl, '/api/admin/bootstrap', {
      method: 'POST',
      body: JSON.stringify({
        email: 'owner13@fpt.edu.vn',
        password: 'OwnerPassword123!',
        confirmPassword: 'OwnerPassword123!',
      }),
    });
    assert.equal(boot.status, 201);
    const adminHeaders = { Authorization: `Bearer ${String(boot.body.accessToken)}` };

    // 2. Register Teacher (initially PENDING_VERIFICATION)
    const regTeacher = await apiJson(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        role: 'TEACHER',
        fullName: 'Cô Hương · Lịch sử',
        workEmail: 'huong.gv@fpt.edu.vn',
        organization: 'FPT School Huế',
        password: 'TeacherPassword123!',
        confirmPassword: 'TeacherPassword123!',
      }),
    });
    assert.equal(regTeacher.status, 201);
    const teacherId = String((regTeacher.body.user as { id: string }).id);

    // Super Admin approves Teacher
    const approve = await apiJson(srv.baseUrl, `/api/admin/users/${teacherId}/approve`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ note: 'Đã xác minh giáo viên FPT School Huế' }),
    });
    assert.equal(approve.status, 200);

    // Approved Teacher logs in
    const teacherLogin = await apiJson(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        identifier: 'huong.gv@fpt.edu.vn',
        password: 'TeacherPassword123!',
      }),
    });
    assert.equal(teacherLogin.status, 200);
    const teacherHeaders = { Authorization: `Bearer ${String(teacherLogin.body.accessToken)}` };

    // 3. Teacher creates a real Grade 7 class + assigns HUE-02 & HUE-03
    const createCls = await apiJson(srv.baseUrl, '/api/teacher/classes', {
      method: 'POST',
      headers: teacherHeaders,
      body: JSON.stringify({
        className: 'Lớp 7A1',
        gradeBand: 'GRADE_7',
        joinCode: 'HUE7-TEST1',
      }),
    });
    assert.equal(createCls.status, 201);
    const classId = String((createCls.body.classItem as { classId: string }).classId);

    const createAsg = await apiJson(srv.baseUrl, '/api/teacher/assignments', {
      method: 'POST',
      headers: teacherHeaders,
      body: JSON.stringify({
        classId,
        title: 'Hành trình Thuận Hóa & Đại Nội Huế',
        stationIds: ['HUE-02', 'HUE-03'],
        gradeBand: 'GRADE_7',
        instructions: 'Hoàn thành các nhiệm vụ chính khóa và ghi phản tư.',
      }),
    });
    assert.equal(createAsg.status, 201);

    // 4. Register Student with classCode matching HUE7-TEST1
    const regStudent = await apiJson(srv.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        role: 'STUDENT',
        displayName: 'Minh Khôi 7A1',
        identifier: 'minhkhoi7a1',
        classCode: 'HUE7-TEST1',
        password: 'StudentPassword123!',
        confirmPassword: 'StudentPassword123!',
      }),
    });
    assert.equal(regStudent.status, 201);
    const studentHeaders = { Authorization: `Bearer ${String(regStudent.body.accessToken)}` };

    // RBAC Check: Student MUST receive 403 on /api/teacher/*
    const studentTeacherBlocked = await apiJson(srv.baseUrl, '/api/teacher/overview', {
      headers: studentHeaders,
    });
    assert.equal(studentTeacherBlocked.status, 403);

    // Onboard student character + library + passport
    const draft = createDefaultCharacterDraft('u-test', 'Minh Khôi 7A1');
    await apiJson(srv.baseUrl, '/api/character/me', {
      method: 'POST',
      headers: studentHeaders,
      body: JSON.stringify({
        displayName: 'Minh Khôi 7A1',
        baseCharacterId: draft.baseCharacterId,
        gender: CharacterGender.MALE,
        skinToneId: draft.skinToneId,
        hairStyleId: draft.hairStyleId,
        hairColorId: draft.hairColorId,
        faceId: draft.faceId,
        outfitId: draft.outfitId,
        accessoryIds: draft.accessoryIds,
        animationProfileId: draft.animationProfileId,
      }),
    });
    const libRes = await apiJson(srv.baseUrl, '/api/library/progress', {
      method: 'POST',
      headers: studentHeaders,
      body: JSON.stringify({ libraryIntroStarted: true, librarianMet: true, dialogueCompleted: true }),
    });
    assert.equal(libRes.status, 200);
    const issueRes = await apiJson(srv.baseUrl, '/api/passport/issue', {
      method: 'POST',
      headers: studentHeaders,
      body: JSON.stringify({}),
    });
    assert.ok(issueRes.status === 200 || issueRes.status === 201);

    // 5. Student completes Grade 8 HUE-02 core quests (4 quests, skipping M02) + saves H02_M04 open explanation
    for (const qid of ['H02_M01', 'H02_M03', 'H02_M04', 'H02_M05']) {
      const saveQ = await apiJson(srv.baseUrl, `/api/heritage/stations/HUE-02/quests/${qid}`, {
        method: 'PUT',
        headers: studentHeaders,
        body: JSON.stringify({ state: 'COMPLETED', objectives: [{ objectiveId: 'core', completed: true }] }),
      });
      assert.equal(saveQ.status, 200);
    }

    const reflRes = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-02/reflections', {
      method: 'POST',
      headers: studentHeaders,
      body: JSON.stringify({
        questId: 'H02_M04',
        impression: 'Hai bằng chứng về Phú Xuân và chính sách Tây Sơn cho thấy tác động rõ tới kinh tế và văn hóa.',
        questionOrWonder: 'Phú Xuân thủ phủ Đàng Trong | Tây Sơn trọng nông khuyến học',
        conservationAction: 'pending_review',
      }),
    });
    assert.equal(reflRes.status, 201);
    const reflectionId = String(reflRes.body.reflectionId);

    // Claim HUE-02 stamp as GRADE_8 (4 quests sufficient!) — idempotent on second call
    const stampH02 = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-02/complete', {
      method: 'POST',
      headers: studentHeaders,
      body: JSON.stringify({ gradeBand: 'GRADE_8' }),
    });
    assert.equal(stampH02.status, 201);
    assert.equal(stampH02.body.stampId, 'STAMP-HUE-02');

    const stampH02Again = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-02/complete', {
      method: 'POST',
      headers: studentHeaders,
      body: JSON.stringify({ gradeBand: 'GRADE_8' }),
    });
    assert.equal(stampH02Again.status, 200);
    assert.equal(stampH02Again.body.alreadyGranted, true);

    // 6. Student completes Grade 6 HUE-03 core quests (M05 + M06) + reflection -> earns STAMP-HUE-03
    for (const qid of ['H03_M05', 'H03_M06']) {
      await apiJson(srv.baseUrl, `/api/heritage/stations/HUE-03/quests/${qid}`, {
        method: 'PUT',
        headers: studentHeaders,
        body: JSON.stringify({ state: 'COMPLETED', objectives: [{ objectiveId: 'core', completed: true }] }),
      });
    }
    await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-03/reflections', {
      method: 'POST',
      headers: studentHeaders,
      body: JSON.stringify({
        questId: 'H03_M06',
        impression: 'Em rất ấn tượng với kiến trúc Ngọ Môn và Nhã nhạc cung đình.',
        questionOrWonder: 'Nhạc cụ Đại nhạc được biểu diễn trong lễ nào?',
        conservationAction: 'Em cam kết không chạm vào hiện vật cấm và giữ vệ sinh di tích.',
      }),
    });
    const stampH03 = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-03/complete', {
      method: 'POST',
      headers: studentHeaders,
      body: JSON.stringify({ gradeBand: 'GRADE_6' }),
    });
    assert.equal(stampH03.status, 201);
    assert.equal(stampH03.body.stampId, 'STAMP-HUE-03');

    // 7. Teacher grades student's H02_M04 reflection using Rubric 0–2 (score 2)
    const assessList = await apiJson(srv.baseUrl, '/api/teacher/assessments', { headers: teacherHeaders });
    assert.equal(assessList.status, 200);
    assert.ok((assessList.body.submissions as unknown[]).length >= 2);

    const gradeRes = await apiJson(srv.baseUrl, `/api/teacher/assessments/${reflectionId}/review`, {
      method: 'POST',
      headers: teacherHeaders,
      body: JSON.stringify({
        rubricScore: 2,
        feedbackNote: 'Lập luận chặt chẽ, kết nối đúng 2 bằng chứng lịch sử!',
        reviewStatus: 'REVIEWED',
      }),
    });
    assert.equal(gradeRes.status, 200);

    // 8. Student Hub reflects real class assignment, 2 stamps, and Teacher's Rubric 2/2 review
    const hub = await apiJson(srv.baseUrl, '/api/heritage/student-hub', { headers: studentHeaders });
    assert.equal(hub.status, 200);
    assert.equal((hub.body.stamps as unknown[]).length, 2);
    assert.equal((hub.body.assignments as unknown[]).length, 1);
    const gradedRefl = (hub.body.reflections as Array<{ reflectionId: string; teacherReview: { rubricScore: number } | null }>)
      .find((r) => r.reflectionId === reflectionId);
    assert.equal(gradedRefl?.teacherReview?.rubricScore, 2);
  } finally {
    await srv.close();
  }
});
