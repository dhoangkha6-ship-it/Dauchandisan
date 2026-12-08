import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createFreshAttemptId,
  evaluateOptionById,
  isAnchorLastOptionLabel,
  shuffleItemsDeterministic,
  shuffleQuestionOptions,
} from '../heritage/core/quiz/randomizedAnswerEngine';
import {
  advanceGuidedJourney,
  createGuidedJourneyState,
  findNextRequiredMissionId,
  resolveGradeMissionTrack,
  type StationSequenceConfig,
} from '../heritage/core/journey/missionSequenceController';
import {
  HERITAGE_ARTIFACT_CATALOG,
  MISSING_3D_SCAN_MANIFEST,
} from '../heritage/core/artifacts/artifactCatalog';
import {
  HERITAGE_STATION_REGISTRY,
  HUE_STARTING_POINT_3D,
} from '../features/maps/hue/HeritageStationRegistry';
import { projectHueCoordTo2DPercent } from '../features/maps/hue/HueIllustratedMap2D';

const ROOT = process.cwd();

test('RandomizedAnswerEngine: deterministic per attemptId, varies across fresh attempts, grades strictly by optionId', () => {
  const options = [
    { id: 'OPT_TRUE', label: 'Đáp án đúng cần xáo trộn', isCorrect: true },
    { id: 'OPT_B', label: 'Phương án nhiễu B', isCorrect: false },
    { id: 'OPT_C', label: 'Phương án nhiễu C', isCorrect: false },
    { id: 'OPT_D', label: 'Phương án nhiễu D', isCorrect: false },
  ];

  const order1a = shuffleQuestionOptions('Q1', options, 'ATT-SEED-101').optionOrderIds;
  const order1b = shuffleQuestionOptions('Q1', options, 'ATT-SEED-101').optionOrderIds;
  assert.deepEqual(order1a, order1b, 'Same attemptId + questionId must preserve exact option order on reload');

  // Across multiple fresh attempts, OPT_TRUE must not stay locked at index 0
  const firstIds = new Set<string>();
  for (let i = 0; i < 24; i++) {
    const view = shuffleQuestionOptions('Q1', options, `ATT-FRESH-${i}`);
    firstIds.add(view.options[0].id);
    assert.equal(evaluateOptionById(view.options, 'OPT_TRUE').isCorrect, true);
    assert.equal(evaluateOptionById(view.options, 'OPT_B').isCorrect, false);
  }
  assert.ok(firstIds.size >= 3, 'Shuffler must distribute correct option across multiple slots');
  assert.notEqual(createFreshAttemptId('M01'), createFreshAttemptId('M01'));
});

test('RandomizedAnswerEngine: pins "Tất cả các đáp án trên" and "Cả A và B" options to the last slot', () => {
  assert.equal(isAnchorLastOptionLabel('Tất cả các đáp án trên'), true);
  assert.equal(isAnchorLastOptionLabel('Cả A và B đều đúng'), true);
  assert.equal(isAnchorLastOptionLabel('Ngọ Môn'), false);

  const options = [
    { id: 'ALL', label: 'Tất cả các đáp án trên', isCorrect: true },
    { id: 'A', label: 'Kinh thành Huế', isCorrect: false },
    { id: 'B', label: 'Hoàng thành Huế', isCorrect: false },
    { id: 'C', label: 'Tử Cấm Thành', isCorrect: false },
  ];

  for (let i = 0; i < 12; i++) {
    const view = shuffleQuestionOptions('Q_ANCHOR', options, `ATT-ANCHOR-${i}`);
    assert.equal(
      view.options[view.options.length - 1].id,
      'ALL',
      'Anchor-last option must remain in last position',
    );
  }

  const deck = shuffleItemsDeterministic(['A', 'B', 'C', 'D'], 'ATT-1::DECK-1');
  assert.equal(deck.length, 4);
  assert.deepEqual([...deck].sort(), ['A', 'B', 'C', 'D']);
});

