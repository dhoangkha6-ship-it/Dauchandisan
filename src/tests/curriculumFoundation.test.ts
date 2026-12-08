import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { AddressInfo } from 'node:net';
import { createDatabase } from '../../server/db.ts';
import { createApiApp } from '../../server/app.ts';
import { generateId, hashPassword } from '../../server/security.ts';
import {
  getAllKnowledgeItems,
  getMissionCitations,
  getStationCitations,
  inferStudentGradeFromClassCode,
  resolveMissionGradePolicy,
  searchGroundedKnowledge,
} from '../heritage/curriculum/curriculumRepository.ts';
import { EXACT_UNVERIFIED_FALLBACK_MESSAGE } from '../heritage/curriculum/curriculumTypes.ts';
import { AiLearningCompanion } from '../heritage/core/ai/AiLearningCompanion.ts';
import { DiscoveryAndKnowledgeSystem } from '../heritage/core/discovery/DiscoverySystem.ts';
import { GameplayEventBus } from '../heritage/core/gameplay/GameplayEventBus.ts';

function readContentJson<T>(relPath: string): T {
  const full = path.resolve(process.cwd(), 'content', relPath);
  return JSON.parse(fs.readFileSync(full, 'utf8')) as T;
}

test('Curriculum Foundation: source registry, 33 knowledge items, zero duplicate IDs, and never auto-approved', () => {
  const registry = readContentJson<{ sources: Array<{ sourceId: string; totalPdfPages: number }> }>(
    'sources/source-registry.json',
  );
  const validSources = new Set(registry.sources.map((s) => s.sourceId));
  assert.deepEqual([...validSources].sort(), ['GDDP_HUE_06', 'GDDP_HUE_07', 'GDDP_HUE_08']);

  const items = getAllKnowledgeItems();
  assert.equal(items.length, 33, 'Expected 33 structured Knowledge Items across Grades 6, 7, 8');

  const seenIds = new Set<string>();
  for (const item of items) {
    assert.ok(!seenIds.has(item.knowledgeId), `Duplicate knowledgeId: ${item.knowledgeId}`);
    seenIds.add(item.knowledgeId);
    assert.ok(validSources.has(item.sourceId), `Invalid sourceId on ${item.knowledgeId}`);
    assert.ok(item.printedPage.trim().length > 0, `Missing printedPage on ${item.knowledgeId}`);
    assert.ok(item.pdfPage.trim().length > 0, `Missing pdfPage on ${item.knowledgeId}`);
    assert.ok(item.sourceEvidence.length > 0, `Missing sourceEvidence on ${item.knowledgeId}`);
    assert.equal(
      item.teacherApproved,
      false,
      `AI-extracted item ${item.knowledgeId} must NEVER be auto-marked teacherApproved=true`,
    );
  }
});

test('Curriculum Foundation: 8 heritage stations (FPT School Huế is Starting Point), non-duplicate missions, draft safety', () => {
  const map = readContentJson<{
    startingPoint: { id: string; isHeritageStation: boolean };
    stations: Array<{ stationId: string }>;
    missions: Array<{
      missionId: string;
      stationId: string;
      reviewStatus: string;
      gradedOfficial: boolean;
      completionRule: string;
      linkedKnowledgeIds: string[];
    }>;
  }>('missions/curriculum-mission-map.json');

  assert.equal(map.startingPoint.id, 'FPT_SCHOOL_HUE');
  assert.equal(map.startingPoint.isHeritageStation, false);
  assert.equal(map.stations.length, 8);

  const knowledgeIds = new Set(getAllKnowledgeItems().map((k) => k.knowledgeId));
  const seenMissions = new Set<string>();

  for (const m of map.missions) {
    assert.ok(!seenMissions.has(m.missionId), `Duplicate missionId: ${m.missionId}`);
    seenMissions.add(m.missionId);
    assert.ok(m.completionRule.trim().length > 5, `Missing completionRule on ${m.missionId}`);
    assert.ok(m.linkedKnowledgeIds.length > 0, `Missing linkedKnowledgeIds on ${m.missionId}`);
    for (const kid of m.linkedKnowledgeIds) {
      assert.ok(knowledgeIds.has(kid), `Unknown knowledgeId ${kid} referenced by ${m.missionId}`);
    }
    if (m.reviewStatus === 'draft') {
      assert.equal(
        m.gradedOfficial,
        false,
        `Draft mission ${m.missionId} must NOT be gradedOfficial=true`,
      );
    }
    assert.ok(getMissionCitations(m.missionId).length > 0, `Missing citations for ${m.missionId}`);
  }

  for (const st of map.stations) {
    assert.ok(getStationCitations(st.stationId).length > 0, `Missing citations for ${st.stationId}`);
  }
});

