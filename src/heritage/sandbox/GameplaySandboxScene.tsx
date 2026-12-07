import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Circle,
  Compass,
  Gamepad2,
  MessageSquare,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import {
  CharacterRenderer,
  characterService,
  createDefaultCharacterDraft,
  type CharacterConfigModel,
} from '../../features/character';
import { passportService, PassportViewer } from '../../features/passport';
import { ENVIRONMENT_ASSET_REGISTRY } from '../../features/school/config/environmentAssetRegistry';
import { useCharacterStore } from '../../stores/characterStore';
import { usePassportStore } from '../../stores/passportStore';
import { useSessionStore } from '../../stores/sessionStore';
import type {
  AiCompanionResponse,
  AudioChannelSettings,
  DialogueScript,
  HintLevel,
  InteractiveObjectConfig,
  MinigameAttemptResult,
  QuestDefinition,
  SceneNpcConfig,
} from '../shared/types/heritageGameplay.types';
import { GameplayEventBus, createEventId } from '../core/gameplay/GameplayEventBus';
import { DialogueEngine, type ActiveDialogueSession } from '../core/dialogue/DialogueEngine';
import { QuestEngine } from '../core/quests/QuestEngine';
import { DiscoveryAndKnowledgeSystem } from '../core/discovery/DiscoverySystem';
import {
  findNearestInteractable,
  triggerNpcInteraction,
  triggerObjectInteraction,
} from '../core/interactions/InteractionEngine';
import { AiLearningCompanion } from '../core/ai/AiLearningCompanion';
import { HeritageAudioEngine } from '../core/audio/HeritageAudioEngine';
import { CanvasMinigameHost } from '../core/minigames/CanvasMinigameHost';
import { KnowledgeJournalModal } from '../core/discovery/KnowledgeJournalModal';
import { ReflectionModal } from '../core/assessment/ReflectionModal';
import { DauCompanionDrawer } from '../core/ai/DauCompanionDrawer';
import { HeritageGameplayHUD } from '../shared/components/HeritageGameplayHUD';
import { StampRewardCinematic } from '../shared/components/StampRewardCinematic';
import { createSandboxTestMinigame } from './SandboxTestMinigame';

const SANDBOX_STATION_ID = 'SANDBOX-INTERNAL';
const SANDBOX_SCENE_ID = 'SANDBOX_LOBBY_STAGE';
const SANDBOX_QUEST_ID = 'SANDBOX_QUEST_01';

const SANDBOX_QUEST_DEF: QuestDefinition = {
  questId: SANDBOX_QUEST_ID,
  stationId: SANDBOX_STATION_ID,
  questTitle: 'Kiểm chứng chu trình 5K (Sandbox nội bộ)',
  questNarrative:
    'Phân cảnh kiểm thử kỹ thuật dùng lại Sảnh FPT School Huế đã phê duyệt để kiểm chứng toàn bộ vòng đời: hội thoại NPC -> nhận nhiệm vụ -> quan sát vật thể -> ghi Sổ tay -> chơi trò chơi Canvas -> phản tư -> mô phỏng khắc dấu.',
  learningObjective:
    'Xác minh tất cả phân hệ Phase 09 hoạt động đồng bộ mà hoàn toàn không thay đổi dữ liệu hay Hộ chiếu thật.',
  curriculumReference: 'INTERNAL ENGINE SANDBOX · Không chứa nội dung lịch sử bịa đặt',
  fiveKCompetencies: ['K1', 'K2', 'K3', 'K4', 'K5'],
  questType: 'MAIN',
  required: true,
  prerequisites: [],
  objectives: [
    {
      objectiveId: 'OBJ_SANDBOX_OBSERVE',
      type: 'OBSERVE_OBJECT',
      title: 'Quan sát Bảng Mô hình 5K',
      description: 'Di chuyển tới Bảng Mô hình 5K ở khu vực trung tâm và bấm tương tác để ghi vào Sổ tay khám phá.',
      targetId: 'SANDBOX_OBJ_BOARD',
      flexibleOrder: true,
    },
    {
      objectiveId: 'OBJ_SANDBOX_MINIGAME',
      type: 'COMPLETE_MINIGAME',
      title: 'Hoàn thành thử thách Canvas',
      description: 'Mở Bàn Thực hành Canvas ở phía phải và hoàn thành phân loại 3 bước 5K.',
      targetId: 'SANDBOX_TEST_GAME_01',
      minScore: 3,
      flexibleOrder: true,
    },
    {
      objectiveId: 'OBJ_SANDBOX_REFLECT',
      type: 'REFLECT_ON_LEARNING',
      title: 'Ghi nhận Phản tư & Bảo tồn',
      description: 'Viết 1 ghi chép phản tư ngắn vào Sổ tay khám phá (chặng K4).',
      targetId: SANDBOX_STATION_ID,
      flexibleOrder: true,
    },
  ],
  interactionTargets: ['SANDBOX_NPC_GUIDE', 'SANDBOX_OBJ_BOARD', 'SANDBOX_OBJ_CANVAS'],
  associatedGameId: 'SANDBOX_TEST_GAME_01',
  completionConditions: {
    requireAllMandatoryObjectives: true,
    requiresReflection: true,
  },
  feedbackRules: {
    onAccept: 'Em đã nhận nhiệm vụ kiểm thử 5K! Hãy quan sát bảng 5K, thử trò chơi Canvas và viết phản tư.',
    onComplete: 'Hoàn hảo! Toàn bộ chuỗi kiểm thử kỹ thuật Phase 09 đã vận hành chính xác.',
  },
  rewardRules: {
    contributesToStationStamp: false,
    isSandboxOnly: true,
  },
};