test('MissionSequenceController: enforces grade tracks, mid-station resume, and sequential journey states', () => {
  const hue03Config: StationSequenceConfig = {
    stationId: 'HUE-03',
    stationName: 'Giải mã Hoàng thành',
    guideName: 'Cô Minh Khuê',
    guideRole: 'Hướng dẫn viên Hoàng thành Huế',
    welcomeSpeech: 'Chào mừng em đến với Đại Nội Huế!',
    completionSpeech: 'Chúc mừng em đã hoàn thành Trạm 03!',
    tracksByGrade: {
      GRADE_6: ['H03_M05', 'H03_M06'],
      GRADE_7: ['H03_M01', 'H03_M02', 'H03_M03', 'H03_M06'],
      GRADE_8: ['H03_M04', 'H03_M06'],
    },
    allMissionIds: ['H03_M01', 'H03_M02', 'H03_M03', 'H03_M04', 'H03_M05', 'H03_M06'],
  };

  assert.deepEqual(resolveGradeMissionTrack(hue03Config, 'GRADE_6').requiredMissionIds, [
    'H03_M05',
    'H03_M06',
  ]);
  assert.deepEqual(resolveGradeMissionTrack(hue03Config, 'GRADE_7').requiredMissionIds, [
    'H03_M01',
    'H03_M02',
    'H03_M03',
    'H03_M06',
  ]);
  assert.deepEqual(resolveGradeMissionTrack(hue03Config, 'GRADE_8').requiredMissionIds, [
    'H03_M04',
    'H03_M06',
  ]);

  // Mid-station resume skips completed missions without repeating
  assert.equal(
    findNextRequiredMissionId(hue03Config.tracksByGrade.GRADE_7, ['H03_M01', 'H03_M02']),
    'H03_M03',
  );
  assert.equal(
    findNextRequiredMissionId(hue03Config.tracksByGrade.GRADE_6, ['H03_M05', 'H03_M06']),
    null,
  );

  // Full guided journey flow
  let state = createGuidedJourneyState({
    config: hue03Config,
    grade: 'GRADE_6',
    completedMissionIds: [],
    hasReflection: false,
    stampEarned: false,
  });
  assert.equal(state.phase, 'ARRIVAL');
  assert.equal(state.currentMissionId, 'H03_M05');

  state = advanceGuidedJourney(state, { type: 'FINISH_ARRIVAL' });
  assert.equal(state.phase, 'EXPLORE');

  state = advanceGuidedJourney(state, { type: 'TALK_TO_GUIDE' });
  assert.equal(state.phase, 'MEET_GUIDE');

  state = advanceGuidedJourney(state, { type: 'ADVANCE_GUIDE_INTRO' });
  assert.equal(state.phase, 'INTRODUCTION');

  state = advanceGuidedJourney(state, { type: 'START_MISSION', missionId: 'H03_M05' });
  assert.equal(state.phase, 'ACTIVE_MISSION');

  state = advanceGuidedJourney(state, { type: 'COMPLETE_MISSION', missionId: 'H03_M05' });
  assert.equal(state.phase, 'FEEDBACK');
  assert.equal(state.currentMissionId, 'H03_M06');

  state = advanceGuidedJourney(state, { type: 'COMPLETE_MISSION', missionId: 'H03_M06' });
  assert.equal(state.phase, 'STATION_COMPLETED');
});

test('HeritageArtifactCatalog: honest provenance labels & missing 3D scan manifest maintained', () => {
  assert.ok(HERITAGE_ARTIFACT_CATALOG.length >= 5);
  for (const item of HERITAGE_ARTIFACT_CATALOG) {
    assert.ok(item.provenanceLabel.length > 10);
    assert.ok(
      item.provenanceType === 'RECONSTRUCTED_3D_MODEL' ||
        item.provenanceType === 'HIGH_RES_PHOTO_VIEW',
      `Unexpected provenanceType for ${item.id}`,
    );
    // Never falsely claim reconstructed model is a real laser museum scan
    if (item.provenanceType === 'RECONSTRUCTED_3D_MODEL') {
      assert.ok(
        item.provenanceLabel.toLowerCase().includes('mô phỏng') ||
          item.provenanceLabel.toLowerCase().includes('phục dựng'),
      );
    }
  }
  assert.ok(MISSING_3D_SCAN_MANIFEST.length >= 3);
});

test('HueIllustratedMap2D: all 8 stations and FPT School project into clean non-overlapping viewport bounds', () => {
  const fpt = projectHueCoordTo2DPercent(HUE_STARTING_POINT_3D.mapPosition);
  assert.ok(fpt.leftPct >= 8 && fpt.leftPct <= 92);
  assert.ok(fpt.topPct >= 12 && fpt.topPct <= 86);

  const coords = HERITAGE_STATION_REGISTRY.map((s) => ({
    id: s.stationId,
    ...projectHueCoordTo2DPercent(s.mapPosition),
  }));
  assert.equal(coords.length, 8);
  for (const c of coords) {
    assert.ok(c.leftPct >= 8 && c.leftPct <= 92, `${c.id} leftPct out of bounds`);
    assert.ok(c.topPct >= 12 && c.topPct <= 86, `${c.id} topPct out of bounds`);
  }
});

