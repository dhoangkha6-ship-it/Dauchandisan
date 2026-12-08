import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express from 'express';
import { createDatabase } from '../../server/db.ts';
import { createApiApp } from '../../server/app.ts';
import {
  createHeritageGameplayRouter,
  getTeacherHeritageAnalyticsSnapshot,
} from '../../server/heritageGameplayRoutes.ts';
import { GameplayEventBus } from '../heritage/core/gameplay/GameplayEventBus.ts';
import { QuestEngine } from '../heritage/core/quests/QuestEngine.ts';
import { DialogueEngine } from '../heritage/core/dialogue/DialogueEngine.ts';
import {
  findNearestInteractable,
  triggerNpcInteraction,
  triggerObjectInteraction,
} from '../heritage/core/interactions/InteractionEngine.ts';
import { DiscoveryAndKnowledgeSystem } from '../heritage/core/discovery/DiscoverySystem.ts';
import {
  MINIGAME_ARCHETYPE_CATALOG,
  MinigameRegistry,
} from '../heritage/core/minigames/MinigameFramework.ts';
import {
  evaluateMinigameAttempt,
  summarizeLearningProcess,
} from '../heritage/core/assessment/AssessmentEngine.ts';
import { AiLearningCompanion } from '../heritage/core/ai/AiLearningCompanion.ts';
import { HeritageAudioEngine } from '../heritage/core/audio/HeritageAudioEngine.ts';
import { HeritageSceneManager } from '../heritage/core/scenes/HeritageSceneManager.ts';
import { createStationDefinitionTemplate } from '../heritage/templates/stationDefinition.template.ts';
import { createQuestDefinitionTemplate } from '../heritage/templates/questDefinition.template.ts';
import { createMinigameModuleTemplate } from '../heritage/templates/minigameModule.template.ts';
import { createSandboxTestMinigame } from '../heritage/sandbox/SandboxTestMinigame.ts';
import { ENVIRONMENT_ASSET_REGISTRY } from '../features/school/config/environmentAssetRegistry.ts';
import { createDefaultCharacterDraft } from '../features/character/config/characterCatalog.ts';
import { CharacterGender } from '../domain/types/enums.ts';
import type {
  DialogueScript,
  MinigameAttemptResult,
  QuestDefinition,
} from '../heritage/shared/types/heritageGameplay.types.ts';

function startServer(app: ReturnType<typeof express>) {
  return new Promise<{ baseUrl: string; close: () => Promise<void> }>((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      resolve({
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () =>
          new Promise<void>((res, rej) => server.close((err) => (err ? rej(err) : res()))),
      });
    });
  });
}

test('Phase 09 — Authentic FPT School Hue 8 official PNG assets are mapped alongside WebP paths', () => {
  const entries = Object.values(ENVIRONMENT_ASSET_REGISTRY);
  assert.equal(entries.length, 8);
  for (const entry of entries) {
    assert.ok(entry.officialPngPath.startsWith('/assets/aistudio/'));
    assert.ok(entry.officialPngPath.endsWith('.png'));
    assert.ok(entry.publicPath.endsWith('.webp'));
  }
});

test('Phase 09 — GameplayEventBus deduplicates eventId and prevents infinite re-entrant loops', () => {
  const bus = new GameplayEventBus();
  let calls = 0;
  bus.subscribe('OBJECT_OBSERVED', () => {
    calls += 1;
  });

  assert.equal(
    bus.emit({
      eventId: 'evt-unique-1',
      type: 'OBJECT_OBSERVED',
      stationId: 'HUE-01',
      source: 'test',
      payload: { objectId: 'OBJ-1' },
    }),
    true,
  );
  // Duplicate eventId ignored
  assert.equal(
    bus.emit({
      eventId: 'evt-unique-1',
      type: 'OBJECT_OBSERVED',
      stationId: 'HUE-01',
      source: 'test',
      payload: { objectId: 'OBJ-1' },
    }),
    false,
  );
  assert.equal(calls, 1);

  // Re-entrancy guard stops infinite cascade
  let cascadeCount = 0;
  bus.subscribe('CLUE_DISCOVERED', () => {
    cascadeCount += 1;
    bus.emit({
      eventId: `cascade-${cascadeCount}`,
      type: 'CLUE_DISCOVERED',
      stationId: 'HUE-01',
      source: 'test',
      payload: {},
    });
  });
  bus.emit({
    eventId: 'cascade-0',
    type: 'CLUE_DISCOVERED',
    stationId: 'HUE-01',
    source: 'test',
    payload: {},
  });
  assert.ok(cascadeCount <= 12, `Expected re-entrancy guard <= 12, got ${cascadeCount}`);
});

