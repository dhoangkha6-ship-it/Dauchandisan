import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createDatabase } from '../../server/db.ts';
import { createApiApp } from '../../server/app.ts';
import { getTeacherHueProgressSnapshot } from '../../server/hueMapRoutes.ts';
import { CharacterGender } from '../domain/types/enums';
import { createDefaultCharacterDraft } from '../features/character/config/characterCatalog';
import {
  buildDauStateGuidance,
  clampHueMapCameraState,
  computeHueCameraWorldPosition,
  DEFAULT_HUE_CAMERA_OVERVIEW,
  HUE_CAMERA_LIMITS,
  HUE_MAP_QUALITY_PROFILES,
  PHASE08_DAU_WELCOME_LINES,
  sampleHueTerrainHeight,
  samplePerfumeRiverCenterZ,
  samplePerfumeRiverDistance,
} from '../features/maps/hue/HueMapTerrainMath';
import {
  HERITAGE_STATION_REGISTRY,
  HUE_STARTING_POINT_3D,
  isStationSelectableNonLinear,
  resolveStationVisualState,
  STATION_GUIDE_CHARACTER_SLOTS,
} from '../features/maps/hue/HeritageStationRegistry';
import { HUE_MAP_ASSET_REGISTRY } from '../features/maps/hue/HueMapAssetRegistry';
import {
  evaluateStationTransitionReadiness,
  OFFICIAL_FIVE_K_FRAMEWORK,
} from '../features/maps/hue/MissionIntegrationAdapter';

async function startTestServer() {
  const db = createDatabase(':memory:');
  const app = createApiApp(db, { loginMaxAttempts: 50, registerMaxAttempts: 50 });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Failed to bind test server');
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

async function apiJson(baseUrl: string, path: string, init: RequestInit = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });
  const body = (await res.json()) as Record<string, unknown>;
  return { status: res.status, body };
}

test('Phase 08 Terrain & Perfume River Math: riverbed sits below water, plains above water, SW hills rise above plains', () => {
  const centerX = 0;
  const riverZ = samplePerfumeRiverCenterZ(centerX);
  const riverDistAtCenter = samplePerfumeRiverDistance(centerX, riverZ);
  assert.ok(riverDistAtCenter < 0, 'River centerline must have negative distance (inside channel)');

  const riverbedY = sampleHueTerrainHeight(centerX, riverZ);
  const centralPlainY = sampleHueTerrainHeight(-6, -11.5);
  const fptCampusY = sampleHueTerrainHeight(
    HUE_STARTING_POINT_3D.mapPosition.x,
    HUE_STARTING_POINT_3D.mapPosition.z,
  );
  const westernHillY = sampleHueTerrainHeight(-48, -14);
  const easternLagoonY = sampleHueTerrainHeight(52, 0);

  assert.ok(riverbedY < -0.5, `Perfume River bed (${riverbedY}) must sit below water level 0`);
  assert.ok(centralPlainY > 0.6 && centralPlainY < 2.2, `Central plain (${centralPlainY}) must sit cleanly above water`);
  assert.ok(fptCampusY > 0.6 && fptCampusY < 2.0, `FPT School terrace (${fptCampusY}) must sit flush above water`);
  assert.ok(westernHillY > 7.5, `Western hills (${westernHillY}) must rise significantly above central plain`);
  assert.ok(easternLagoonY < 0, `Eastern Tam Giang Lagoon (${easternLagoonY}) must drop below water level`);
});

test('Phase 08 3D Camera Clamping: keeps target inside Hue bounds and camera strictly above terrain height', () => {
  const extremeOut = clampHueMapCameraState({
    targetX: 999,
    targetZ: -999,
    distance: 2,
    polarAngle: 3.14,
    azimuthAngle: 5,
  });

  assert.equal(extremeOut.targetX, HUE_CAMERA_LIMITS.maxTargetX);
  assert.equal(extremeOut.targetZ, HUE_CAMERA_LIMITS.minTargetZ);
  assert.equal(extremeOut.distance, HUE_CAMERA_LIMITS.minDistance);
  assert.equal(extremeOut.polarAngle, HUE_CAMERA_LIMITS.maxPolarAngle);
  assert.equal(extremeOut.azimuthAngle, HUE_CAMERA_LIMITS.maxAzimuthAngle);

  // Even looking straight toward tall western hills at low oblique angle, camera clears terrain by >= minGroundClearance
  const hillCam = computeHueCameraWorldPosition({
    targetX: -38,
    targetZ: 10,
    distance: 16,
    polarAngle: HUE_CAMERA_LIMITS.maxPolarAngle,
    azimuthAngle: 0,
  });
  const groundBelow = Math.max(0, sampleHueTerrainHeight(hillCam.x, hillCam.z));
  assert.ok(
    hillCam.y >= groundBelow + HUE_CAMERA_LIMITS.minGroundClearance - 0.01,
    `Camera Y (${hillCam.y}) must stay at least ${HUE_CAMERA_LIMITS.minGroundClearance}m above terrain (${groundBelow})`,
  );

  // Overview camera sees the entire map comfortably
  const overviewPos = computeHueCameraWorldPosition(DEFAULT_HUE_CAMERA_OVERVIEW);
  assert.ok(overviewPos.y > 28, 'Default overview camera should have elevated 3D panoramic perspective');

  // 3 graphics quality tiers exist with strictly decreasing heavy ambient counts
  assert.ok(HUE_MAP_QUALITY_PROFILES.HIGH.treeCount > HUE_MAP_QUALITY_PROFILES.MEDIUM.treeCount);
  assert.ok(HUE_MAP_QUALITY_PROFILES.MEDIUM.treeCount > HUE_MAP_QUALITY_PROFILES.LOW.treeCount);
});

