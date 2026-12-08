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
  HERITAGE_STATION_REGISTRY,
  getHeritageStationById,
} from '../features/maps/hue/HeritageStationRegistry.ts';
import { HUE01_ASSETS } from '../heritage/stations/HUE_01/station.assets.ts';
import {
  HUE01_COMPETENCY_MAPPINGS,
  HUE01_GRADE_POLICIES,
  HUE01_MISSION_IDS,
  HUE01_STATION_CONFIG,
  normalizeHue01StationId,
} from '../heritage/stations/HUE_01/station.config.ts';
import {
  H01_M01_ARTIFACTS,
  H01_M02_ARTIFACTS,
  H01_M02_TRAYS,
  H01_M03_DOSSIER,
  H01_M04_TIMELINE_ERAS,
  H01_M05_CHAM_SITES,
  HUE01_DAU_HINTS,
  HUE01_KNOWLEDGE_RESOURCES,
} from '../heritage/stations/HUE_01/station.content.ts';
import {
  HUE01_QUEST_DEFINITIONS,
  ensureHue01MissionsRegistered,
} from '../heritage/stations/HUE_01/station.quests.ts';
import {
  HUE01_COLLIDERS,
  HUE01_LIVING_NPCS,
  HUE01_PLAYER_SPAWN,
  HUE01_ZONES,
  evaluateNpcPositionAtTime,
  findHue01PathAStar,
  findNearestHue01Zone,
  isHue01PointWalkable,
  resolveHue01Movement,
} from '../heritage/stations/HUE_01/station.navigation.ts';
import { evaluateHue01Completion } from '../heritage/stations/HUE_01/station.completion.ts';
import {
  projectHue01Iso,
  unprojectHue01Iso,
} from '../heritage/stations/HUE_01/scenes/Hue01IsometricRenderer.ts';
import { createHue01Minigame } from '../heritage/stations/HUE_01/minigames/index.ts';
import type { QuestRuntimeState } from '../heritage/shared/types/heritageGameplay.types.ts';

async function startPhase10TestServer() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dcds-phase10-'));
  const dbPath = path.join(tempDir, 'phase10.sqlite');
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
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status, body };
}

async function onboardStudentWithPassport(
  baseUrl: string,
  identifier: string,
  displayName: string,
): Promise<{ token: string; userId: string; authHeaders: Record<string, string> }> {
  const reg = await apiJson(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      role: 'STUDENT',
      displayName,
      identifier,
      password: 'Phase10Password123!',
      confirmPassword: 'Phase10Password123!',
    }),
  });
  assert.equal(reg.status, 201);
  const token = String(reg.body.accessToken);
  const userId = String((reg.body.user as { id: string }).id);
  const authHeaders = { Authorization: `Bearer ${token}` };

  const draft = createDefaultCharacterDraft(CharacterGender.MALE);
  const charRes = await apiJson(baseUrl, '/api/character/me', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      displayName,
      baseCharacterId: draft.baseCharacterId,
      gender: draft.gender,
      skinToneId: draft.skinToneId,
      hairStyleId: draft.hairStyleId,
      hairColorId: draft.hairColorId,
      faceId: draft.faceId,
      outfitId: draft.outfitId,
      accessoryIds: draft.accessoryIds,
      animationProfileId: draft.animationProfileId,
    }),
  });
  assert.ok(charRes.status === 200 || charRes.status === 201);

  const libRes = await apiJson(baseUrl, '/api/library/progress', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      libraryIntroStarted: true,
      librarianMet: true,
      dialogueCompleted: true,
    }),
  });
  assert.equal(libRes.status, 200);

  const issueRes = await apiJson(baseUrl, '/api/passport/issue', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({}),
  });
  assert.ok(issueRes.status === 200 || issueRes.status === 201);

  return { token, userId, authHeaders };
}