test('Phase 09 — QuestEngine enforces real completion conditions, flexible order, and never completes on open', () => {
  const bus = new GameplayEventBus();
  const qe = new QuestEngine(bus);

  const quest: QuestDefinition = {
    questId: 'Q-TEST-01',
    stationId: 'HUE-01',
    questTitle: 'Nhiệm vụ kiểm chứng',
    questNarrative: 'Test narrative',
    learningObjective: 'Test objective',
    curriculumReference: 'TEST',
    fiveKCompetencies: ['K1', 'K2', 'K3', 'K4', 'K5'],
    questType: 'MAIN',
    required: true,
    prerequisites: [],
    objectives: [
      {
        objectiveId: 'OBJ-OBS',
        type: 'OBSERVE_OBJECT',
        title: 'Observe',
        description: 'Observe object',
        targetId: 'OBJ-1',
        flexibleOrder: true,
      },
      {
        objectiveId: 'OBJ-GAME',
        type: 'COMPLETE_MINIGAME',
        title: 'Win minigame',
        description: 'Complete minigame',
        targetId: 'GAME-01',
        minScore: 3,
        flexibleOrder: true,
      },
      {
        objectiveId: 'OBJ-REFLECT',
        type: 'REFLECT_ON_LEARNING',
        title: 'Reflect',
        description: 'Submit reflection',
        targetId: 'HUE-01',
        flexibleOrder: true,
      },
    ],
    interactionTargets: ['OBJ-1'],
    associatedGameId: 'GAME-01',
    completionConditions: {
      requireAllMandatoryObjectives: true,
      requiresReflection: true,
    },
    feedbackRules: { onComplete: 'Done' },
    rewardRules: { contributesToStationStamp: true },
  };

  qe.registerQuests([quest]);
  assert.equal(qe.getState('Q-TEST-01')?.state, 'AVAILABLE');
  assert.equal(qe.acceptQuest('Q-TEST-01'), true);
  assert.equal(qe.getState('Q-TEST-01')?.state, 'ACCEPTED');

  // Merely starting a minigame must NOT complete the objective or quest
  bus.emit({
    eventId: 'mg-start-1',
    type: 'MINIGAME_STARTED',
    stationId: 'HUE-01',
    source: 'test',
    payload: { gameId: 'GAME-01' },
  });
  assert.equal(qe.completeQuestIfEligible('Q-TEST-01'), false);

  // Failing attempt (NEEDS_RETRY) must NOT complete the minigame objective
  const failedAttempt: MinigameAttemptResult = {
    attemptId: 'att-fail',
    userId: 'u1',
    gameId: 'GAME-01',
    questId: 'Q-TEST-01',
    stationId: 'HUE-01',
    startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    durationSec: 12,
    completedObjectives: [],
    correctActions: 1,
    incorrectActions: 2,
    hintsUsed: 1,
    score: 1,
    maximumScore: 3,
    completionStatus: 'NEEDS_RETRY',
    learningEvidence: {},
  };
  const minigameRegistry = new MinigameRegistry(bus);
  minigameRegistry.reportAttemptResult(failedAttempt);
  assert.equal(qe.getState('Q-TEST-01')?.objectives['OBJ-GAME'].completed, false);

  // Flexible order: complete reflection FIRST, then minigame, then observation
  bus.emit({
    eventId: 'refl-1',
    type: 'LEARNING_RESPONSE_SUBMITTED',
    stationId: 'HUE-01',
    source: 'test',
    payload: { kind: 'REFLECTION', stationId: 'HUE-01', passed: true },
  });
  assert.equal(qe.getState('Q-TEST-01')?.objectives['OBJ-REFLECT'].completed, true);

  minigameRegistry.reportAttemptResult({
    ...failedAttempt,
    attemptId: 'att-pass',
    score: 3,
    correctActions: 3,
    incorrectActions: 0,
    completionStatus: 'PASSED',
  });
  assert.equal(qe.getState('Q-TEST-01')?.objectives['OBJ-GAME'].completed, true);

  bus.emit({
    eventId: 'obs-1',
    type: 'OBJECT_OBSERVED',
    stationId: 'HUE-01',
    source: 'test',
    payload: { objectId: 'OBJ-1' },
  });
  assert.equal(qe.getState('Q-TEST-01')?.state, 'READY_TO_COMPLETE');
  assert.equal(qe.completeQuestIfEligible('Q-TEST-01'), true);
  assert.equal(qe.getState('Q-TEST-01')?.state, 'COMPLETED');
  qe.destroy();
});