test('Curriculum Foundation: question bank has answerKey for closed and rubric for open questions', () => {
  const bank = readContentJson<{
    questions: Array<{
      questionId: string;
      questionType: 'CLOSED_SINGLE_CHOICE' | 'OPEN_RUBRIC';
      answerKey?: string;
      rubric?: Array<{ score: number; descriptor: string }>;
      sourceId: string;
      printedPage: string;
    }>;
  }>('question-bank/grounded-questions.json');

  assert.ok(bank.questions.length >= 9);
  for (const q of bank.questions) {
    assert.ok(q.sourceId && q.printedPage, `Question ${q.questionId} missing source/page`);
    if (q.questionType === 'CLOSED_SINGLE_CHOICE') {
      assert.ok(q.answerKey && q.answerKey.length > 0, `Closed question ${q.questionId} missing answerKey`);
    } else {
      assert.ok(Array.isArray(q.rubric) && q.rubric.length === 3, `Open question ${q.questionId} missing 0-2 rubric`);
    }
  }
});

test('Curriculum Foundation: Grade-Based Learning Policy distinguishes core vs Khám phá mở rộng', () => {
  assert.equal(inferStudentGradeFromClassCode('6A1'), 'GRADE_6');
  assert.equal(inferStudentGradeFromClassCode('7B2'), 'GRADE_7');
  assert.equal(inferStudentGradeFromClassCode('8C3'), 'GRADE_8');

  const g6OnH01 = resolveMissionGradePolicy('H01_M01', 'GRADE_6');
  assert.equal(g6OnH01.mode, 'CORE_REQUIRED');
  assert.equal(g6OnH01.countsTowardCoreScore, true);

  const g8OnH01 = resolveMissionGradePolicy('H01_M01', 'GRADE_8');
  assert.equal(g8OnH01.mode, 'EXTENDED_EXPLORATION');
  assert.equal(g8OnH01.badgeLabel, 'Khám phá mở rộng');
  assert.equal(g8OnH01.countsTowardCoreScore, false);
});

test('Curriculum Foundation: Robot AI DẤU answers grounded GDĐP queries with citations & exact fallback for unknown topics', () => {
  const bus = new GameplayEventBus();
  const discovery = new DiscoveryAndKnowledgeSystem(bus);
  const dau = new AiLearningCompanion(discovery);

  const hits = searchGroundedKnowledge({ query: 'Tranh dân gian Làng Sình có mấy bước' });
  assert.ok(hits.length > 0);
  assert.equal(hits[0].item.knowledgeId, 'K7_C3_B1');

  const groundedResp = dau.answerGroundedQuestion(
    {
      stationId: 'HUE-05',
      stationTitle: 'Đôi tay giữ hồn di sản',
      sceneId: 'HUE-05_ENTRY',
      activeQuest: null,
      questState: null,
      unlockedDiscoveries: [],
      recentAttempts: [],
      hintsUsed: 0,
      isSandbox: false,
    },
    'Quy trình làm tranh dân gian Làng Sình gồm những bước nào?',
  );
  assert.ok(groundedResp.message.includes('Làng Sình'));
  assert.ok(groundedResp.suggestedResource?.includes('36–43'));

  const unknownResp = dau.answerGroundedQuestion(
    {
      stationId: 'HUE-01',
      stationTitle: 'Mật mã vùng đất cổ',
      sceneId: 'HUE-01_ENTRY',
      activeQuest: null,
      questState: null,
      unlockedDiscoveries: [],
      recentAttempts: [],
      hintsUsed: 0,
      isSandbox: false,
    },
    'Tháp Eiffel tại Paris được xây dựng bởi kỹ sư nào?',
  );
  assert.equal(unknownResp.message, EXACT_UNVERIFIED_FALLBACK_MESSAGE);
});