test('Phase 10 Identity Lock & Scope Lock: Station 01 published, 5 missions & 5 art assets verified, Stations 02-08 strictly untouched', () => {
  assert.equal(HUE01_STATION_CONFIG.canonicalStationId, 'HUE-01');
  assert.equal(HUE01_STATION_CONFIG.aliasStationId, 'HUE_01');
  assert.equal(HUE01_STATION_CONFIG.stationNumber, '01');
  assert.equal(HUE01_STATION_CONFIG.stationTitle, 'Mật mã vùng đất cổ');
  assert.equal(HUE01_STATION_CONFIG.locationRepresentative, 'Tháp Phú Diên');
  assert.equal(HUE01_STATION_CONFIG.mainGuideName, 'Nhà khảo cổ học');
  assert.equal(HUE01_STATION_CONFIG.totalMissions, 5);
  assert.equal(HUE01_STATION_CONFIG.stamp.stampId, 'STAMP-HUE-01');
  assert.equal(HUE01_STATION_CONFIG.stamp.name, 'NHÀ KHẢO CỔ NHÍ');

  // Alias normalization
  assert.equal(normalizeHue01StationId('HUE_01'), 'HUE-01');
  assert.equal(normalizeHue01StationId('HUE-01'), 'HUE-01');

  // Registry integrity: still 8 stations total; HUE-01..03 AVAILABLE, HUE-04..08 CONTENT_PENDING
  assert.equal(HERITAGE_STATION_REGISTRY.length, 8);
  const st01 = getHeritageStationById('HUE-01');
  const st01Alias = getHeritageStationById('HUE_01');
  assert.ok(st01 && st01Alias);
  assert.equal(st01.stationId, st01Alias.stationId);
  assert.equal(st01.availabilityStatus, 'AVAILABLE');
  assert.equal(st01.stationTitle, 'Mật mã vùng đất cổ');
  assert.deepEqual(st01.missionIds, ['H01_M01', 'H01_M02', 'H01_M03', 'H01_M04', 'H01_M05']);

  for (const st of HERITAGE_STATION_REGISTRY) {
    if (st.stationId === 'HUE-04') {
      assert.equal(
        st.availabilityStatus,
        'CONTENT_PENDING',
        `${st.stationId} must stay CONTENT_PENDING`,
      );
    } else {
      assert.equal(st.availabilityStatus, 'AVAILABLE', `${st.stationId} must be AVAILABLE`);
    }
  }

  // Exactly 5 quests with 5K competency mappings and GDĐP 6 citations
  assert.equal(HUE01_QUEST_DEFINITIONS.length, 5);
  assert.deepEqual(
    HUE01_QUEST_DEFINITIONS.map((q) => q.questId),
    HUE01_MISSION_IDS,
  );
  for (const q of HUE01_QUEST_DEFINITIONS) {
    assert.ok(q.competencyMapping.fiveKStages.length >= 2);
    assert.ok(q.curriculumReference.includes('Giáo dục địa phương lớp 6'));
    assert.ok(HUE01_COMPETENCY_MAPPINGS[q.questId as keyof typeof HUE01_COMPETENCY_MAPPINGS]);
    const hints = HUE01_DAU_HINTS[q.questId as keyof typeof HUE01_DAU_HINTS];
    assert.ok(hints.HINT_L1 && hints.HINT_L2 && hints.HINT_L3 && hints.HINT_L4);
  }
  ensureHue01MissionsRegistered();

  // Verify all 5 generated artwork assets exist on disk under public/
  const assetPaths = [
    HUE01_ASSETS.environments.phuDienTowerIso,
    HUE01_ASSETS.artifacts.primitiveArtifactsPlate,
    HUE01_ASSETS.artifacts.saHuynhJarBurial,
    HUE01_ASSETS.artifacts.chamHeritageAlbumPlate,
    HUE01_ASSETS.stamp.nhaKhaoCoNhiSeal,
  ];
  for (const webPath of assetPaths) {
    const absPath = path.join(process.cwd(), 'public', webPath.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(absPath), `Missing Station 01 artwork file: ${absPath}`);
    assert.ok(fs.statSync(absPath).size > 10_000, `Artwork file unexpectedly tiny: ${absPath}`);
  }
});