test('Phase 08 Eight-Station System: exact 01..08 stations, FPT School excluded, non-linear access & honest asset/content status', () => {
  assert.equal(HERITAGE_STATION_REGISTRY.length, 8);
  assert.equal(STATION_GUIDE_CHARACTER_SLOTS.length, 8);
  assert.equal(HUE_STARTING_POINT_3D.isHeritageStation, false);
  assert.equal(HUE_STARTING_POINT_3D.label, 'FPT School Huế');

  const numbers = HERITAGE_STATION_REGISTRY.map((s) => s.stationNumber);
  assert.deepEqual(numbers, ['01', '02', '03', '04', '05', '06', '07', '08']);

  // Every station sits cleanly on land (not sunk inside Perfume River) and supports non-linear exploration
  for (const st of HERITAGE_STATION_REGISTRY) {
    const h = sampleHueTerrainHeight(st.mapPosition.x, st.mapPosition.z);
    assert.ok(h > 0.4, `Station ${st.stationNumber} must sit on dry land, got y=${h}`);
    assert.equal(st.geographicPosition.gisVerified, false);
    assert.equal(st.prerequisiteStationIds.length, 0);
    assert.equal(isStationSelectableNonLinear(st, true), true);
    assert.equal(isStationSelectableNonLinear(st, false), false);
    if (st.stationId === 'HUE-04') {
      assert.equal(st.availabilityStatus, 'CONTENT_PENDING');
    } else {
      assert.equal(st.availabilityStatus, 'AVAILABLE');
    }
  }

  // Station 05 is freely selectable even when 01..04 are untouched
  const st05 = HERITAGE_STATION_REGISTRY[4];
  assert.equal(st05.stationId, 'HUE-05');
  assert.equal(
    resolveStationVisualState({
      station: st05,
      earnedStampIds: [],
      completedStations: [],
      inProgressStations: ['HUE-05'],
    }),
    'IN_PROGRESS',
  );
  assert.equal(
    resolveStationVisualState({
      station: st05,
      earnedStampIds: ['STAMP-HUE-05'],
      completedStations: ['HUE-05'],
      inProgressStations: ['HUE-05'],
    }),
    'COMPLETED',
  );

  // Mission Integration Adapter preserves 5K framework & blocks unissued passport cleanly
  assert.equal(OFFICIAL_FIVE_K_FRAMEWORK.length, 5);
  assert.equal(
    evaluateStationTransitionReadiness({ stationId: 'HUE-05', passportIssued: false }).reason,
    'PASSPORT_REQUIRED',
  );
  assert.equal(
    evaluateStationTransitionReadiness({ stationId: 'HUE-04', passportIssued: true }).reason,
    'CONTENT_PENDING',
  );
  assert.equal(
    evaluateStationTransitionReadiness({ stationId: 'HUE-05', passportIssued: true }).reason,
    'READY',
  );

  // Honest ASSET_REQUIRED disclosure for external .glb models
  assert.ok(
    HUE_MAP_ASSET_REGISTRY.some(
      (a) => a.assetId === 'external_glb_hue_landmarks' && a.source === 'ASSET_REQUIRED',
    ),
  );
});