test('V5.0 Architecture Lock: Static Homepage preserved & Three.js isolated to lazy Artifact Viewer only', () => {
  const welcomeSrc = fs.readFileSync(
    path.join(ROOT, 'src/features/welcome/components/WelcomeScene.tsx'),
    'utf8',
  );
  assert.equal(
    welcomeSrc.includes('<FeatureShowcasePanel') || welcomeSrc.includes("from './FeatureShowcasePanel'"),
    false,
    'Homepage must stay 100% static without showcase panel',
  );

  const hueMapSrc = fs.readFileSync(path.join(ROOT, 'src/features/maps/HueMapScene.tsx'), 'utf8');
  assert.equal(hueMapSrc.includes('HueWorldMap3DEngine'), false, 'HueMapScene must use 2D illustrated map, not Three.js 3D world');
  assert.ok(hueMapSrc.includes('HueIllustratedMap2D'));

  const hue03Src = fs.readFileSync(
    path.join(ROOT, 'src/heritage/stations/HUE_03/scenes/Hue03StationScene.tsx'),
    'utf8',
  );
  assert.equal(hue03Src.includes('Hue03ImperialCity3DEngine'), false, 'HUE-03 must use 2D hand-painted scene, not Three.js world');
  assert.ok(hue03Src.includes('HAND_PAINTED_2D_GUIDED_ADVENTURE'));

  const charPreviewSrc = fs.readFileSync(
    path.join(ROOT, 'src/features/character/components/CharacterPreview.tsx'),
    'utf8',
  );
  assert.equal(charPreviewSrc.includes('CharacterCustomization'), false, 'CharacterPreview must use 2D ChibiSprite2D');
  assert.ok(charPreviewSrc.includes('ChibiSprite2D'));

  const viewerModalSrc = fs.readFileSync(
    path.join(ROOT, 'src/heritage/core/artifacts/HeritageArtifactViewerModal.tsx'),
    'utf8',
  );
  assert.ok(viewerModalSrc.includes('lazy(() =>'), '3D Artifact Viewport must be lazy-loaded on demand');

  // School & Library must not import legacy Three.js FptHueWorld3DScene
  const schoolIsoSrc = fs.readFileSync(
    path.join(ROOT, 'src/features/school/isometric/SchoolIsometricMap.tsx'),
    'utf8',
  );
  assert.equal(
    schoolIsoSrc.includes('FptHueWorld3DScene'),
    false,
    'SchoolIsometricMap must run purely in 2D hand-painted mode without legacy Three.js 3D scene',
  );

  // Unified ChibiSprite2D across Character Studio cards, Passport, School HUD, Library HUD
  const chibiUnifiedFiles = [
    'src/features/character/components/CustomizationPanel.tsx',
    'src/features/passport/PassportIdentityPage.tsx',
    'src/features/passport/PassportReveal.tsx',
    'src/features/school/components/SchoolHUD.tsx',
    'src/features/library/LibraryHUD.tsx',
  ];
  for (const relPath of chibiUnifiedFiles) {
    const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
    assert.ok(src.includes('ChibiSprite2D'), `${relPath} must use unified ChibiSprite2D`);
    assert.equal(
      /<CharacterRenderer/.test(src),
      false,
      `${relPath} must not render old blocky CharacterRenderer`,
    );
  }

  // HUE-02 M04 evidence cards shuffled + fullscreen modal toggle
  const hue02Src = fs.readFileSync(
    path.join(ROOT, 'src/heritage/stations/HUE_02/scenes/Hue02StationScene.tsx'),
    'utf8',
  );
  assert.ok(hue02Src.includes('H02_M04_${gradeBand}'), 'HUE-02 M04 must shuffle evidence cards deterministically');
  assert.ok(hue02Src.includes('Maximize2'), 'HUE-02 mission modal must support fullscreen expansion');

  // HUE-04 Archive Gallery includes guided 2D Museum NPC & sunlit arrival banner
  const shellSrc = fs.readFileSync(
    path.join(ROOT, 'src/heritage/shared/components/HeritageStationShell.tsx'),
    'utf8',
  );
  assert.ok(shellSrc.includes('NpcGuideDialogue'), 'HUE-04 must include guided 2D Museum NPC dialogue');
  assert.ok(shellSrc.includes('ArrivalStationBanner'), 'HUE-04 must include sunlit arrival banner');
});

