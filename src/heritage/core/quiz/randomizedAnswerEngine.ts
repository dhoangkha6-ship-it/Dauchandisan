/**
 * Master Prompt V5.0 — Shared Randomized Answer Engine (PART G).
 *
 * Guarantees:
 * - Deterministic Fisher–Yates shuffle seeded by `(attemptId, questionId)`.
 * - Grading strictly by stable `optionId` (never positional index).
 * - Preserves option order across React re-renders and page reloads within an active attempt.
 * - Generates a fresh option order when a new attempt starts.
 * - Smartly anchors "Tất cả các đáp án trên" / "Cả A và B" options to the end so wording stays valid.
 * - Zero AI API calls required.
 */

export interface ShufflableOption {
  id: string;
  label: string;
  isCorrect?: boolean;
  feedback?: string;
}

export interface ShuffledQuestionView<TOption extends ShufflableOption = ShufflableOption> {
  questionId: string;
  attemptId: string;
  options: TOption[];
  optionOrderIds: string[];
}

export interface AttemptStorageRecord {
  attemptId: string;
  missionId: string;
  createdAt: string;
  selectedByQuestion: Record<string, string>;
}

const ANCHOR_LAST_PATTERNS: readonly RegExp[] = [
  /tất\s+cả\s+(các\s+)?(đáp\s+án|phương\s+án|ý|câu)\s+(trên|đều\s+đúng)/i,
  /tất\s+cả\s+đều\s+đúng/i,
  /cả\s+(a\s+và\s+b|hai\s+ý|ba\s+ý|bốn\s+ý)\s*(trên)?/i,
  /all\s+of\s+the\s+above/i,
];

export function isAnchorLastOptionLabel(label: string): boolean {
  const normalized = label.trim();
  return ANCHOR_LAST_PATTERNS.some((pattern) => pattern.test(normalized));
}

/**
 * FNV-1a 32-bit string hash for deterministic attempt+question seeding.
 */
export function hashSeedString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Mulberry32 deterministic PRNG in [0, 1).
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic Fisher–Yates shuffle returning a new array without mutating input.
 */
export function shuffleItemsDeterministic<T>(items: readonly T[], seedKey: string): T[] {
  const result = [...items];
  if (result.length <= 1) return result;
  const rand = createSeededRng(hashSeedString(seedKey));
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

/**
 * Shuffles options for a question deterministically per `(attemptId, questionId)`,
 * pinning any "Tất cả các đáp án trên" / "Cả A và B" options to the end.
 */
export function shuffleQuestionOptions<TOption extends ShufflableOption>(
  questionId: string,
  options: readonly TOption[],
  attemptId: string,
): ShuffledQuestionView<TOption> {
  const pinnedLast: TOption[] = [];
  const movable: TOption[] = [];

  for (const opt of options) {
    if (isAnchorLastOptionLabel(opt.label)) {
      pinnedLast.push(opt);
    } else {
      movable.push(opt);
    }
  }

  const shuffledMovable = shuffleItemsDeterministic(movable, `${attemptId}::${questionId}`);
  const finalOptions = [...shuffledMovable, ...pinnedLast];

  return {
    questionId,
    attemptId,
    options: finalOptions,
    optionOrderIds: finalOptions.map((o) => o.id),
  };
}

/**
 * Grades an answer strictly by stable `optionId`, never by positional index.
 */
export function evaluateOptionById<TOption extends ShufflableOption>(
  options: readonly TOption[],
  selectedOptionId: string,
  explicitCorrectOptionId?: string,
): {
  isCorrect: boolean;
  selectedOption: TOption | null;
  correctOptionId: string | null;
} {
  const selectedOption = options.find((o) => o.id === selectedOptionId) ?? null;
  const correctOpt =
    explicitCorrectOptionId != null
      ? options.find((o) => o.id === explicitCorrectOptionId) ?? null
      : options.find((o) => o.isCorrect === true) ?? null;

  if (!selectedOption) {
    return {
      isCorrect: false,
      selectedOption: null,
      correctOptionId: correctOpt?.id ?? explicitCorrectOptionId ?? null,
    };
  }

  const isCorrect =
    explicitCorrectOptionId != null
      ? selectedOption.id === explicitCorrectOptionId
      : Boolean(selectedOption.isCorrect);

  return {
    isCorrect,
    selectedOption,
    correctOptionId: correctOpt?.id ?? explicitCorrectOptionId ?? null,
  };
}

export function createFreshAttemptId(missionId: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `att_${missionId}_${Date.now().toString(36)}_${rand}`;
}

function getAttemptStorageKey(userId: string, missionId: string): string {
  return `dcds_v5_attempt::${userId || 'guest'}::${missionId}`;
}

/**
 * Loads an active in-progress attempt from localStorage or creates a new one.
 * Keeps option ordering stable across page reloads until `resetMissionAttempt()` is called.
 */
export function loadOrCreateMissionAttempt(
  userId: string,
  missionId: string,
): AttemptStorageRecord {
  const fallback: AttemptStorageRecord = {
    attemptId: createFreshAttemptId(missionId),
    missionId,
    createdAt: new Date().toISOString(),
    selectedByQuestion: {},
  };

  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(getAttemptStorageKey(userId, missionId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AttemptStorageRecord>;
      if (parsed && typeof parsed.attemptId === 'string' && parsed.attemptId.length > 0) {
        return {
          attemptId: parsed.attemptId,
          missionId,
          createdAt: parsed.createdAt ?? fallback.createdAt,
          selectedByQuestion:
            parsed.selectedByQuestion && typeof parsed.selectedByQuestion === 'object'
              ? parsed.selectedByQuestion
              : {},
        };
      }
    }
    window.localStorage.setItem(getAttemptStorageKey(userId, missionId), JSON.stringify(fallback));
  } catch {
    // Storage quota or private browsing fallback
  }

  return fallback;
}

export function saveMissionAttemptSelections(
  userId: string,
  missionId: string,
  record: AttemptStorageRecord,
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(getAttemptStorageKey(userId, missionId), JSON.stringify(record));
  } catch {
    // Ignore storage errors safely
  }
}

export function resetMissionAttempt(userId: string, missionId: string): AttemptStorageRecord {
  const fresh: AttemptStorageRecord = {
    attemptId: createFreshAttemptId(missionId),
    missionId,
    createdAt: new Date().toISOString(),
    selectedByQuestion: {},
  };
  saveMissionAttemptSelections(userId, missionId, fresh);
  return fresh;
}