test('Phase 08 Robot DẤU Script: exact welcome lines and state-aware progress guidance', () => {
  assert.equal(PHASE08_DAU_WELCOME_LINES.length, 4);
  assert.equal(PHASE08_DAU_WELCOME_LINES[0].text, 'Chào mừng bạn đến với Huế!');
  assert.ok(PHASE08_DAU_WELCOME_LINES[1].text.includes('8 điểm khám phá'));
  assert.ok(PHASE08_DAU_WELCOME_LINES[3].text.includes('hộ chiếu di sản'));

  const initial = buildDauStateGuidance({
    earnedStampsCount: 0,
    totalStations: 8,
    inProgressCount: 0,
    visitedCount: 0,
  });
  assert.equal(initial[0].text, 'Chào mừng bạn đến với Huế!');

  const inProgress = buildDauStateGuidance({
    earnedStampsCount: 1,
    totalStations: 8,
    inProgressCount: 2,
    visitedCount: 3,
  });
  assert.ok(inProgress[0].text.includes('2 trạm thực hiện dở'));

  const completedAll = buildDauStateGuidance({
    earnedStampsCount: 8,
    totalStations: 8,
    inProgressCount: 0,
    visitedCount: 8,
  });
  assert.ok(completedAll[0].text.includes('8/8'));
});

test('Phase 08 SQLite Backend `/api/maps/hue/progress`: auth, passport guard, non-linear visit persistence & ZERO fake stamps', async () => {
  const ctx = await startTestServer();
  try {
    // 1. Unauthenticated request blocked
    const unauth = await apiJson(ctx.baseUrl, '/api/maps/hue/progress');
    assert.equal(unauth.status, 401);

    // 2. Register active student
    const reg = await apiJson(ctx.baseUrl, '/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        role: 'STUDENT',
        displayName: 'Minh Khôi Huế',
        identifier: 'hue_map_student_01',
        password: 'HueMapPassword123!',
        confirmPassword: 'HueMapPassword123!',
      }),
    });
    assert.equal(reg.status, 201);
    const token = String(reg.body.accessToken);
    const userId = String((reg.body.user as { id: string }).id);
    const authHeaders = { Authorization: `Bearer ${token}` };

    // 3. Before receiving Passport, PUT /api/maps/hue/progress returns 403 PASSPORT_REQUIRED
    const blockedPut = await apiJson(ctx.baseUrl, '/api/maps/hue/progress', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ currentStationId: 'HUE-05', visitStationId: 'HUE-05' }),
    });
    assert.equal(blockedPut.status, 403);
    assert.equal(blockedPut.body.code, 'PASSPORT_REQUIRED');

    // 4. Walk real onboarding prerequisites: create character -> enter library -> issue Passport
    const draft = createDefaultCharacterDraft(CharacterGender.MALE);
    const charRes = await apiJson(ctx.baseUrl, '/api/character/me', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        displayName: 'Minh Khôi Huế',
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

    const libRes = await apiJson(ctx.baseUrl, '/api/library/progress', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        libraryIntroStarted: true,
        librarianMet: true,
        dialogueCompleted: true,
      }),
    });
    assert.equal(libRes.status, 200);

    const issued = await apiJson(ctx.baseUrl, '/api/passport/issue', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({}),
    });
    assert.ok(issued.status === 200 || issued.status === 201);

    // 5. Select Station 05 non-linearly (skipping 01..04) and save camera state
    const visitPut = await apiJson(ctx.baseUrl, '/api/maps/hue/progress', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        currentStationId: 'HUE-05',
        visitStationId: 'HUE-05',
        introSeen: true,
        mapCameraState: {
          targetX: -40.5,
          targetZ: 8.5,
          distance: 24,
          polarAngle: 0.88,
          azimuthAngle: 0.1,
        },
      }),
    });
    assert.equal(visitPut.status, 200);
    const saved = visitPut.body.progress as {
      passportIssued: boolean;
      currentStationId: string;
      visitedStations: string[];
      completedStations: string[];
      earnedStamps: string[];
      introSeen: boolean;
    };
    assert.equal(saved.passportIssued, true);
    assert.equal(saved.currentStationId, 'HUE-05');
    assert.deepEqual(saved.visitedStations, ['HUE-05']);
    assert.equal(saved.introSeen, true);

    // CRITICAL INVARIANT (§18–§19): visiting a station NEVER grants a stamp or marks it completed!
    assert.deepEqual(saved.completedStations, []);
    assert.deepEqual(saved.earnedStamps, []);

    // 6. Reject invalid station IDs cleanly
    const badStation = await apiJson(ctx.baseUrl, '/api/maps/hue/progress', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ currentStationId: 'HUE-99' }),
    });
    assert.equal(badStation.status, 400);

    // 7. Teacher snapshot hook (§25) reflects real SQLite counts accurately
    const teacherSnap = getTeacherHueProgressSnapshot(ctx.db, userId);
    assert.equal(teacherSnap.journeyStarted, true);
    assert.equal(teacherSnap.visitedCount, 1);
    assert.equal(teacherSnap.completedCount, 0);
    assert.equal(teacherSnap.earnedStampsCount, 0);
    assert.equal(teacherSnap.totalStations, 8);
  } finally {
    await ctx.close();
  }
});
