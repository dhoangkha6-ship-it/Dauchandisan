import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations } from '../../server/db.ts';
import {
  OFFICIAL_FPT_SCHOOL_HUE_CLASSES,
  runV9Migrations,
  seedOfficialSchoolClasses,
} from '../../server/v9Schema.ts';
import {
  generateClassFormattedAccessCode,
  redeemAccessCodeInTransaction,
} from '../../server/accessControlService.ts';
import { hashToken } from '../../server/security.ts';
import {
  V10_SCENE_SPATIAL_CONFIGS,
  computeCharacterHeightPx,
  isWalkablePoint,
  resolveWalkablePosition,
} from '../heritage/core/scenes/WorldScaleSystem.ts';
import { HERITAGE_TRAVEL_STAMP_LIST } from '../features/passport/HeritageTravelStamps.tsx';
import { H03_M02_MOTIF_HOTSPOTS } from '../heritage/stations/HUE_03/station.content.ts';
import { HUE03_ASSET_VERIFICATION_MANIFEST } from '../heritage/stations/HUE_03/station.config.ts';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf-8');
}

function createMemoryDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  runMigrations(db);
  runV9Migrations(db);
  return db;
}

test('V10.0 §04: 13 official FPT School Huế classes (6A1–6A6, 7A1–7A5, 8A1–8A2) seed idempotently', () => {
  assert.equal(OFFICIAL_FPT_SCHOOL_HUE_CLASSES.length, 13);

  const db = createMemoryDb();
  // Call seed twice to guarantee idempotency with zero duplicates
  seedOfficialSchoolClasses(db);
  seedOfficialSchoolClasses(db);

  const rows = db
    .prepare(`SELECT class_code, grade_level, is_active FROM school_classes ORDER BY grade_level, class_code`)
    .all() as Array<{ class_code: string; grade_level: number; is_active: number }>;

  const codes = rows.map((r) => r.class_code);
  const expected = [
    '6A1', '6A2', '6A3', '6A4', '6A5', '6A6',
    '7A1', '7A2', '7A3', '7A4', '7A5',
    '8A1', '8A2',
  ];

  for (const exp of expected) {
    assert.ok(codes.includes(exp), `Missing required class ${exp}`);
  }
  assert.equal(new Set(codes).size, codes.length, 'Class codes must be unique');
  db.close();
});