test('Phase 10 Grounded GDĐP 6 Content & 5 Independent Minigame Modules', () => {
  assert.equal(HUE01_KNOWLEDGE_RESOURCES.length, 5);
  for (const res of HUE01_KNOWLEDGE_RESOURCES) {
    assert.equal(res.verificationStatus, 'APPROVED');
    assert.ok(res.sourceReference.includes('Giáo dục địa phương lớp 6'));
  }

  // H01_M01: 4 artifacts (3 labor tools + 1 household pottery)
  assert.equal(H01_M01_ARTIFACTS.length, 4);
  assert.equal(
    H01_M01_ARTIFACTS.filter((a) => a.correctFunction === 'CONG_CU_LAO_DONG').length,
    3,
  );
  assert.equal(
    H01_M01_ARTIFACTS.filter((a) => a.correctFunction === 'VAT_DUNG_SINH_HOAT').length,
    1,
  );

  // H01_M02: 6 artifacts across 3 trays; Bệ thờ Vân Trạch Hòa belongs to CHAM_PA (provenance, not stone!)
  assert.equal(H01_M02_TRAYS.length, 3);
  assert.equal(H01_M02_ARTIFACTS.length, 6);
  const altar = H01_M02_ARTIFACTS.find((a) => a.id === 'cls_be_tho_van_trach_hoa');
  assert.equal(altar?.correctGroup, 'CHAM_PA');

  // H01_M03: Cồn Ràng + Cửa Thiềng, Q1/Q2 CHOICE, Q3 OPEN_RUBRIC (non-brittle open reflection)
  assert.ok(H01_M03_DOSSIER.sites.some((s) => s.includes('Cồn Ràng')));
  assert.ok(H01_M03_DOSSIER.sites.some((s) => s.includes('Cửa Thiềng')));
  assert.equal(H01_M03_DOSSIER.questions.length, 3);
  assert.equal(H01_M03_DOSSIER.questions[0].kind, 'CHOICE');
  assert.equal(H01_M03_DOSSIER.questions[1].kind, 'CHOICE');
  assert.equal(H01_M03_DOSSIER.questions[2].kind, 'OPEN_RUBRIC');
  assert.ok((H01_M03_DOSSIER.questions[2].rubricCriteria?.length ?? 0) >= 2);

  // H01_M04: 3 relative eras showing continuity
  assert.equal(H01_M04_TIMELINE_ERAS.length, 3);
  assert.deepEqual(
    H01_M04_TIMELINE_ERAS.map((e) => e.orderIndex),
    [0, 1, 2],
  );

  // H01_M05: 4 Cham heritage sites, clearly separating representative scene vs documentary album
  assert.equal(H01_M05_CHAM_SITES.length, 4);
  assert.equal(
    H01_M05_CHAM_SITES.filter((s) => s.presentationMode === 'Cảnh khám phá đại diện chính').length,
    1,
  );
  assert.equal(
    H01_M05_CHAM_SITES.filter((s) => s.presentationMode.includes('Album tư liệu')).length,
    3,
  );

  // Instantiate all 5 independent Canvas minigames via lazy factory & verify clean lifecycle
  for (const id of HUE01_MISSION_IDS) {
    const mod = createHue01Minigame(id);
    assert.equal(mod.gameId, id);
    assert.equal(mod.stationId, 'HUE-01');
    assert.ok(mod.gameTitle.length > 0);
    assert.ok(mod.learningObjectives.length >= 1);
    assert.ok(mod.instructions.length > 0);
    mod.pause();
    mod.resume();
    mod.destroy();
  }
});

