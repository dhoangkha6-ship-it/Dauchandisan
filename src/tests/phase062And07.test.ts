import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ENVIRONMENT_ASSET_LIST,
  ENVIRONMENT_ASSET_REGISTRY,
  getEnvironmentAssetForZone,
} from '../features/school/config/environmentAssetRegistry';
import {
  CAMPUS_25D_ZONES,
  checkPortalTrigger25D,
  computeDepthScale25D,
  isWalkablePosition25D,
  projectZoneVisualY,
  resolveMovement25D,
  unprojectZoneVisualY,
  type Campus25DZoneId,
} from '../features/school/engine/fptCampus25D';
import {
  CHARACTER_26_FILTER_TABS,
  CHARACTER_REGISTRY_26,
  filterCharacterRegistry26,
  getCharacter26ById,
} from '../config/characterRegistry26';
import {
  HOANG_SA_CENTER,
  PHASE07_DAU_WORLD_MAP_SCRIPT,
  PROVINCE_HERITAGE_REGISTRY,
  TRUONG_SA_CENTER,
  VIETNAM_MAP_REGIONS,
  WORLD_MAP_ASSET_STATUS,
  projectVietnamGeo,
  resolveProvinceUnlockState,
} from '../features/maps/vietnamMapData';

test('Phase 06.2 Official FPT School Huế Environment Assets: all 8 WebP files exist on disk with valid adjacency graph', () => {
  assert.equal(ENVIRONMENT_ASSET_LIST.length, 8);
  const publicDir = path.resolve(process.cwd(), 'public');

  for (const spec of ENVIRONMENT_ASSET_LIST) {
    assert.ok(spec.publicPath.startsWith('/assets/environments/fpt-school-hue/'));
    assert.ok(spec.fileName.endsWith('.webp'));
    const diskPath = path.join(publicDir, spec.publicPath.replace(/^\//, ''));
    assert.equal(fs.existsSync(diskPath), true, `Missing asset on disk: ${diskPath}`);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 50_000, `Asset ${spec.id} should be a full-resolution WebP (>50KB)`);
    for (const adjId of spec.adjacentAssets) {
      assert.ok(ENVIRONMENT_ASSET_REGISTRY[adjId], `Invalid adjacent asset ${adjId} for ${spec.id}`);
    }
  }

  assert.equal(ENVIRONMENT_ASSET_REGISTRY.ENV_06.role, 'CLOSEUP_CAMERA');
  assert.equal(getEnvironmentAssetForZone('courtyard').id, 'ENV_01');
  assert.equal(getEnvironmentAssetForZone('lobby').id, 'ENV_02');
  assert.equal(getEnvironmentAssetForZone('fstar_corner').id, 'ENV_03');
  assert.equal(getEnvironmentAssetForZone('library_entrance').id, 'ENV_04');
  assert.equal(getEnvironmentAssetForZone('library').id, 'ENV_05');
  assert.equal(getEnvironmentAssetForZone('library_bookshelves').id, 'ENV_07');
  assert.equal(getEnvironmentAssetForZone('library_glass_view').id, 'ENV_08');
});

test('Phase 06.2 Connected 7-Zone 2.5D School & Library World: walkable spawns, solid obstacles & physical portal chain', () => {
  const allZones: Campus25DZoneId[] = [
    'courtyard',
    'lobby',
    'fstar_corner',
    'library_glass_view',
    'library_entrance',
    'library',
    'library_bookshelves',
  ];

  for (const z of allZones) {
    const layout = CAMPUS_25D_ZONES[z];
    assert.ok(layout, `Zone ${z} must exist`);
    assert.equal(
      isWalkablePosition25D(z, layout.defaultSpawn.x, layout.defaultSpawn.y),
      true,
      `Default spawn in ${z} must be walkable`,
    );
    const farScale = computeDepthScale25D(z, layout.walkBounds.minY);
    const nearScale = computeDepthScale25D(z, layout.walkBounds.maxY);
    assert.ok(nearScale > farScale, `Depth scaling in ${z} must increase toward foreground`);
  }

  // Full scenic portal chain: courtyard -> lobby -> fstar_corner & lobby -> library_glass_view -> library_entrance -> library -> library_bookshelves
  assert.equal(checkPortalTrigger25D('lobby', 15, 70)?.targetZone, 'fstar_corner');
  assert.equal(checkPortalTrigger25D('fstar_corner', 50, 91)?.targetZone, 'lobby');
  assert.equal(checkPortalTrigger25D('lobby', 86, 80)?.targetZone, 'library_glass_view');
  assert.equal(checkPortalTrigger25D('library_glass_view', 85, 82)?.targetZone, 'library_entrance');
  assert.equal(checkPortalTrigger25D('library_entrance', 58, 71)?.targetZone, 'library');
  assert.equal(checkPortalTrigger25D('library', 78, 73)?.targetZone, 'library_bookshelves');
  assert.equal(checkPortalTrigger25D('library_bookshelves', 30, 91)?.targetZone, 'library');

  // Solid collision blocks walking into glass wall in library_entrance and shelves 1 & 2 in library_bookshelves
  assert.equal(isWalkablePosition25D('library_entrance', 80, 70), false);
  const shelfPush = resolveMovement25D('library_bookshelves', 46, 78, 20, 0);
  assert.ok(shelfPush.x <= 51, 'Player must not clip into numbered bookshelves 1 & 2');

  // Grounded floor projection for ENV_01 courtyard & ENV_02 lobby with invertible pointer picking
  const teacherVisualY = projectZoneVisualY('courtyard', 72);
  const playerVisualY = projectZoneVisualY('courtyard', 86);
  assert.ok(teacherVisualY >= 82 && teacherVisualY <= 96, 'Courtyard Teacher must stand on entrance floor band');
  assert.ok(playerVisualY > teacherVisualY, 'Nearer courtyard player must project lower than Teacher');
  assert.ok(Math.abs(unprojectZoneVisualY('courtyard', teacherVisualY) - 72) < 1e-6);
  assert.ok(Math.abs(unprojectZoneVisualY('lobby', projectZoneVisualY('lobby', 74)) - 74) < 1e-6);
});

test('Character System 3D: 26 unique canonical characters, distinct student vs adult heights & honest ASSET_REQUIRED status', () => {
  assert.equal(CHARACTER_REGISTRY_26.length, 26);

  const uniqueIds = new Set(CHARACTER_REGISTRY_26.map((c) => c.id));
  assert.equal(uniqueIds.size, 26);

  const students = CHARACTER_REGISTRY_26.filter((c) => c.ageGroup === 'student');
  const adults = CHARACTER_REGISTRY_26.filter((c) => c.ageGroup === 'adult');
  assert.equal(students.length, 12); // 2 main players + 10 student NPCs
  assert.equal(adults.length, 14); // 2 teachers + 1 guide + 1 librarian + 4 staff + 6 heritage

  const maxStudentHeight = Math.max(...students.map((s) => s.targetHeightMeters));
  const minAdultHeight = Math.min(...adults.map((a) => a.targetHeightMeters));
  assert.ok(
    maxStudentHeight < minAdultHeight,
    `Student height (${maxStudentHeight}m) must be strictly lower than adult height (${minAdultHeight}m)`,
  );

  // Filter tabs cover all 26 cleanly
  assert.equal(CHARACTER_26_FILTER_TABS.length, 6);
  assert.equal(filterCharacterRegistry26('all').length, 26);
  assert.equal(filterCharacterRegistry26('players').length, 2);
  assert.equal(filterCharacterRegistry26('educators').length, 4);
  assert.equal(filterCharacterRegistry26('students').length, 10);
  assert.equal(filterCharacterRegistry26('staff').length, 4);
  assert.equal(filterCharacterRegistry26('heritage').length, 6);

  // Honest status until real binary .glb files exist
  assert.ok(CHARACTER_REGISTRY_26.every((c) => c.assetStatus === 'ASSET_REQUIRED'));
  assert.equal(getCharacter26ById('LIBRARIAN_01').group, 'librarians');
});

test('Phase 07 Vietnam Heritage World Map: 12 reference localities, Hue-only unlock, 4-line DẤU script & unlock state machine', () => {
  assert.equal(VIETNAM_MAP_REGIONS.length, 12);
  assert.equal(PROVINCE_HERITAGE_REGISTRY.length, 12);

  const unlocked = PROVINCE_HERITAGE_REGISTRY.filter((p) => p.available);
  assert.equal(unlocked.length, 1);
  assert.equal(unlocked[0].provinceId, 'region-hue');
  assert.equal(unlocked[0].totalStations, 8);

  // Exact 4-line Phase 07 Robot DẤU script
  assert.equal(PHASE07_DAU_WORLD_MAP_SCRIPT.length, 4);
  assert.equal(
    PHASE07_DAU_WORLD_MAP_SCRIPT[0].text,
    'Chào mừng bạn đến với Bản đồ Di sản Việt Nam!',
  );
  assert.ok(PHASE07_DAU_WORLD_MAP_SCRIPT[3].text.includes('chọn Huế'));

  // 4 Province unlock states
  assert.equal(
    resolveProvinceUnlockState({ available: false, completedStations: 0, totalStations: 6 }),
    'LOCKED',
  );
  assert.equal(
    resolveProvinceUnlockState({ available: true, completedStations: 0, totalStations: 8 }),
    'AVAILABLE',
  );
  assert.equal(
    resolveProvinceUnlockState({ available: true, completedStations: 3, totalStations: 8 }),
    'IN_PROGRESS',
  );
  assert.equal(
    resolveProvinceUnlockState({ available: true, completedStations: 8, totalStations: 8 }),
    'COMPLETED',
  );

  // Geographic integrity check: Hoang Sa east of Da Nang/Hue, Truong Sa southeast of Khanh Hoa
  const khanhHoa = VIETNAM_MAP_REGIONS.find((r) => r.id === 'region-khanhhoa');
  assert.ok(khanhHoa);
  const khPt = projectVietnamGeo(khanhHoa.geo);
  const tsPt = projectVietnamGeo(TRUONG_SA_CENTER);
  const hsPt = projectVietnamGeo(HOANG_SA_CENTER);
  assert.ok(tsPt.x > khPt.x && tsPt.y > khPt.y, 'Truong Sa must lie southeast of Khanh Hoa');
  assert.ok(hsPt.y < tsPt.y, 'Hoang Sa must lie strictly north of Truong Sa');

  // Honest asset status disclosure
  assert.equal(WORLD_MAP_ASSET_STATUS.geographicBase, 'VERIFIED_GEO_COORDINATES_SVG');
  assert.equal(WORLD_MAP_ASSET_STATUS.referenceMapImage, 'MAP_ASSET_REQUIRED');
  assert.equal(WORLD_MAP_ASSET_STATUS.customLandmarkImages, 'LANDMARK_ASSET_REQUIRED');
});