test('Phase 09 — InteractionEngine, DialogueEngine, DiscoverySystem, Assessment, Robot DAU & Audio', async () => {
  const bus = new GameplayEventBus();
  const discovery = new DiscoveryAndKnowledgeSystem(bus);
  const dau = new AiLearningCompanion(discovery);
  const dialogue = new DialogueEngine(bus);

  // Knowledge Registry starts honestly empty -> CONTENT_REQUIRED
  const ungrounded = discovery.lookupGroundedResources('HUE-01', 'Đại Nội');
  assert.equal(ungrounded.status, 'CONTENT_REQUIRED');
  assert.equal(ungrounded.matches.length, 0);

  // Discovery recording is idempotent
  const d1 = discovery.recordDiscovery({
    stationId: 'HUE-01',
    sceneId: 'SC-1',
    objectId: 'OBJ-A',
    category: 'VISUAL_OBSERVATION',
    title: 'Quan sát A',
    summary: 'Mô tả A',
    sourceReference: 'Nội bộ',
  });
  const d2 = discovery.recordDiscovery({
    stationId: 'HUE-01',
    sceneId: 'SC-1',
    objectId: 'OBJ-A',
    category: 'VISUAL_OBSERVATION',
    title: 'Quan sát A',
    summary: 'Mô tả A',
    sourceReference: 'Nội bộ',
  });
  assert.equal(d1.isNew, true);
  assert.equal(d2.isNew, false);
  assert.equal(discovery.getDiscoveries('HUE-01').length, 1);

  // Robot AI DAU: L4 before any attempt is capped at L3, and free-form unknown question never fabricates
  const hintBeforeAttempt = dau.getScaffoldedHint(
    {
      stationId: 'HUE-01',
      stationTitle: 'Trạm 01',
      sceneId: 'SC-1',
      activeQuest: createQuestDefinitionTemplate({
        questId: 'Q1',
        stationId: 'HUE-01',
        questTitle: 'Test Q',
        learningObjective: 'Understand',
        curriculumReference: 'CONTENT REQUIRED',
      }),
      questState: {
        questId: 'Q1',
        stationId: 'HUE-01',
        state: 'IN_PROGRESS',
        acceptedAt: new Date().toISOString(),
        completedAt: null,
        objectives: {},
      },
      unlockedDiscoveries: discovery.getDiscoveries('HUE-01'),
      recentAttempts: [],
      hintsUsed: 0,
      isSandbox: false,
    },
    'HINT_L4',
  );
  assert.equal(hintBeforeAttempt.level, 'HINT_L3');
  assert.ok(hintBeforeAttempt.disclosureBadge.includes('AI CONNECTION REQUIRED'));

  const unknownAnswer = dau.answerGroundedQuestion(
    {
      stationId: 'HUE-01',
      stationTitle: 'Trạm 01',
      sceneId: 'SC-1',
      activeQuest: null,
      questState: null,
      unlockedDiscoveries: [],
      recentAttempts: [],
      hintsUsed: 0,
      isSandbox: false,
    },
    'Năm nào xây dựng công trình X?',
  );
  assert.ok(
    unknownAnswer.message.includes('chưa có trong kho học liệu đã được kiểm chứng') ||
      unknownAnswer.message.includes('chưa có trong bộ tài liệu'),
  );

  // DialogueEngine branching + InteractionEngine proximity
  const script: DialogueScript = {
    scriptId: 'S1',
    stationId: 'HUE-01',
    npcId: 'NPC-1',
    defaultEntryNodeId: 'N1',
    nodes: {
      N1: {
        dialogueId: 'N1',
        speakerId: 'NPC-1',
        speakerName: 'Guide',
        speakerRole: 'Role',
        text: 'Hello',
        choices: [{ choiceId: 'C1', label: 'Next', nextNodeId: 'N2' }],
      },
      N2: {
        dialogueId: 'N2',
        speakerId: 'NPC-1',
        speakerName: 'Guide',
        speakerRole: 'Role',
        text: 'Goodbye',
      },
    },
  };
  const sess = dialogue.startDialogue(script, {});
  assert.equal(sess?.currentNode.dialogueId, 'N1');
  const next = dialogue.selectChoice(script.nodes.N1.choices![0]);
  assert.equal(next.session?.currentNode.dialogueId, 'N2');
  assert.equal(dialogue.advanceLinear(), null);

  const npc = {
    npcId: 'NPC-1',
    displayName: 'Guide',
    roleTitle: 'Guide',
    sceneId: 'SC-1',
    position: { x: 20, y: 70 },
    interactionRadius: 15,
    behavior: 'GUIDE_STATIONARY' as const,
    dialogueScriptId: 'S1',
    assetStatus: 'APPROVED_RIG' as const,
  };
  const nearest = findNearestInteractable({
    playerPos: { x: 25, y: 72 },
    npcs: [npc],
    objects: [],
    questStates: {},
  });
  assert.equal(nearest?.id, 'NPC-1');
  assert.equal(triggerNpcInteraction({ eventBus: bus, stationId: 'HUE-01', npc }), true);
  assert.equal(
    triggerObjectInteraction({
      eventBus: bus,
      stationId: 'HUE-01',
      object: {
        objectId: 'O1',
        objectType: 'ARTIFACT',
        sceneId: 'SC-1',
        label: 'Obj',
        position: { x: 50, y: 70 },
        interactionRadius: 12,
        actionKind: 'OBSERVE',
        completionEvent: 'OBJECT_OBSERVED',
        repeatable: true,
      },
    }),
    true,
  );

  // Minigame 15 archetypes + Lazy Registry + AssessmentEngine non-punitive retry
  assert.equal(Object.keys(MINIGAME_ARCHETYPE_CATALOG).length, 15);
  const registry = new MinigameRegistry(bus);
  registry.register({
    gameId: 'SANDBOX_TEST_GAME_01',
    stationId: 'SANDBOX-INTERNAL',
    archetype: 'GAME_TYPE_09_CLASSIFICATION_CHALLENGE',
    isTechnicalSandboxGame: true,
    factory: async () => createSandboxTestMinigame(),
  });
  const loaded = await registry.loadModule('SANDBOX_TEST_GAME_01');
  assert.equal(loaded?.isTechnicalSandboxGame, true);

  const retryFeedback = evaluateMinigameAttempt(
    {
      attemptId: 'a1',
      userId: 'u1',
      gameId: 'G1',
      questId: 'Q1',
      stationId: 'HUE-01',
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      durationSec: 20,
      completedObjectives: [],
      correctActions: 1,
      incorrectActions: 2,
      hintsUsed: 0,
      score: 1,
      maximumScore: 3,
      completionStatus: 'NEEDS_RETRY',
      learningEvidence: {},
    },
    [],
  );
  assert.equal(retryFeedback.passed, false);
  assert.equal(retryFeedback.canRetry, true);

  const summary = summarizeLearningProcess({
    quests: {},
    attempts: [],
    discoveries: [],
    reflections: [],
  });
  assert.equal(summary.totalAttempts, 0);

  // AudioEngine 4 channels + templates + SceneManager passport & content guards
  const audio = new HeritageAudioEngine();
  const updated = audio.updateSettings({ music: 0.2, effects: 0.9, muted: true });
  assert.equal(updated.muted, true);
  assert.equal(updated.music, 0.2);
  assert.equal(updated.effects, 0.9);

  const tplStation = createStationDefinitionTemplate({
    stationId: 'HUE-01',
    stationNumber: '01',
    slotNumber: 1,
    mapPosition: { x: 0, z: 0 },
  });
  const sceneMgr = new HeritageSceneManager(bus);
  sceneMgr.registerStation(tplStation);
  // Pending content station honestly returns CONTENT_REQUIRED
  const pendingEnter = sceneMgr.enterStation('HUE-01', { passportIssued: true });
  assert.equal(pendingEnter.ok, false);
  if (!pendingEnter.ok) assert.equal(pendingEnter.reason, 'CONTENT_REQUIRED');

  // Available station enforces Passport Guard
  sceneMgr.registerStation({ ...tplStation, stationId: 'HUE-AVAIL', availabilityStatus: 'AVAILABLE' });
  const noPass = sceneMgr.enterStation('HUE-AVAIL', { passportIssued: false });
  assert.equal(noPass.ok, false);
  if (!noPass.ok) assert.equal(noPass.reason, 'PASSPORT_REQUIRED');
  const withPass = sceneMgr.enterStation('HUE-AVAIL', { passportIssued: true });
  assert.equal(withPass.ok, true);

  const tplGame = createMinigameModuleTemplate({
    gameId: 'HUE-01-G1',
    gameTitle: 'Template',
    archetype: 'GAME_TYPE_01_ARTIFACT_RECONSTRUCTION',
    stationId: 'HUE-01',
    questId: 'Q1',
    instructions: 'Test',
    learningObjectives: ['Obj 1'],
    maximumScore: 3,
    passingScore: 3,
  });
  assert.equal(tplGame.completionRules.allowUnlimitedRetry, true);
});