test('V10.0 §04: Class-bound access code uses HUE-<CLASS>-<CSPRNG>, hashes with SHA-256, and binds student atomically', () => {
  const rawCode = generateClassFormattedAccessCode('7a2');
  assert.match(rawCode, /^HUE-7A2-[A-Z2-9]{6}$/);

  const codeHash = hashToken(rawCode);
  assert.notEqual(codeHash, rawCode);
  assert.equal(codeHash.length, 64);

  const db = createMemoryDb();

  // Seed a student user and a classroom-bound access code for 7A2
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO users (id, login_identifier, email, display_name, password_hash, role, account_status, created_at, updated_at)
     VALUES ('USR-TEST-7A2', 'student7a2', 'student7a2@fpt.edu.vn', 'Nguyễn Minh Anh', 'dummyhash', 'STUDENT', 'ACTIVE', ?, ?)`,
  ).run(nowIso, nowIso);

  db.prepare(
    `INSERT INTO access_codes
      (id, code_hash, masked_code, label, code_type, target_role, class_id, max_uses, used_count, status, created_at, updated_at)
     VALUES ('AC-7A2', ?, 'HUE-7A2***', 'Mã lớp 7A2', 'CLASSROOM', 'STUDENT', 'CLS-7A2', 40, 0, 'ACTIVE', ?, ?)`,
  ).run(codeHash, nowIso, nowIso);

  const result = redeemAccessCodeInTransaction(db, {
    rawCode,
    userId: 'USR-TEST-7A2',
    expectedRole: 'STUDENT',
    email: 'student7a2@fpt.edu.vn',
  });

  assert.equal(result.ok, true);
  assert.equal(result.linkedClassCode, '7A2');
  assert.equal(result.linkedClassId, 'CLS-7A2');
  assert.equal(result.linkedGradeLevel, 7);

  const membership = db
    .prepare(`SELECT class_id, grade_level, membership_status FROM student_class_memberships WHERE student_id = ?`)
    .get('USR-TEST-7A2') as { class_id: string; grade_level: number; membership_status: string } | undefined;

  assert.ok(membership, 'Student membership should be persisted automatically');
  assert.equal(membership.class_id, 'CLS-7A2');
  assert.equal(membership.grade_level, 7);
  assert.equal(membership.membership_status, 'ACTIVE');
  db.close();
});

test('V10.0 §05: WorldScaleSystem prevents standing on Station 05 craft table & Library obstacles', () => {
  // Station 05 craft table center (50, 75) MUST be non-walkable
  const tablePoint = { x: 50, y: 75 };
  assert.equal(isWalkablePoint(tablePoint, V10_SCENE_SPATIAL_CONFIGS.hue05Workshop), false);

  const resolved05 = resolveWalkablePosition(
    tablePoint,
    V10_SCENE_SPATIAL_CONFIGS.hue05Workshop.spawnPoint,
    V10_SCENE_SPATIAL_CONFIGS.hue05Workshop,
  );
  assert.equal(isWalkablePoint(resolved05, V10_SCENE_SPATIAL_CONFIGS.hue05Workshop), true);

  // FPT Library INFORMATION counter (44..55, 71..94), reading table (23..35, 63..80) & upper glass wall (49..56, 30..48) MUST be non-walkable
  assert.equal(isWalkablePoint({ x: 49, y: 82 }, V10_SCENE_SPATIAL_CONFIGS.fptLibrary), false);
  assert.equal(isWalkablePoint({ x: 29, y: 71 }, V10_SCENE_SPATIAL_CONFIGS.fptLibrary), false);
  assert.equal(isWalkablePoint({ x: 52, y: 40 }, V10_SCENE_SPATIAL_CONFIGS.fptLibrary), false);
  assert.equal(
    isWalkablePoint(V10_SCENE_SPATIAL_CONFIGS.fptLibrary.spawnPoint, V10_SCENE_SPATIAL_CONFIGS.fptLibrary),
    true,
  );

  // Perspective depth scaling grows smoothly from background (minY) to foreground (maxY)
  const farHeight = computeCharacterHeightPx(60, 720, V10_SCENE_SPATIAL_CONFIGS.fptLibrary.perspective);
  const nearHeight = computeCharacterHeightPx(94, 720, V10_SCENE_SPATIAL_CONFIGS.fptLibrary.perspective);
  assert.ok(nearHeight > farHeight, `Expected foreground height (${nearHeight}) > background (${farHeight})`);
});

test('V10.0 §02–§03: Unified THCS character system removes legacy elementary chibi PNGs & includes male+female teachers', () => {
  const registrySrc = readProjectFile('src/config/CharacterAssetRegistry.ts');
  const rolePageSrc = readProjectFile('src/features/auth/pages/RoleSelectionPage.tsx');
  const authPageSrc = readProjectFile('src/features/auth/pages/UnifiedAuthPage.tsx');

  assert.ok(!registrySrc.includes('_Pngtree'), 'Registry must not reference legacy elementary chibi PNG');
  assert.ok(!rolePageSrc.includes('_Pngtree'), 'RoleSelectionPage must not reference legacy elementary chibi PNG');
  assert.ok(!authPageSrc.includes('_Pngtree'), 'UnifiedAuthPage must not reference legacy elementary chibi PNG');

  assert.ok(registrySrc.includes('studentDuoPortrait'));
  assert.ok(registrySrc.includes('teacherDuoPortrait'));
  assert.ok(registrySrc.includes('teacher_male_default'));
  assert.ok(registrySrc.includes('teacher_female_default'));

  for (const anim of ['idle', 'walk', 'talk', 'wave', 'observe', 'read', 'interact', 'celebrate']) {
    assert.ok(registrySrc.includes(`'${anim}'`), `Missing animation state ${anim}`);
  }
});

test('V10.0 §01 & §10: Tailwind v4 @theme buttons fixed, Passport cover redesigned & 8 unique travel stamps configured', () => {
  const indexCss = readProjectFile('src/index.css');
  assert.ok(indexCss.includes('@theme'), 'index.css must define Tailwind v4 @theme tokens');
  assert.ok(indexCss.includes('--color-heritage-green'), 'index.css must register --color-heritage-green');

  const coverSrc = readProjectFile('src/features/passport/PassportCover.tsx');
  assert.ok(
    !coverSrc.includes('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'),
    'Passport cover must be a vibrant Huế cultural travel journal, not a government ID',
  );

  const stampPageSrc = readProjectFile('src/features/passport/PassportStampPage.tsx');
  assert.ok(!stampPageSrc.includes('<Lock'), 'PassportStampPage must never display lock icons');

  assert.equal(HERITAGE_TRAVEL_STAMP_LIST.length, 8);
  const uniqueShapes = new Set(HERITAGE_TRAVEL_STAMP_LIST.map((s) => s.shape));
  const uniqueColors = new Set(HERITAGE_TRAVEL_STAMP_LIST.map((s) => s.inkColor));
  assert.equal(uniqueShapes.size, 8, 'All 8 stations must have distinct stamp silhouettes');
  assert.equal(uniqueColors.size, 8, 'All 8 stations must have distinct stamp ink colors');
});

test('V10.0 §08: Station 03 separates Lăng tẩm Mandarin statue from Ngọ Môn and transparently marks pending photos', () => {
  const mandarin = H03_M02_MOTIF_HOTSPOTS.find((h) => h.id === 'MOTIF_MANDARIN');
  assert.ok(mandarin, 'MOTIF_MANDARIN hotspot must exist');
  assert.equal(mandarin.assetGroup, 'LANG_TAM_NGUYEN', 'Mandarin statue must NOT be pinned to Ngọ Môn');
  assert.equal(mandarin.assetStatus, 'PENDING_VERIFIED_PHOTO');

  const ngoMonCount = H03_M02_MOTIF_HOTSPOTS.filter((h) => h.assetGroup === 'HOANG_THANH_NGO_MON').length;
  assert.equal(ngoMonCount, 3, 'Only 3 architectural motifs belong on Ngọ Môn');

  assert.equal(HUE03_ASSET_VERIFICATION_MANIFEST.ngoMonKyDai.status, 'VERIFIED_DISTINCT_PHOTO');
  assert.equal(HUE03_ASSET_VERIFICATION_MANIFEST.daiNoiTopdown.status, 'DUPLICATE_PENDING_DISTINCT_PHOTO');
  assert.equal(HUE03_ASSET_VERIFICATION_MANIFEST.langTamMandarinCloseup.status, 'PENDING_VERIFIED_PHOTO');
});