const SANDBOX_NPCS: readonly SceneNpcConfig[] = [
  {
    npcId: 'SANDBOX_NPC_GUIDE',
    displayName: 'Cô Lan (Hướng dẫn Sandbox)',
    roleTitle: 'Điều phối kiểm thử Phase 09',
    sceneId: SANDBOX_SCENE_ID,
    position: { x: 26, y: 74 },
    interactionRadius: 16,
    behavior: 'GUIDE_STATIONARY',
    dialogueScriptId: 'SANDBOX_DLG_GUIDE',
    assetStatus: 'APPROVED_RIG',
  },
];

const SANDBOX_OBJECTS: readonly InteractiveObjectConfig[] = [
  {
    objectId: 'SANDBOX_OBJ_BOARD',
    objectType: 'DOCUMENT',
    sceneId: SANDBOX_SCENE_ID,
    label: 'Bảng Quy trình 5K (Quan sát)',
    position: { x: 52, y: 70 },
    interactionRadius: 16,
    actionKind: 'OBSERVE',
    associatedLearningContent: {
      title: 'Cấu trúc học tập 5K của Heritage Gameplay Engine',
      summary:
        'Mỗi trạm di sản chính thức ở Phase 10+ sẽ kết hợp 5 chặng: K1 Khởi hành (nhận nhiệm vụ), K2 Khám phá (quan sát & Sổ tay), K3 Kiểm chứng (trò chơi Canvas độc lập), K4 Kết nối (phản tư bảo tồn) và K5 Khắc dấu (xác thực từ máy chủ).',
      sourceReference: 'Tài liệu Kiến trúc Phase 09 (Nội bộ · Không phải tư liệu lịch sử)',
      category: 'VISUAL_OBSERVATION',
    },
    associatedQuestId: SANDBOX_QUEST_ID,
    completionEvent: 'OBJECT_OBSERVED',
    repeatable: true,
  },
  {
    objectId: 'SANDBOX_OBJ_CANVAS',
    objectType: 'TOOL',
    sceneId: SANDBOX_SCENE_ID,
    label: 'Bàn Trò chơi Canvas Kỹ thuật',
    position: { x: 76, y: 75 },
    interactionRadius: 16,
    actionKind: 'LAUNCH_MINIGAME',
    associatedQuestId: SANDBOX_QUEST_ID,
    associatedMinigameId: 'SANDBOX_TEST_GAME_01',
    completionEvent: 'MINIGAME_STARTED',
    repeatable: true,
  },
];

const SANDBOX_GUIDE_SCRIPT: DialogueScript = {
  scriptId: 'SANDBOX_DLG_GUIDE',
  stationId: SANDBOX_STATION_ID,
  npcId: 'SANDBOX_NPC_GUIDE',
  associatedQuestId: SANDBOX_QUEST_ID,
  defaultEntryNodeId: 'N_INTRO',
  stateEntryNodes: {
    ACCEPTED: 'N_IN_PROGRESS',
    IN_PROGRESS: 'N_IN_PROGRESS',
    READY_TO_COMPLETE: 'N_READY',
    COMPLETED: 'N_DONE',
  },
  nodes: {
    N_INTRO: {
      dialogueId: 'N_INTRO',
      speakerId: 'SANDBOX_NPC_GUIDE',
      speakerName: 'Cô Lan (Hướng dẫn Sandbox)',
      speakerRole: 'Môi trường Kiểm thử Heritage Engine',
      text: 'Chào mừng em đến với Phòng Kiểm thử Gameplay Phase 09! Môi trường này dùng lại không gian Sảnh trường FPT Huế để kiểm chứng luồng nhiệm vụ 5K, Sổ tay khám phá, Canvas Minigame và Robot DẤU. Hoàn toàn không cấp con dấu thật vào Hộ chiếu.',
      expression: 'SMILE',
      choices: [
        {
          choiceId: 'CH_ACCEPT_SANDBOX',
          label: 'Nhận nhiệm vụ kiểm thử 5K',
          nextNodeId: 'N_ACCEPTED',
          emitEvent: {
            type: 'QUEST_ACCEPTED',
            payload: { questId: SANDBOX_QUEST_ID },
          },
        },
        {
          choiceId: 'CH_CLOSE',
          label: 'Để em đi dạo quan sát trước',
        },
      ],
    },
    N_ACCEPTED: {
      dialogueId: 'N_ACCEPTED',
      speakerId: 'SANDBOX_NPC_GUIDE',
      speakerName: 'Cô Lan (Hướng dẫn Sandbox)',
      speakerRole: 'Môi trường Kiểm thử Heritage Engine',
      text: 'Tuyệt vời! Em hãy đi tới Bảng Quy trình 5K ở giữa sảnh để quan sát, sang Bàn Trò chơi Canvas bên phải để hoàn thành bài phân loại, rồi mở Sổ tay viết phản tư ngắn nhé.',
      expression: 'ENCOURAGE',
      choices: [{ choiceId: 'CH_GO', label: 'Bắt đầu kiểm thử ngay' }],
    },
    N_IN_PROGRESS: {
      dialogueId: 'N_IN_PROGRESS',
      speakerId: 'SANDBOX_NPC_GUIDE',
      speakerName: 'Cô Lan (Hướng dẫn Sandbox)',
      speakerRole: 'Môi trường Kiểm thử Heritage Engine',
      text: 'Nhiệm vụ kiểm thử đang tiến hành. Em có thể mở bảng Nhiệm vụ ở thanh dưới hoặc hỏi Robot AI DẤU nếu muốn thử hệ thống gợi ý 4 mức.',
      expression: 'THINK',
      choices: [
        {
          choiceId: 'CH_OPEN_REFLECT',
          label: 'Mở biểu mẫu Phản tư & Bảo tồn (K4)',
          openReflection: true,
        },
        {
          choiceId: 'CH_OPEN_GAME',
          label: 'Mở nhanh trò chơi Canvas kỹ thuật',
          launchMinigameId: 'SANDBOX_TEST_GAME_01',
        },
        { choiceId: 'CH_CONTINUE', label: 'Tiếp tục khám phá' },
      ],
    },
    N_READY: {
      dialogueId: 'N_READY',
      speakerId: 'SANDBOX_NPC_GUIDE',
      speakerName: 'Cô Lan (Hướng dẫn Sandbox)',
      speakerRole: 'Môi trường Kiểm thử Heritage Engine',
      text: 'Em đã hoàn thành đầy đủ cả 3 mục tiêu (Quan sát · Trò chơi Canvas · Phản tư)! Hãy bấm "Hoàn tất nhiệm vụ Sandbox" để kiểm chứng hiệu ứng Khắc dấu mô phỏng.',
      expression: 'CELEBRATE',
      choices: [
        { choiceId: 'CH_COMPLETE_NOW', label: 'Hoàn tất & xem mô phỏng Khắc dấu' },
      ],
    },
    N_DONE: {
      dialogueId: 'N_DONE',
      speakerId: 'SANDBOX_NPC_GUIDE',
      speakerName: 'Cô Lan (Hướng dẫn Sandbox)',
      speakerRole: 'Môi trường Kiểm thử Heritage Engine',
      text: 'Toàn bộ chu trình kỹ thuật Phase 09 đã được kiểm chứng thành công! Hộ chiếu Di sản và cơ sở dữ liệu thật của em vẫn nguyên vẹn.',
      expression: 'SMILE',
      choices: [{ choiceId: 'CH_OK_DONE', label: 'Đóng hội thoại' }],
    },
  },
};