test('Phase 09 — SQLite /api/heritage/* persistence, Sandbox block, Idempotent Stamp Engine & Teacher Analytics', async () => {
  const db = createDatabase(':memory:');
  const app = createApiApp(db);

  // Also mount a test-policy copy at /heritage-test to test real stamp issuance cleanly
  app.use(
    '/heritage-test',
    createHeritageGameplayRouter(db, {
      stationPolicies: {
        'HUE-01': {
          stationId: 'HUE-01',
          stampId: 'STAMP-HUE-01',
          requiredQuestIds: ['HUE-01-Q1'],
          requiresReflection: true,
        },
      },
    }),
  );

  const srv = await startServer(app);
  try {
    // 1. Unauthenticated rejected (401)
    const unauth = await fetch(`${srv.baseUrl}/api/heritage/stations/HUE-01/progress`);
    assert.equal(unauth.status, 401);

    // 2. Register student
    const reg = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'STUDENT',
        identifier: 'p09student',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        displayName: 'Học sinh Phase 09',
      }),
    });
    assert.equal(reg.status, 201);
    const regJson = (await reg.json()) as { accessToken: string };
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${regJson.accessToken}`,
    };

    // 3. Before Passport issued -> 403 PASSPORT_REQUIRED
    const noPassport = await fetch(`${srv.baseUrl}/api/heritage/stations/HUE-01/progress`, {
      headers: authHeaders,
    });
    assert.equal(noPassport.status, 403);

    // 4. Sandbox stationId is strictly rejected (400) so sandbox can NEVER write to SQLite
    const sandboxBlocked = await fetch(
      `${srv.baseUrl}/api/heritage/stations/SANDBOX-INTERNAL/progress`,
      { headers: authHeaders },
    );
    assert.equal(sandboxBlocked.status, 400);

    // 5. Issue real Passport via existing Phase 06 API flow (character -> library progress -> issue)
    const draft = createDefaultCharacterDraft(CharacterGender.MALE);
    const charRes = await fetch(`${srv.baseUrl}/api/character/me`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        displayName: 'Học sinh Phase 09',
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

    const libRes = await fetch(`${srv.baseUrl}/api/library/progress`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        libraryIntroStarted: true,
        librarianMet: true,
        dialogueCompleted: true,
      }),
    });
    assert.equal(libRes.status, 200);

    const claimRes = await fetch(`${srv.baseUrl}/api/passport/issue`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({}),
    });
    assert.ok(claimRes.status === 200 || claimRes.status === 201);

    // 6. Official /api/heritage/stations/HUE-01/complete MUST reject with 422 because Phase 09 has no published quests yet
    const unpublishedComplete = await fetch(
      `${srv.baseUrl}/api/heritage/stations/HUE-01/complete`,
      { method: 'POST', headers: authHeaders, body: JSON.stringify({}) },
    );
    assert.equal(unpublishedComplete.status, 422);

    // 7. Using injected test-policy route: incomplete quest -> 422
    const incompleteRes = await fetch(
      `${srv.baseUrl}/heritage-test/stations/HUE-01/complete`,
      { method: 'POST', headers: authHeaders, body: JSON.stringify({}) },
    );
    assert.equal(incompleteRes.status, 422);

    // 8. Save quest COMPLETED, attempt PASSED, discovery, and reflection
    const qSave = await fetch(
      `${srv.baseUrl}/heritage-test/stations/HUE-01/quests/HUE-01-Q1`,
      {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          state: 'COMPLETED',
          objectives: { OBJ1: { completed: true } },
        }),
      },
    );
    assert.equal(qSave.status, 200);

    const attSave = await fetch(`${srv.baseUrl}/heritage-test/stations/HUE-01/attempts`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        attemptId: 'ATT-HUE-01-1',
        gameId: 'GAME-HUE-01-A',
        questId: 'HUE-01-Q1',
        score: 3,
        maximumScore: 3,
        correctActions: 3,
        incorrectActions: 0,
        hintsUsed: 1,
        durationSec: 18,
        completionStatus: 'PASSED',
      }),
    });
    assert.equal(attSave.status, 201);

    const discSave = await fetch(`${srv.baseUrl}/heritage-test/stations/HUE-01/discoveries`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        discoveryId: 'DISC-1',
        sceneId: 'SC-1',
        objectId: 'OBJ-1',
        category: 'ARTIFACT_DISCOVERY',
        title: 'Hiện vật kiểm thử',
        summary: 'Ghi nhận kiểm thử',
        sourceReference: 'TEST',
      }),
    });
    assert.equal(discSave.status, 201);

    // Missing reflection -> still 422 REFLECTION_REQUIRED
    const noReflComplete = await fetch(
      `${srv.baseUrl}/heritage-test/stations/HUE-01/complete`,
      { method: 'POST', headers: authHeaders, body: JSON.stringify({}) },
    );
    assert.equal(noReflComplete.status, 422);

    // Submit reflection
    const reflSave = await fetch(`${srv.baseUrl}/heritage-test/stations/HUE-01/reflections`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        questId: 'HUE-01-Q1',
        impression: 'Em học được quy trình bảo tồn di sản.',
        questionOrWonder: 'Em muốn biết thêm tài liệu GDĐP.',
        conservationAction: 'Giữ gìn cảnh quan và chia sẻ thông tin đúng.',
      }),
    });
    assert.equal(reflSave.status, 201);

    // 9. Now server validates and grants STAMP-HUE-01 (201)
    const firstStamp = await fetch(`${srv.baseUrl}/heritage-test/stations/HUE-01/complete`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(firstStamp.status, 201);
    const firstStampJson = (await firstStamp.json()) as {
      ok: boolean;
      alreadyGranted: boolean;
      stampId: string;
    };
    assert.equal(firstStampJson.ok, true);
    assert.equal(firstStampJson.alreadyGranted, false);
    assert.equal(firstStampJson.stampId, 'STAMP-HUE-01');

    // 10. Repeat complete call is strictly idempotent (200 alreadyGranted: true, zero duplicate rows)
    const secondStamp = await fetch(`${srv.baseUrl}/heritage-test/stations/HUE-01/complete`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(secondStamp.status, 200);
    const secondStampJson = (await secondStamp.json()) as { alreadyGranted: boolean };
    assert.equal(secondStampJson.alreadyGranted, true);

    const stampCountRow = db
      .prepare(`SELECT COUNT(*) AS cnt FROM user_stamps WHERE stamp_id = 'STAMP-HUE-01'`)
      .get() as { cnt: number };
    assert.equal(stampCountRow.cnt, 1);

    // 11. Progress snapshot & Teacher Analytics reflect real SQLite rows
    const progRes = await fetch(`${srv.baseUrl}/heritage-test/stations/HUE-01/progress`, {
      headers: authHeaders,
    });
    assert.equal(progRes.status, 200);
    const progJson = (await progRes.json()) as {
      progress: {
        stampGranted: boolean;
        discoveries: unknown[];
        attempts: unknown[];
        reflections: unknown[];
      };
    };
    assert.equal(progJson.progress.stampGranted, true);
    assert.equal(progJson.progress.discoveries.length, 1);
    assert.equal(progJson.progress.attempts.length, 1);
    assert.equal(progJson.progress.reflections.length, 1);

    const analytics = getTeacherHeritageAnalyticsSnapshot(db);
    assert.equal(analytics.length, 1);
    assert.equal(analytics[0].stationId, 'HUE-01');
    assert.equal(analytics[0].completedQuestsCount, 1);
    assert.equal(analytics[0].attemptsCount, 1);
    assert.equal(analytics[0].discoveriesCount, 1);
    assert.equal(analytics[0].reflectionsCount, 1);
    assert.equal(analytics[0].hintsUsed, 1);
    assert.equal(analytics[0].stampEarned, true);
  } finally {
    await srv.close();
    db.close();
  }
});