test('Curriculum Backend API: strips answerKey for students, enforces Teacher RBAC, and persists real teacher review', async () => {
  const db = createDatabase(':memory:');
  const app = createApiApp(db);
  const server = app.listen(0);
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Public/Student question endpoint must strip answerKey
    const qResp = await fetch(`${baseUrl}/api/curriculum/questions?stationId=HUE-01`);
    assert.equal(qResp.status, 200);
    const qJson = (await qResp.json()) as {
      ok: boolean;
      includesAnswerKey: boolean;
      questions: Array<Record<string, unknown>>;
    };
    assert.equal(qJson.ok, true);
    assert.equal(qJson.includesAnswerKey, false);
    assert.ok(qJson.questions.length > 0);
    for (const q of qJson.questions) {
      assert.equal('answerKey' in q, false, 'answerKey MUST NOT leak to student/public response');
    }

    // 2. Robot AI DẤU backend query (grounded + exact fallback)
    const aiOkResp = await fetch(`${baseUrl}/api/curriculum/assistant/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Cồn Ràng Sa Huỳnh mộ chum', stationId: 'HUE-01' }),
    });
    const aiOk = (await aiOkResp.json()) as { ok: boolean; matched: boolean; citations: unknown[] };
    assert.equal(aiOk.ok, true);
    assert.equal(aiOk.matched, true);
    assert.ok(aiOk.citations.length > 0);

    const aiMissResp = await fetch(`${baseUrl}/api/curriculum/assistant/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Kim tự tháp Ai Cập ở đâu' }),
    });
    const aiMiss = (await aiMissResp.json()) as { ok: boolean; matched: boolean; answer: string };
    assert.equal(aiMiss.ok, true);
    assert.equal(aiMiss.matched, false);
    assert.equal(aiMiss.answer, EXACT_UNVERIFIED_FALLBACK_MESSAGE);

    // 3. Create an ACTIVE Teacher and ACTIVE Student directly in test DB & log in
    const now = new Date().toISOString();
    const teacherId = generateId('TCH');
    const studentId = generateId('STU');
    db.prepare(
      `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, created_at, updated_at)
       VALUES (?, 'teacher_rev@hue.edu.vn', 'teacher_rev@hue.edu.vn', 'Cô Lan Kiểm Duyệt', ?, 'TEACHER', 'ACTIVE', ?, ?)`,
    ).run(teacherId, hashPassword('TeacherPass#2027'), now, now);
    db.prepare(
      `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, created_at, updated_at)
       VALUES (?, 'student_6a1', 'student_6a1@hue.edu.vn', 'HS Lớp 6A1', ?, 'STUDENT', 'ACTIVE', ?, ?)`,
    ).run(studentId, hashPassword('StudentPass#2027'), now, now);

    const tLogin = (await (
      await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'teacher_rev@hue.edu.vn', password: 'TeacherPass#2027' }),
      })
    ).json()) as { accessToken: string };

    const sLogin = (await (
      await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'student_6a1', password: 'StudentPass#2027' }),
      })
    ).json()) as { accessToken: string };

    // Student must be blocked (403) from Teacher Review Center
    const forbiddenResp = await fetch(`${baseUrl}/api/curriculum/review/items`, {
      headers: { Authorization: `Bearer ${sLogin.accessToken}` },
    });
    assert.equal(forbiddenResp.status, 403);

    // Teacher can list all 33 items, none auto-approved
    const listResp = await fetch(`${baseUrl}/api/curriculum/review/items`, {
      headers: { Authorization: `Bearer ${tLogin.accessToken}` },
    });
    assert.equal(listResp.status, 200);
    const listJson = (await listResp.json()) as {
      ok: boolean;
      summary: { total: number; teacherApproved: number };
    };
    assert.equal(listJson.summary.total, 33);
    assert.equal(listJson.summary.teacherApproved, 0);

    // Teacher approves & publishes K6_C2_B1
    const approveResp = await fetch(`${baseUrl}/api/curriculum/review/items/K6_C2_B1`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${tLogin.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        reviewStatus: 'published',
        displayStatus: 'Đã xuất bản',
        teacherApproved: true,
        questionsApproved: true,
        reviewNotes: 'Đã đối chiếu trang in 15–17 sách GDĐP 6',
      }),
    });
    assert.equal(approveResp.status, 200);
    const approveJson = (await approveResp.json()) as {
      ok: boolean;
      item: { teacherApproved: boolean; reviewedBy: string; reviewStatus: string };
    };
    assert.equal(approveJson.item.teacherApproved, true);
    assert.equal(approveJson.item.reviewStatus, 'published');
    assert.equal(approveJson.item.reviewedBy, 'Cô Lan Kiểm Duyệt');

    // Teacher reports spelling conflict on K6_C2_B3
    const issueResp = await fetch(`${baseUrl}/api/curriculum/review/items/K6_C2_B3/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tLogin.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        issueType: 'CONFLICT',
        description: 'Sách GDĐP 6 trang 24 in Văn Trạch Hoà, đề nghị chuẩn hóa seed HUE-01.',
      }),
    });
    assert.equal(issueResp.status, 201);

    // Audit trail recorded the teacher action
    const auditResp = await fetch(`${baseUrl}/api/curriculum/review/audit`, {
      headers: { Authorization: `Bearer ${tLogin.accessToken}` },
    });
    const auditJson = (await auditResp.json()) as { ok: boolean; actions: unknown[] };
    assert.equal(auditJson.ok, true);
    assert.ok(auditJson.actions.length >= 1);
  } finally {
    server.close();
    db.close();
  }
});