/**
 * Phase 09 §45: Isolated Internal Testing Sandbox (`/student/heritage/sandbox`).
 * - Reuses approved FPT School Huế `ENV_02` artwork with 3D spatial depth parallax (zero fake historical site art).
 * - Exercises all Phase 09 engines end-to-end in memory.
 * - Strictly NEVER writes to SQLite or awards real Passport stamps.
 */
export function GameplaySandboxScene() {
  const navigate = useNavigate();
  const sessionUserId = useSessionStore((s) => s.userId);
  const sessionDisplayName = useSessionStore((s) => s.displayName);
  const charState = useCharacterStore();
  const earnedStampsCount = usePassportStore((s) => s.summary.earnedStampsCount);
  const totalStampsCount = usePassportStore((s) => s.summary.totalSlotsCount || 8);

  const playerConfig = useMemo<CharacterConfigModel>(() => {
    const resolvedName = charState.displayName?.trim() || sessionDisplayName?.trim() || 'Nhà thám hiểm';
    const fallback = createDefaultCharacterDraft(sessionUserId, resolvedName);
    return {
      ...fallback,
      id: charState.characterId ?? fallback.id,
      gender: charState.gender ?? fallback.gender,
      baseCharacterId:
        (charState.appearance.baseCharacterId as CharacterConfigModel['baseCharacterId']) ||
        fallback.baseCharacterId,
      skinToneId:
        (charState.appearance.skinToneId as CharacterConfigModel['skinToneId']) ||
        fallback.skinToneId,
      hairStyleId:
        (charState.appearance.hairStyleId as CharacterConfigModel['hairStyleId']) ||
        fallback.hairStyleId,
      hairColorId:
        (charState.appearance.hairColorId as CharacterConfigModel['hairColorId']) ||
        fallback.hairColorId,
      faceId: (charState.appearance.faceId as CharacterConfigModel['faceId']) || fallback.faceId,
      outfitId: (charState.outfitId as CharacterConfigModel['outfitId']) || fallback.outfitId,
      accessoryIds: charState.accessories.length > 0 ? charState.accessories : fallback.accessoryIds,
      displayName: resolvedName,
    };
  }, [
    charState.accessories,
    charState.appearance,
    charState.characterId,
    charState.displayName,
    charState.gender,
    charState.outfitId,
    sessionDisplayName,
    sessionUserId,
  ]);

  useEffect(() => {
    if (!charState.isInitialized) {
      void characterService.fetchMyCharacter().catch(() => null);
    }
    void passportService.loadMyPassport().catch(() => null);
  }, [charState.isInitialized]);

  // Core Phase 09 Engines (scoped to sandbox session — zero real DB writes)
  const eventBusRef = useRef<GameplayEventBus | null>(null);
  const questEngineRef = useRef<QuestEngine | null>(null);
  const dialogueEngineRef = useRef<DialogueEngine | null>(null);
  const discoveryRef = useRef<DiscoveryAndKnowledgeSystem | null>(null);
  const dauRef = useRef<AiLearningCompanion | null>(null);
  const audioRef = useRef<HeritageAudioEngine | null>(null);

  if (!eventBusRef.current) {
    const bus = new GameplayEventBus();
    const qe = new QuestEngine(bus);
    qe.registerQuests([SANDBOX_QUEST_DEF]);
    const de = new DialogueEngine(bus);
    const ds = new DiscoveryAndKnowledgeSystem(bus);
    const dau = new AiLearningCompanion(ds);
    const audio = new HeritageAudioEngine();

    eventBusRef.current = bus;
    questEngineRef.current = qe;
    dialogueEngineRef.current = de;
    discoveryRef.current = ds;
    dauRef.current = dau;
    audioRef.current = audio;
  }

  // Player movement state in normalized % coordinates over the authentic FPT Huế Lobby stage
  const [playerPos, setPlayerPos] = useState({ x: 38, y: 78 });
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [isWalking, setIsWalking] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Reactive snapshots synced from engines
  const [, setTick] = useState(0);
  const bump = useCallback(() => setTick((t) => t + 1), []);

  const [activeDialogue, setActiveDialogue] = useState<ActiveDialogueSession | null>(null);
  const [activeMinigameOpen, setActiveMinigameOpen] = useState(false);
  const [attempts, setAttempts] = useState<MinigameAttemptResult[]>([]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [journalOpen, setJournalOpen] = useState(false);
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [inventoryNoticeOpen, setInventoryNoticeOpen] = useState(false);
  const [questsDrawerOpen, setQuestsDrawerOpen] = useState(true);
  const [dauOpen, setDauOpen] = useState(false);
  const [dauResponse, setDauResponse] = useState<AiCompanionResponse | null>(null);
  const [stampCinematicOpen, setStampCinematicOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(
    'Chế độ Sandbox nội bộ: Tiến lại gần Cô Lan (bên trái) để bắt đầu kiểm thử luồng 5K.',
  );
  const [audioSettings, setAudioSettings] = useState<AudioChannelSettings>(() =>
    audioRef.current!.getSettings(),
  );

  const minigameModule = useMemo(() => createSandboxTestMinigame(), []);

  useEffect(() => {
    const bus = eventBusRef.current!;
    const unsub = bus.subscribe('*', () => bump());
    bus.emit({
      eventId: createEventId('sandbox-enter'),
      type: 'STATION_ENTERED',
      stationId: SANDBOX_STATION_ID,
      sceneId: SANDBOX_SCENE_ID,
      source: 'GameplaySandboxScene',
      payload: { isSandbox: true },
    });
    return () => {
      unsub();
      questEngineRef.current?.destroy();
      audioRef.current?.dispose();
    };
  }, [bump]);

  // Keyboard walking (WASD / Arrow keys) when no modal blocks input
  const modalOpen =
    Boolean(activeDialogue) ||
    activeMinigameOpen ||
    journalOpen ||
    reflectionOpen ||
    passportOpen ||
    stampCinematicOpen;

  useEffect(() => {
    if (modalOpen) return;
    const keys = new Set<string>();
    let rafId = 0;

    const step = () => {
      let dx = 0;
      let dy = 0;
      if (keys.has('arrowleft') || keys.has('a')) dx -= 0.45;
      if (keys.has('arrowright') || keys.has('d')) dx += 0.45;
      if (keys.has('arrowup') || keys.has('w')) dy -= 0.32;
      if (keys.has('arrowdown') || keys.has('s')) dy += 0.32;

      if (dx !== 0 || dy !== 0) {
        setIsWalking(true);
        if (dx < 0) setFacing('left');
        if (dx > 0) setFacing('right');
        setPlayerPos((prev) => ({
          x: Math.max(14, Math.min(86, prev.x + dx)),
          y: Math.max(66, Math.min(88, prev.y + dy)),
        }));
      } else {
        setIsWalking(false);
      }
      rafId = window.requestAnimationFrame(step);
    };

    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd'].includes(k)) {
        keys.add(k);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [modalOpen]);

  const questStates = questEngineRef.current!.getAllStates();
  const mainQuestState = questStates[SANDBOX_QUEST_ID];
  const discoveries = discoveryRef.current!.getDiscoveries(SANDBOX_STATION_ID);
  const reflections = discoveryRef.current!.getReflections(SANDBOX_STATION_ID);
  const resources = discoveryRef.current!.listApprovedResources(SANDBOX_STATION_ID);

  const nearest = useMemo(
    () =>
      findNearestInteractable({
        playerPos,
        npcs: SANDBOX_NPCS,
        objects: SANDBOX_OBJECTS,
        questStates,
      }),
    [playerPos, questStates],
  );

  const interactWithNpc = useCallback(
    (npc: SceneNpcConfig) => {
      audioRef.current?.playCue('INTERACT');
      triggerNpcInteraction({
        eventBus: eventBusRef.current!,
        stationId: SANDBOX_STATION_ID,
        npc,
      });
      const session = dialogueEngineRef.current!.startDialogue(
        SANDBOX_GUIDE_SCRIPT,
        questEngineRef.current!.getAllStates(),
      );
      setActiveDialogue(session);
      bump();
    },
    [bump],
  );

  const interactWithObject = useCallback(
    (obj: InteractiveObjectConfig) => {
      audioRef.current?.playCue('INTERACT');
      if (obj.actionKind === 'OBSERVE' && obj.associatedLearningContent) {
        triggerObjectInteraction({
          eventBus: eventBusRef.current!,
          stationId: SANDBOX_STATION_ID,
          object: obj,
        });
        const { isNew } = discoveryRef.current!.recordDiscovery({
          stationId: SANDBOX_STATION_ID,
          sceneId: SANDBOX_SCENE_ID,
          objectId: obj.objectId,
          category: obj.associatedLearningContent.category,
          title: obj.associatedLearningContent.title,
          summary: obj.associatedLearningContent.summary,
          sourceReference: obj.associatedLearningContent.sourceReference,
          questId: SANDBOX_QUEST_ID,
        });
        if (isNew) {
          audioRef.current?.playCue('DISCOVERY');
          setToast('Đã mở khóa khám phá mới và lưu vào Sổ tay khám phá!');
        } else {
          setToast('Ghi chép này đã có trong Sổ tay khám phá (chống trùng lặp thành công).');
        }
        bump();
      } else if (obj.actionKind === 'LAUNCH_MINIGAME') {
        triggerObjectInteraction({
          eventBus: eventBusRef.current!,
          stationId: SANDBOX_STATION_ID,
          object: obj,
        });
        setActiveMinigameOpen(true);
      }
    },
    [bump],
  );

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (modalOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;
    const targetX = Math.max(14, Math.min(86, clickX));
    const targetY = Math.max(66, Math.min(88, clickY));
    setFacing(targetX < playerPos.x ? 'left' : 'right');
    setPlayerPos({ x: targetX, y: targetY });
  };

  const handleRequestHint = (level: HintLevel) => {
    setHintsUsed((h) => h + 1);
    const resp = dauRef.current!.getScaffoldedHint(
      {
        stationId: SANDBOX_STATION_ID,
        stationTitle: 'Sandbox Kiểm thử Engine (Phase 09)',
        sceneId: SANDBOX_SCENE_ID,
        activeQuest: SANDBOX_QUEST_DEF,
        questState: questEngineRef.current!.getState(SANDBOX_QUEST_ID),
        unlockedDiscoveries: discoveryRef.current!.getDiscoveries(SANDBOX_STATION_ID),
        recentAttempts: attempts,
        hintsUsed: hintsUsed + 1,
        isSandbox: true,
      },
      level,
    );
    setDauResponse(resp);
    setDauOpen(true);
  };

  const handleAskDau = (q: string) => {
    const resp = dauRef.current!.answerGroundedQuestion(
      {
        stationId: SANDBOX_STATION_ID,
        stationTitle: 'Sandbox Kiểm thử Engine (Phase 09)',
        sceneId: SANDBOX_SCENE_ID,
        activeQuest: SANDBOX_QUEST_DEF,
        questState: questEngineRef.current!.getState(SANDBOX_QUEST_ID),
        unlockedDiscoveries: discoveryRef.current!.getDiscoveries(SANDBOX_STATION_ID),
        recentAttempts: attempts,
        hintsUsed,
        isSandbox: true,
      },
      q,
    );
    setDauResponse(resp);
  };

  const handleFinalizeSandboxQuest = () => {
    const ok = questEngineRef.current!.completeQuestIfEligible(SANDBOX_QUEST_ID);
    if (ok) {
      audioRef.current?.playCue('STAMP_SEAL');
      setStampCinematicOpen(true);
      setToast('Hoàn tất nhiệm vụ Sandbox! Hiệu ứng Khắc dấu chỉ mô phỏng — Hộ chiếu thật giữ nguyên.');
      bump();
    } else {
      setToast('Cần hoàn thành đủ 3 mục tiêu (Quan sát · Trò chơi Canvas · Phản tư) trước khi hoàn tất.');
    }
  };

  // Authentic approved FPT School Huế Lobby PNG with smooth 3D spatial depth parallax
  const envSpec = ENVIRONMENT_ASSET_REGISTRY.ENV_02;
  const parallaxX = reducedMotion ? 0 : ((playerPos.x - 50) / 50) * -14;
  const parallaxY = reducedMotion ? 0 : ((playerPos.y - 76) / 20) * -6;
  const tiltY = reducedMotion ? 0 : ((playerPos.x - 50) / 50) * 1.4;

  return (
    <main
      data-testid="heritage-sandbox-scene"
      className="relative h-screen w-screen overflow-hidden bg-[#13261f] select-none"
    >
      {/* 3D Perspective Stage using Authentic Approved FPT Huế Lobby Art */}
      <div
        onClick={handleStageClick}
        style={{ perspective: '1450px' }}
        className="relative h-full w-full overflow-hidden cursor-pointer"
      >
        <div
          style={{
            transform: `translate3d(${parallaxX}px, ${parallaxY}px, 0) rotateY(${tiltY}deg) scale(1.045)`,
            transition: reducedMotion ? 'none' : 'transform 260ms ease-out',
          }}
          className="absolute inset-0 will-change-transform"
        >
          <img
            src={envSpec.officialPngPath || envSpec.publicPath}
            alt="Không gian Sảnh FPT School Huế dùng cho Sandbox kiểm thử kỹ thuật"
            className="h-full w-full object-cover"
            style={{ objectPosition: envSpec.objectPosition }}
            draggable={false}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#162720]/55 via-transparent to-[#fff4d6]/12"
          />
        </div>

        {/* Sandbox Isolation Watermark Banner (top center below HUD) */}
        <div className="pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-2xl border border-[#e0a84b]/80 bg-[#5e1815]/92 px-3.5 py-1.5 text-[11px] font-extrabold text-[#fff4de] shadow-lg backdrop-blur-sm">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#f9d782]" />
            <span>
              INTERNAL ENGINE SANDBOX · Dùng không gian Sảnh trường FPT Huế · Không lưu hồ sơ thật & Không cấp dấu thật
            </span>
          </div>
        </div>

        {/* NPC: Cô Lan */}
        {SANDBOX_NPCS.map((npc) => (
          <div
            key={npc.npcId}
            style={{ left: `${npc.position.x}%`, top: `${npc.position.y}%` }}
            className="absolute z-10 -translate-x-1/2 -translate-y-full"
            onClick={(e) => {
              e.stopPropagation();
              setPlayerPos({ x: Math.min(82, npc.position.x + 8), y: npc.position.y + 2 });
              interactWithNpc(npc);
            }}
          >
            <button
              type="button"
              data-testid="sandbox-npc-guide-btn"
              className="group flex flex-col items-center cursor-pointer"
            >
              <span className="mb-1 inline-flex items-center gap-1 rounded-xl border border-[#d4a446] bg-[#184336]/95 px-2.5 py-1 text-[11px] font-extrabold text-[#fff6e2] shadow-md group-hover:bg-[#215948]">
                <MessageSquare className="h-3 w-3 text-[#f4d482]" />
                <span>{npc.displayName}</span>
              </span>
              <div className="h-44 w-28 sm:h-52 sm:w-32">
                <CharacterRenderer
                  config={playerConfig}
                  rigOverride="teacher"
                  animationState={activeDialogue ? 'TALK' : 'IDLE'}
                  facing="right"
                  reducedMotion={reducedMotion}
                  size="fill"
                />
              </div>
            </button>
          </div>
        ))}

        {/* Interactive Objects (Board + Canvas Table) */}
        {SANDBOX_OBJECTS.map((obj) => (
          <button
            key={obj.objectId}
            type="button"
            data-testid={`sandbox-obj-${obj.objectId}`}
            style={{ left: `${obj.position.x}%`, top: `${obj.position.y}%` }}
            onClick={(e) => {
              e.stopPropagation();
              setPlayerPos({ x: obj.position.x, y: Math.min(84, obj.position.y + 6) });
              interactWithObject(obj);
            }}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 rounded-2xl border-2 border-[#d4a446] bg-[#faf3e2]/95 px-3.5 py-2.5 text-[#17322b] shadow-lg transition hover:scale-105 hover:bg-[#fff9eb] cursor-pointer"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#18594b] text-[#f7dca0]">
              {obj.actionKind === 'LAUNCH_MINIGAME' ? (
                <Gamepad2 className="h-4 w-4" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </div>
            <span className="max-w-[155px] text-center text-[11px] font-black leading-tight">
              {obj.label}
            </span>
          </button>
        ))}

        {/* Player Character (25–35% viewport height per §11) */}
        <div
          style={{
            left: `${playerPos.x}%`,
            top: `${playerPos.y}%`,
            transition: reducedMotion ? 'none' : 'left 180ms linear, top 180ms linear',
          }}
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full"
        >
          <div className="flex flex-col items-center">
            <span className="mb-1 rounded-lg bg-[#16362c]/90 px-2 py-0.5 text-[10px] font-extrabold text-[#f7dca0]">
              {playerConfig.displayName}
            </span>
            <div className="h-[28vh] min-h-[175px] max-h-[260px] w-32 sm:w-36">
              <CharacterRenderer
                config={playerConfig}
                animationState={isWalking ? 'WALK' : 'IDLE'}
                facing={facing}
                reducedMotion={reducedMotion}
                size="fill"
              />
            </div>
          </div>
        </div>

        {/* Contextual Proximity Prompt */}
        {nearest && !modalOpen && (
          <div className="pointer-events-auto absolute bottom-20 left-1/2 z-20 -translate-x-1/2">
            <button
              type="button"
              data-testid="sandbox-proximity-action-btn"
              onClick={(e) => {
                e.stopPropagation();
                if (nearest.npc) interactWithNpc(nearest.npc);
                else if (nearest.object) interactWithObject(nearest.object);
              }}
              className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#f4d482] bg-[#18594b]/95 px-4 py-2 text-xs font-extrabold text-[#fff8e6] shadow-xl hover:bg-[#1f6d5c] cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-[#f4d482]" />
              <span>Tương tác: {nearest.label}</span>
            </button>
          </div>
        )}
      </div>

      {/* Compact Quest Tracker Drawer (Top-Right below HUD) */}
      {questsDrawerOpen && (
        <aside
          data-testid="sandbox-quest-panel"
          className="fixed right-3 top-20 z-20 w-[min(305px,calc(100vw-24px))] rounded-2xl border-2 border-[#d4a446]/85 bg-[#faf4e4]/96 p-3.5 text-[#17322b] shadow-xl backdrop-blur-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-black text-[#184f40]">
              Nhiệm vụ Sandbox (5K)
            </span>
            <span
              data-testid="sandbox-quest-state-badge"
              className="rounded-lg bg-[#e8f2ee] px-2 py-0.5 text-[10px] font-extrabold text-[#18594b]"
            >
              {mainQuestState?.state ?? 'AVAILABLE'}
            </span>
          </div>

          <p className="mt-1 text-[11px] font-bold text-[#2b453e]">
            {SANDBOX_QUEST_DEF.questTitle}
          </p>

          {mainQuestState?.state === 'AVAILABLE' ? (
            <button
              type="button"
              data-testid="sandbox-quick-accept-btn"
              onClick={() => interactWithNpc(SANDBOX_NPCS[0])}
              className="mt-2.5 w-full rounded-xl bg-[#18594b] px-3 py-1.5 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
            >
              Gặp Cô Lan để nhận nhiệm vụ
            </button>
          ) : (
            <ul className="mt-2 space-y-1.5 text-[11px]">
              {SANDBOX_QUEST_DEF.objectives.map((obj) => {
                const st = mainQuestState?.objectives[obj.objectiveId];
                const done = Boolean(st?.completed);
                return (
                  <li
                    key={obj.objectiveId}
                    data-testid={`sandbox-objective-${obj.objectiveId}`}
                    data-completed={done ? 'true' : 'false'}
                    className={`flex items-start gap-2 rounded-xl border px-2.5 py-1.5 ${
                      done
                        ? 'border-[#89bfa8] bg-[#e9f5ef] text-[#145141]'
                        : 'border-[#dfd2b4] bg-white text-[#2f4941]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#18594b]" />
                    ) : (
                      <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b09a6b]" />
                    )}
                    <span className="font-semibold leading-snug">{obj.title}</span>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Direct quick action for Reflection K4 or Finalizing */}
          {mainQuestState &&
            (mainQuestState.state === 'ACCEPTED' || mainQuestState.state === 'IN_PROGRESS') && (
              <button
                type="button"
                data-testid="sandbox-open-reflection-btn"
                onClick={() => setReflectionOpen(true)}
                className="mt-2.5 w-full rounded-xl border border-[#c89e4c] bg-[#fff9ea] px-3 py-1.5 text-xs font-extrabold text-[#7a4b0b] hover:bg-[#f7e9c7] cursor-pointer"
              >
                Viết Phản tư & Bảo tồn (K4)
              </button>
            )}

          {mainQuestState?.state === 'READY_TO_COMPLETE' && (
            <button
              type="button"
              data-testid="sandbox-complete-quest-btn"
              onClick={handleFinalizeSandboxQuest}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#9c2824] px-3 py-2 text-xs font-extrabold text-[#fff6e5] hover:bg-[#b5322d] cursor-pointer"
            >
              <Award className="h-3.5 w-3.5" />
              <span>Hoàn tất & Mô phỏng Khắc dấu (K5)</span>
            </button>
          )}

          {toast && (
            <p className="mt-2 rounded-xl bg-[#f1e7cf] px-2.5 py-1.5 text-[10px] font-semibold text-[#473819]">
              {toast}
            </p>
          )}
        </aside>
      )}

      {/* Dialogue Overlay */}
      {activeDialogue && (
        <div
          data-testid="sandbox-dialogue-box"
          className="fixed inset-x-0 bottom-20 z-40 mx-auto w-[min(680px,calc(100vw-24px))] rounded-3xl border-2 border-[#d4a446] bg-[#faf4e4] p-5 text-[#17322b] shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-display text-sm font-black text-[#184f40]">
                {activeDialogue.currentNode.speakerName}
              </p>
              <p className="text-[11px] font-semibold text-[#5a726a]">
                {activeDialogue.currentNode.speakerRole}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                dialogueEngineRef.current?.completeDialogue();
                setActiveDialogue(null);
              }}
              className="rounded-xl border border-[#cbb78c] bg-white px-2.5 py-1 text-xs font-bold text-[#2b453e] cursor-pointer"
            >
              Đóng
            </button>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[#213a32]">
            {activeDialogue.currentNode.text}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {(activeDialogue.currentNode.choices ?? []).map((ch) => (
              <button
                key={ch.choiceId}
                type="button"
                data-testid={`dialogue-choice-${ch.choiceId}`}
                onClick={() => {
                  if (ch.choiceId === 'CH_COMPLETE_NOW') {
                    dialogueEngineRef.current?.completeDialogue();
                    setActiveDialogue(null);
                    handleFinalizeSandboxQuest();
                    return;
                  }
                  const res = dialogueEngineRef.current!.selectChoice(ch);
                  setActiveDialogue(res.session);
                  if (res.launchMinigameId) setActiveMinigameOpen(true);
                  if (res.openReflection) setReflectionOpen(true);
                  bump();
                }}
                className="rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
              >
                {ch.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Shared Minimalist Gameplay HUD */}
      <HeritageGameplayHUD
        stationLabel="Phòng Kiểm thử Engine (Phase 09)"
        sceneLabel="Sảnh FPT School Huế · Chế độ Sandbox độc lập"
        isSandbox
        studentDisplayName={playerConfig.displayName}
        earnedStampsCount={earnedStampsCount}
        totalStampsCount={totalStampsCount}
        activeQuestCount={mainQuestState?.state === 'COMPLETED' ? 0 : 1}
        discoveriesCount={discoveries.length}
        audioSettings={audioSettings}
        reducedMotion={reducedMotion}
        onBackToMap={() => navigate(ROUTES.STUDENT_MAP_HUE)}
        onOpenPassport={() => setPassportOpen(true)}
        onOpenInventory={() => setInventoryNoticeOpen((v) => !v)}
        onOpenJournal={() => setJournalOpen(true)}
        onToggleQuests={() => setQuestsDrawerOpen((v) => !v)}
        onToggleDau={() => setDauOpen((v) => !v)}
        onUpdateAudio={(patch) => {
          const next = audioRef.current!.updateSettings(patch);
          setAudioSettings(next);
        }}
        onToggleReducedMotion={() => setReducedMotion((v) => !v)}
      />

      {/* Inventory Quick Notice */}
      {inventoryNoticeOpen && (
        <div className="fixed bottom-20 right-3 z-40 w-72 rounded-2xl border-2 border-[#d4a446] bg-[#faf4e4] p-4 text-xs text-[#17322b] shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="font-display text-sm font-black">Túi đồ Hành trang</span>
            <button
              type="button"
              onClick={() => setInventoryNoticeOpen(false)}
              className="text-xs font-bold text-[#526c64] cursor-pointer"
            >
              Đóng
            </button>
          </div>
          <p className="mt-1.5 text-[#3b544c]">
            Vật phẩm đang mang: <strong>Hộ chiếu Di sản</strong> và <strong>Sổ tay khám phá</strong>. Vật phẩm di sản chuyên biệt của 8 trạm Huế sẽ được mở ở Phase 10+.
          </p>
        </div>
      )}

      {/* Robot AI DẤU Companion Drawer */}
      {dauOpen && (
        <DauCompanionDrawer
          stationTitle="Sandbox Kiểm thử Engine"
          latestResponse={dauResponse}
          onRequestHint={handleRequestHint}
          onAskQuestion={handleAskDau}
          onClose={() => setDauOpen(false)}
        />
      )}

      {/* Shared Canvas Minigame Host */}
      {activeMinigameOpen && (
        <CanvasMinigameHost
          module={minigameModule}
          userId={sessionUserId ?? 'sandbox-student'}
          reducedMotion={reducedMotion}
          priorAttempts={attempts}
          onRequestHint={handleRequestHint}
          onAttemptFinished={(result) => {
            setAttempts((prev) => [...prev, result]);
            audioRef.current?.playCue(
              result.completionStatus === 'PASSED' ? 'MINIGAME_SUCCESS' : 'MINIGAME_RETRY',
            );
            eventBusRef.current!.emit({
              eventId: createEventId(`mg-finish-${result.attemptId}`),
              type: 'MINIGAME_FINISHED',
              stationId: SANDBOX_STATION_ID,
              sceneId: SANDBOX_SCENE_ID,
              source: 'CanvasMinigameHost',
              payload: {
                result,
                gameId: result.gameId,
                questId: result.questId,
                completionStatus: result.completionStatus,
                score: result.score,
                maximumScore: result.maximumScore,
              },
            });
            bump();
          }}
          onClose={() => setActiveMinigameOpen(false)}
        />
      )}

      {/* Sổ tay khám phá */}
      {journalOpen && (
        <KnowledgeJournalModal
          stationTitle="Sandbox Kiểm thử Engine (Phase 09)"
          discoveries={discoveries}
          reflections={reflections}
          resources={resources}
          isSandbox
          onOpenReflection={() => {
            setJournalOpen(false);
            setReflectionOpen(true);
          }}
          onClose={() => setJournalOpen(false)}
        />
      )}

      {/* Reflection & Conservation Modal (K4) */}
      {reflectionOpen && (
        <ReflectionModal
          stationTitle="Sandbox Kiểm thử Engine (Phase 09)"
          isSandbox
          onSubmit={(payload) => {
            discoveryRef.current!.addReflection({
              stationId: SANDBOX_STATION_ID,
              questId: SANDBOX_QUEST_ID,
              ...payload,
            });
            audioRef.current?.playCue('OBJECTIVE_DONE');
            setReflectionOpen(false);
            setToast('Đã lưu phản tư vào Sổ tay khám phá (chỉ trong phiên Sandbox).');
            bump();
          }}
          onClose={() => setReflectionOpen(false)}
        />
      )}

      {/* Real Heritage Passport Viewer Overlay (Read-Only check confirming zero real stamps granted) */}
      {passportOpen && (
        <PassportViewer
          mode="overlay"
          character={playerConfig}
          reducedMotion={reducedMotion}
          onClose={() => setPassportOpen(false)}
          onGoToWorldMap={() => {
            setPassportOpen(false);
            navigate(ROUTES.STUDENT_MAP_HUE);
          }}
        />
      )}

      {/* Sandbox-Only Stamp Preview Cinematic */}
      {stampCinematicOpen && (
        <StampRewardCinematic
          stationTitle="Phòng Kiểm thử Engine (Phase 09)"
          stampLabel="Mô phỏng Khắc dấu Kỹ thuật"
          stampId="SANDBOX-PREVIEW"
          isSandboxPreview
          onOpenPassport={() => {
            setStampCinematicOpen(false);
            setPassportOpen(true);
          }}
          onReturnToMap={() => navigate(ROUTES.STUDENT_MAP_HUE)}
          onClose={() => setStampCinematicOpen(false)}
        />
      )}

      {/* Subtle Bottom-Left Controls Hint */}
      {!dauOpen && (
        <div className="pointer-events-none fixed bottom-20 left-3 z-10 hidden sm:flex items-center gap-1.5 rounded-xl bg-[#16362c]/82 px-3 py-1.5 text-[11px] font-semibold text-[#ece3cc] backdrop-blur-xs">
          <Compass className="h-3.5 w-3.5 text-[#f4d482]" />
          <span>Di chuyển: WASD / Mũi tên hoặc nhấp vào sàn · Nhấp vào NPC/Vật thể để tương tác</span>
        </div>
      )}
    </main>
  );
}
