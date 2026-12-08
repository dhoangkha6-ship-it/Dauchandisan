import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../../server/app.ts';
import { createDatabase } from '../../server/db.ts';
import {
  FPT_SCHOOL_HUE_ORIGIN,
  HUE_STATION_GEO_REGISTRY,
  UNVERIFIED_DISTANCE_TEXT,
  computeHaversineKm,
  formatVerifiedRoadDistance,
  getHueGeoRecord,
  projectGeoToHueMap,
} from '../features/maps/hue/HueGeoRegistry';
import {
  OUTFIT_CATALOG,
  createDefaultCharacterDraft,
} from '../features/character/config/characterCatalog';
import { resolveJourneyTransition } from '../components/transitions/journeyTransitionLogic';
import { CharacterGender } from '../domain/types/enums';

const ROOT = process.cwd();

test('HueGeoRegistry: 8 georeferenced stations, FPT origin, and strictly honest verified distance ONLY on HUE-03', () => {
  assert.equal(HUE_STATION_GEO_REGISTRY.length, 8);
  assert.ok(FPT_SCHOOL_HUE_ORIGIN.latitude > 16.4 && FPT_SCHOOL_HUE_ORIGIN.latitude < 16.5);
  assert.ok(FPT_SCHOOL_HUE_ORIGIN.longitude > 107.55 && FPT_SCHOOL_HUE_ORIGIN.longitude < 107.68);

  const hue03 = getHueGeoRecord('HUE-03');
  assert.ok(hue03, 'HUE-03 must exist in HueGeoRegistry');
  assert.equal(hue03.routeDistanceKm, 7.5);

  const hue03Dist = formatVerifiedRoadDistance('HUE-03');
  assert.equal(hue03Dist.isVerified, true);
  assert.ok(hue03Dist.label.includes('7.5 km'));

  // All 7 other stations must NOT fabricate verified road distances
  for (const station of HUE_STATION_GEO_REGISTRY) {
    const pos = projectGeoToHueMap(station.latitude, station.longitude);
    assert.ok(pos.xPct >= 4 && pos.xPct <= 96, `${station.stationId} xPct out of map bounds`);
    assert.ok(pos.yPct >= 4 && pos.yPct <= 96, `${station.stationId} yPct out of map bounds`);

    const straightKm = computeHaversineKm(
      FPT_SCHOOL_HUE_ORIGIN.latitude,
      FPT_SCHOOL_HUE_ORIGIN.longitude,
      station.latitude,
      station.longitude,
    );
    assert.ok(straightKm >= 1 && straightKm <= 35, `${station.stationId} haversine sanity failed`);

    if (station.stationId !== 'HUE-03') {
      assert.equal(
        station.routeDistanceKm,
        null,
        `${station.stationId} must not fabricate a verified road distance`,
      );
      const dist = formatVerifiedRoadDistance(station.stationId);
      assert.equal(dist.isVerified, false);
      assert.equal(dist.label, UNVERIFIED_DISTANCE_TEXT);
    }
  }
});

test('FPT School Huế orange uniform is default starting outfit with zero logo & dual draft signatures work', () => {
  const defaultOutfit = OUTFIT_CATALOG.find((o) => o.id === 'uniform_default');
  assert.ok(defaultOutfit);
  assert.equal(defaultOutfit.swatchColor, '#F58220');
  assert.ok(defaultOutfit.label.includes('FPT School Huế'));

  const draftByUser = createDefaultCharacterDraft('USR-99', 'Bảo Ngọc');
  assert.equal(draftByUser.userId, 'USR-99');
  assert.equal(draftByUser.displayName, 'Bảo Ngọc');
  assert.equal(draftByUser.outfitId, 'uniform_default');
  assert.equal(draftByUser.gender, CharacterGender.MALE);

  const draftByGender = createDefaultCharacterDraft(CharacterGender.FEMALE);
  assert.equal(draftByGender.gender, CharacterGender.FEMALE);
  assert.equal(draftByGender.baseCharacterId, 'student_girl_default');
  assert.equal(draftByGender.outfitId, 'uniform_default');
});