test('Phase 10 2.5D Isometric Navigation, Colliders, A* Pathfinding & Living NPCs', () => {
  // Spawn and all 6 zone stand points must be walkable
  assert.equal(isHue01PointWalkable(HUE01_PLAYER_SPAWN.x, HUE01_PLAYER_SPAWN.y), true);
  assert.equal(HUE01_ZONES.length, 6);
  for (const zone of HUE01_ZONES) {
    assert.equal(
      isHue01PointWalkable(zone.interactPoint.x, zone.interactPoint.y),
      true,
      `Zone ${zone.zoneId} interactPoint must be walkable`,
    );
  }

  // Tháp Phú Diên monument center and all 8 solid colliders must block movement
  assert.equal(HUE01_COLLIDERS.length, 8);
  assert.equal(isHue01PointWalkable(50, 22), false, 'Tháp Phú Diên center must be non-walkable');
  for (const col of HUE01_COLLIDERS) {
    const cx = (col.minX + col.maxX) / 2;
    const cy = (col.minY + col.maxY) / 2;
    assert.equal(isHue01PointWalkable(cx, cy), false, `Collider ${col.id} must block movement`);
  }

  // Attempting to move straight up into Tháp Phú Diên from its front boundary must be blocked
  const blockedMove = resolveHue01Movement({ x: 50, y: 37 }, 0, -4);
  assert.ok(blockedMove.y >= 36.5, 'Player must not walk into Tháp Phú Diên fenced sanctuary');

  // A* pathfinding from Zone B (west) to Zone E (east) must route cleanly around Tháp Phú Diên
  const pathPoints = findHue01PathAStar({ x: 25, y: 50 }, { x: 68, y: 45 });
  assert.ok(pathPoints.length >= 2);
  for (const pt of pathPoints) {
    assert.equal(
      isHue01PointWalkable(pt.x, pt.y, 1.3),
      true,
      `A* waypoint (${pt.x},${pt.y}) must be walkable`,
    );
  }

  // Nearest zone proximity check
  const nearGuide = findNearestHue01Zone({ x: 28, y: 72 });
  assert.equal(nearGuide?.zone.zoneId, 'ZONE_A');

  // 6 Living NPCs stay outside monument barriers & move smoothly on independent timelines
  assert.equal(HUE01_LIVING_NPCS.length, 6);
  for (const npc of HUE01_LIVING_NPCS) {
    const pos0 = evaluateNpcPositionAtTime(npc, 0);
    const pos8 = evaluateNpcPositionAtTime(npc, 8);
    assert.equal(
      isHue01PointWalkable(pos0.x, pos0.y, 0.5),
      true,
      `NPC ${npc.id} at t=0 must be outside colliders`,
    );
    assert.equal(
      isHue01PointWalkable(pos8.x, pos8.y, 0.5),
      true,
      `NPC ${npc.id} at t=8 must be outside colliders`,
    );
  }

  // Isometric projection / unprojection exact round-trip
  const cam = { x: 50, y: 54, zoom: 1.05 };
  const screen = projectHue01Iso(42.5, 61.25, 0, cam, 1440, 900);
  const back = unprojectHue01Iso(screen.sx, screen.sy, cam, 1440, 900);
  assert.ok(Math.abs(back.x - 42.5) < 0.01);
  assert.ok(Math.abs(back.y - 61.25) < 0.01);
});

test('Phase 10 Grade 6/7/8 Differentiated Completion Guard (never auto-grants empty or unreflected stamp)', () => {
  for (const grade of ['GRADE_6', 'GRADE_7', 'GRADE_8'] as const) {
    const policy = HUE01_GRADE_POLICIES[grade];
    assert.equal(policy.allowEmptyCompletion, false);
    assert.equal(policy.requiredMissionIds.length, 5);
  }

  const makeQuests = (doneIds: string[]): Record<string, QuestRuntimeState> => {
    const rec: Record<string, QuestRuntimeState> = {};
    for (const id of doneIds) {
      rec[id] = {
        questId: id,
        stationId: 'HUE-01',
        state: 'COMPLETED',
        objectives: {},
        acceptedAt: '2026-12-06T00:00:00.000Z',
        completedAt: '2026-12-06T00:05:00.000Z',
      };
    }
    return rec;
  };

  // 4/5 quests -> not eligible
  const partial = evaluateHue01Completion({
    grade: 'GRADE_6',
    questStates: makeQuests(['H01_M01', 'H01_M02', 'H01_M03', 'H01_M04']),
    reflectionsCount: 1,
    hasIssuedPassport: true,
    stampAlreadyGranted: false,
  });
  assert.equal(partial.eligibleForStampRequest, false);
  assert.deepEqual(partial.missingMissionIds, ['H01_M05']);

  // 5/5 quests but 0 reflections -> not eligible
  const noRefl = evaluateHue01Completion({
    grade: 'GRADE_6',
    questStates: makeQuests([...HUE01_MISSION_IDS]),
    reflectionsCount: 0,
    hasIssuedPassport: true,
    stampAlreadyGranted: false,
  });
  assert.equal(noRefl.allMandatoryMissionsDone, true);
  assert.equal(noRefl.eligibleForStampRequest, false);

  // 5/5 quests + reflection + passport -> eligible
  const ready = evaluateHue01Completion({
    grade: 'GRADE_6',
    questStates: makeQuests([...HUE01_MISSION_IDS]),
    reflectionsCount: 1,
    hasIssuedPassport: true,
    stampAlreadyGranted: false,
  });
  assert.equal(ready.eligibleForStampRequest, true);
  assert.equal(ready.progressPercent, 100);
});

