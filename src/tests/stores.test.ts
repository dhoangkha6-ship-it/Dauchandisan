import test from 'node:test';
import assert from 'node:assert/strict';
import { usePassportStore } from '../stores/passportStore';
import { useInventoryStore } from '../stores/inventoryStore';
import { useCharacterStore } from '../stores/characterStore';
import { useJourneyStore } from '../stores/journeyStore';
import { useUIStore } from '../stores/uiStore';
import {
  CharacterGender,
  HeritageStatus,
  JourneyMode,
  LearningStageId,
  MissionStatus,
  PassportStatus,
} from '../domain/types/enums';
import { aiServicePlaceholder } from '../services/ai/aiService.interface';

test('PassportStore issues only one primary passport and prevents duplicate stamps', () => {
  const store = usePassportStore.getState();
  store.resetPassport();

  // Cannot award stamp before passport is issued
  assert.equal(store.recordVerifiedStamp('STAMP-HUE-01', 'HUE-01'), false);

  // Issue passport once
  assert.equal(store.issuePrimaryPassport('PASSPORT-DEV-001'), true);
  assert.equal(usePassportStore.getState().passportStatus, PassportStatus.ISSUED);

  // Second issue attempt rejected
  assert.equal(store.issuePrimaryPassport('PASSPORT-DEV-002'), false);
  assert.equal(usePassportStore.getState().passportId, 'PASSPORT-DEV-001');

  // First stamp accepted, duplicate rejected
  assert.equal(store.recordVerifiedStamp('STAMP-HUE-01', 'HUE-01'), true);
  assert.equal(store.recordVerifiedStamp('STAMP-HUE-01', 'HUE-01'), false);
  assert.deepEqual(usePassportStore.getState().earnedStampIds, ['STAMP-HUE-01']);
  assert.deepEqual(usePassportStore.getState().completedHeritageIds, ['HUE-01']);

  store.resetPassport();
});

test('InventoryStore prevents duplicate owned items and toggles accessories cleanly', () => {
  const store = useInventoryStore.getState();
  store.resetInventory();

  store.addOwnedItem({ itemId: 'OUTFIT-01', category: 'outfit', acquiredAt: '2026-12-01T00:00:00Z' });
  store.addOwnedItem({ itemId: 'OUTFIT-01', category: 'outfit', acquiredAt: '2026-12-01T00:00:00Z' });
  assert.equal(useInventoryStore.getState().ownedItems.length, 1);

  store.equipOutfit('OUTFIT-01');
  assert.equal(useInventoryStore.getState().equippedOutfitId, 'OUTFIT-01');

  store.toggleAccessory('ACC-HAT');
  assert.deepEqual(useInventoryStore.getState().equippedAccessoryIds, ['ACC-HAT']);
  store.toggleAccessory('ACC-HAT');
  assert.deepEqual(useInventoryStore.getState().equippedAccessoryIds, []);

  store.resetInventory();
});

test('JourneyStore partitions progress by user and journey mode and resets cleanly', () => {
  const store = useJourneyStore.getState();
  store.resetJourney();

  store.recordVisitedRoute('/student/heritage/HUE-01');
  assert.equal(useJourneyStore.getState().lastVisitedRoute, '/student/heritage/HUE-01');

  store.upsertProgressRecord({
    userId: 'DEV-STUDENT-A',
    heritageId: 'HUE-01',
    mode: JourneyMode.FREE_EXPLORATION,
    assignmentId: null,
    heritageStatus: HeritageStatus.IN_PROGRESS,
    completedStages: [LearningStageId.K1],
    missionStatuses: { 'M-1': MissionStatus.PASSED },
    updatedAt: '2026-12-01T00:00:00Z',
  });

  store.upsertProgressRecord({
    userId: 'DEV-STUDENT-A',
    heritageId: 'HUE-01',
    mode: JourneyMode.ASSIGNED_JOURNEY,
    assignmentId: 'ASG-01',
    heritageStatus: HeritageStatus.IN_PROGRESS,
    completedStages: [],
    missionStatuses: { 'M-1': MissionStatus.PENDING_REVIEW },
    updatedAt: '2026-12-01T00:00:00Z',
  });

  const keys = Object.keys(useJourneyStore.getState().progressByPartition);
  assert.equal(keys.length, 2);
  assert.ok(keys.includes('DEV-STUDENT-A::FREE::HUE-01'));
  assert.ok(keys.includes('DEV-STUDENT-A::ASSIGNED::ASG-01::HUE-01'));

  store.resetJourney();
  assert.equal(Object.keys(useJourneyStore.getState().progressByPartition).length, 0);
  assert.equal(useJourneyStore.getState().lastVisitedRoute, null);
});

test('CharacterStore and UIStore update draft state cleanly', () => {
  const charStore = useCharacterStore.getState();
  charStore.resetCharacter();
  charStore.setCharacterDraft({ gender: CharacterGender.FEMALE, displayName: 'TEST-EXPLORER' });
  assert.equal(useCharacterStore.getState().gender, CharacterGender.FEMALE);
  charStore.resetCharacter();

  const uiStore = useUIStore.getState();
  uiStore.setReducedMotion(true);
  assert.equal(useUIStore.getState().reducedMotion, true);
  uiStore.setReducedMotion(false);
});

test('AI Integration Layer remains disabled in PHASE 01', async () => {
  assert.equal(aiServicePlaceholder.isEnabled, false);
  const res = await aiServicePlaceholder.getHeritageGuideResponse({
    regionCode: 'HUE',
    heritageId: 'HUE-01',
    stageId: 'K1',
  });
  assert.equal(res.status, 'UNAVAILABLE_IN_PHASE_01');
});