test('JourneyTransitionLogic: HUE-03 uses accurate 2D description and homepage stays static (NONE)', () => {
  const hue03Transition = resolveJourneyTransition('/student/map/hue', '/student/heritage/HUE-03');
  assert.equal(hue03Transition.kind, 'SCENE_REVEAL');
  assert.equal(hue03Transition.subtitle.toLowerCase().includes('3d'), false);

  const homeTransition = resolveJourneyTransition('/student/school', '/');
  assert.equal(homeTransition.kind, 'NONE');
});

test('Student-facing routes strip internal curriculum review status while Teacher/Admin retain full metadata', async () => {
  const db = createDatabase(':memory:');
  const app = createApiApp(db, { loginMaxAttempts: 20, registerMaxAttempts: 50 });
  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // Register student
    const stuRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'STUDENT',
        displayName: 'Học Sinh Kiểm Thử',
        identifier: 'qa.student.v7',
        password: 'StudentPass2026',
        confirmPassword: 'StudentPass2026',
        classCode: 'HUE-7A1',
      }),
    });
    const stuData = (await stuRes.json()) as { accessToken: string };
    assert.equal(stuRes.status, 201);

    // Bootstrap super admin
    const adminRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin.v7@dauchandisan.edu.vn',
        password: 'AdminPassword2026',
        confirmPassword: 'AdminPassword2026',
      }),
    });
    const adminData = (await adminRes.json()) as { accessToken: string };
    assert.equal(adminRes.status, 201);

    // Student GET /api/curriculum/citations must strip internal review metadata
    const stuCitationsRes = await fetch(`${baseUrl}/api/curriculum/citations`, {
      headers: { Authorization: `Bearer ${stuData.accessToken}` },
    });
    assert.equal(stuCitationsRes.status, 200);
    const stuCitations = (await stuCitationsRes.json()) as {
      citations: { byStation: Record<string, Array<Record<string, unknown>>> };
    };
    const stuHue01 = stuCitations.citations.byStation['HUE-01'] ?? [];
    assert.ok(stuHue01.length > 0);
    for (const c of stuHue01) {
      assert.equal('reviewStatus' in c, false, 'Student citations must not expose reviewStatus');
      assert.equal('teacherApproved' in c, false, 'Student citations must not expose teacherApproved');
      assert.equal('displayStatus' in c, false, 'Student citations must not expose displayStatus');
    }

    // Admin GET /api/curriculum/citations retains review metadata
    const adminCitationsRes = await fetch(`${baseUrl}/api/curriculum/citations`, {
      headers: { Authorization: `Bearer ${adminData.accessToken}` },
    });
    assert.equal(adminCitationsRes.status, 200);
    const adminCitations = (await adminCitationsRes.json()) as {
      citations: { byStation: Record<string, Array<Record<string, unknown>>> };
    };
    const adminHue01 = adminCitations.citations.byStation['HUE-01'] ?? [];
    assert.ok(adminHue01.length > 0);
    assert.equal('reviewStatus' in adminHue01[0], true);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.close();
  }
});

test('V6/V7 UI Architecture Invariants: SourceCitationButton role-gated, no shortcut teleport buttons, bright passport journal', () => {
  const citationBtnSrc = fs.readFileSync(
    path.join(ROOT, 'src/heritage/shared/components/SourceCitationButton.tsx'),
    'utf8',
  );
  assert.ok(
    citationBtnSrc.includes('TEACHER') && citationBtnSrc.includes('SUPER_ADMIN'),
    'SourceCitationButton must only render for Teacher/Super Admin',
  );

  const schoolIsoSrc = fs.readFileSync(
    path.join(ROOT, 'src/features/school/isometric/SchoolIsometricMap.tsx'),
    'utf8',
  );
  assert.equal(
    schoolIsoSrc.includes('QUICK_DESTINATIONS'),
    false,
    'SchoolIsometricMap must not include shortcut teleport dock buttons',
  );

  const passportCss = fs.readFileSync(
    path.join(ROOT, 'src/features/passport/passport.css'),
    'utf8',
  );
  assert.ok(passportCss.includes('#357D68'), 'Passport must use bright Jade Travel Journal palette');
  assert.ok(passportCss.includes('#FFF8E8'), 'Passport pages must use warm cream paper');

  const stampPageSrc = fs.readFileSync(
    path.join(ROOT, 'src/features/passport/PassportStampPage.tsx'),
    'utf8',
  );
  assert.equal(
    stampPageSrc.includes('<Lock'),
    false,
    'PassportStampPage must replace generic Lock icons with themed heritage stamp motifs',
  );
});