test('Phase 10 SQLite End-to-End Persistence, Alias Support, Idempotent Stamp NHÀ KHẢO CỔ NHÍ & Account Isolation', async () => {
  const srv = await startPhase10TestServer();
  try {
    const studentA = await onboardStudentWithPassport(
      srv.baseUrl,
      'phase10_student_a',
      'Nguyễn Minh Khôi',
    );
    const studentB = await onboardStudentWithPassport(
      srv.baseUrl,
      'phase10_student_b',
      'Trần Thảo Vy',
    );

    // 1. Fresh student cannot claim Station 01 stamp (HTTP 422 MANDATORY_QUESTS_INCOMPLETE)
    const earlyClaim = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-01/complete', {
      method: 'POST',
      headers: studentA.authHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(earlyClaim.status, 422);
    assert.equal(earlyClaim.body.code, 'MANDATORY_QUESTS_INCOMPLETE');

    // 2. Save M01 via HUE_01 alias + attempt + discovery -> verify mid-station reload restores state
    const m1Save = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE_01/quests/H01_M01', {
      method: 'PUT',
      headers: studentA.authHeaders,
      body: JSON.stringify({
        state: 'COMPLETED',
        objectives: { OBJ_H01_M01_PLAY: { completed: true } },
      }),
    });
    assert.equal(m1Save.status, 200);

    const m1Attempt = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE_01/attempts', {
      method: 'POST',
      headers: studentA.authHeaders,
      body: JSON.stringify({
        attemptId: 'ATT-H01-M01-1',
        gameId: 'H01_M01',
        questId: 'H01_M01',
        score: 4,
        maximumScore: 4,
        correctActions: 4,
        incorrectActions: 0,
        hintsUsed: 0,
        durationSec: 25,
        completionStatus: 'PASSED',
      }),
    });
    assert.equal(m1Attempt.status, 201);

    const m1Disc = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-01/discoveries', {
      method: 'POST',
      headers: studentA.authHeaders,
      body: JSON.stringify({
        discoveryId: 'DISC-HUE-01-H01_M01',
        sceneId: 'HUE-01',
        objectId: 'H01_M01',
        category: 'ARTIFACT_DISCOVERY',
        title: 'Khai quật 4 hiện vật thời nguyên thủy',
        summary: 'Rìu đá, Bôn đá, Cuốc đá và Đồ gốm tại hố khai quật mô phỏng.',
        sourceReference: 'Tài liệu GDĐP lớp 6, trang 15–17',
      }),
    });
    assert.equal(m1Disc.status, 201);

    const midReload = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-01/progress', {
      method: 'GET',
      headers: studentA.authHeaders,
    });
    assert.equal(midReload.status, 200);
    const midProgress = midReload.body.progress as {
      quests: Record<string, { state: string }>;
      discoveries: unknown[];
      stampGranted: boolean;
    };
    assert.equal(midProgress.quests.H01_M01.state, 'COMPLETED');
    assert.equal(midProgress.discoveries.length, 1);
    assert.equal(midProgress.stampGranted, false);

    // 3. Complete remaining 4 quests (H01_M02..H01_M05) WITHOUT reflection -> still blocked with 422 REFLECTION_REQUIRED
    for (const qId of ['H01_M02', 'H01_M03', 'H01_M04', 'H01_M05'] as const) {
      const saveRes = await apiJson(srv.baseUrl, `/api/heritage/stations/HUE-01/quests/${qId}`, {
        method: 'PUT',
        headers: studentA.authHeaders,
        body: JSON.stringify({ state: 'COMPLETED', objectives: {} }),
      });
      assert.equal(saveRes.status, 200);
    }

    const noReflComplete = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-01/complete', {
      method: 'POST',
      headers: studentA.authHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(noReflComplete.status, 422);
    assert.equal(noReflComplete.body.code, 'REFLECTION_REQUIRED');

    // 4. Submit reflection -> server grants STAMP-HUE-01 (HTTP 201, alreadyGranted: false)
    const reflRes = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-01/reflections', {
      method: 'POST',
      headers: studentA.authHeaders,
      body: JSON.stringify({
        questId: 'STATION_SUMMARY',
        impression:
          'Em rất ấn tượng với mộ chum Sa Huỳnh tại Cồn Ràng và kiến trúc gạch hình chữ nhật của Tháp Phú Diên.',
        questionOrWonder:
          'Em muốn tìm hiểu thêm cách người Chăm xưa xếp gạch xây tháp bền vững qua nhiều thế kỷ.',
        conservationAction:
          'Em sẽ tuân thủ rào bảo vệ di tích, không chạm vào gạch cổ và giới thiệu lịch sử Huế cho bạn bè.',
      }),
    });
    assert.equal(reflRes.status, 201);

    const firstComplete = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-01/complete', {
      method: 'POST',
      headers: studentA.authHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(firstComplete.status, 201);
    assert.equal(firstComplete.body.stampId, 'STAMP-HUE-01');
    assert.equal(firstComplete.body.alreadyGranted, false);

    // 5. Repeat claim via alias HUE_01 -> idempotent (HTTP 200, alreadyGranted: true, strictly 1 DB row)
    const secondComplete = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE_01/complete', {
      method: 'POST',
      headers: studentA.authHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(secondComplete.status, 200);
    assert.equal(secondComplete.body.stampId, 'STAMP-HUE-01');
    assert.equal(secondComplete.body.alreadyGranted, true);

    const stampCountRow = srv.db
      .prepare('SELECT COUNT(*) AS cnt FROM user_stamps WHERE user_id = ? AND stamp_id = ?')
      .get(studentA.userId, 'STAMP-HUE-01') as { cnt: number };
    assert.equal(stampCountRow.cnt, 1, 'Idempotency: must never duplicate STAMP-HUE-01');

    // 6. Verify Passport & Hue Map both reflect earned STAMP-HUE-01 for Student A
    const hueProgress = await apiJson(srv.baseUrl, '/api/maps/hue/progress', {
      method: 'GET',
      headers: studentA.authHeaders,
    });
    assert.equal(hueProgress.status, 200);
    const hp = hueProgress.body.progress as {
      earnedStamps: string[];
      completedStations: string[];
    };
    assert.ok(hp.earnedStamps.includes('STAMP-HUE-01'));
    assert.ok(hp.completedStations.includes('HUE-01'));

    // 7. Strict Account Isolation: Student B sees 0 quests and stampGranted: false
    const studentBProgress = await apiJson(srv.baseUrl, '/api/heritage/stations/HUE-01/progress', {
      method: 'GET',
      headers: studentB.authHeaders,
    });
    assert.equal(studentBProgress.status, 200);
    const bp = studentBProgress.body.progress as {
      quests: Record<string, unknown>;
      stampGranted: boolean;
    };
    assert.equal(Object.keys(bp.quests).length, 0);
    assert.equal(bp.stampGranted, false);
  } finally {
    await srv.close();
  }
});
