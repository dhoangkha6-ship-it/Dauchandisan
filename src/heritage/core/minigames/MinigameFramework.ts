import type {
  MinigameArchetypeId,
  MinigameAttemptResult,
  MinigameModule,
} from '../../shared/types/heritageGameplay.types';
import { GameplayEventBus, createEventId } from '../gameplay/GameplayEventBus';

export type MinigameFactory = () => Promise<MinigameModule> | MinigameModule;

export const MINIGAME_ARCHETYPE_CATALOG: Record<
  MinigameArchetypeId,
  { code: string; label: string; description: string }
> = {
  GAME_TYPE_01_ARTIFACT_RECONSTRUCTION: {
    code: '01',
    label: 'Phục dựng hiện vật',
    description: 'Ghép các mảnh để phục dựng hiện vật hoặc công trình di sản.',
  },
  GAME_TYPE_02_HISTORICAL_TIMELINE: {
    code: '02',
    label: 'Trục thời gian lịch sử',
    description: 'Sắp xếp các mốc sự kiện trên trục thời gian bằng thao tác kéo thả.',
  },
  GAME_TYPE_03_HERITAGE_RESTORATION: {
    code: '03',
    label: 'Trùng tu yếu tố di sản',
    description: 'Lựa chọn vật liệu, bộ phận hoặc phương án phù hợp để phục dựng di sản.',
  },
  GAME_TYPE_04_HIDDEN_OBJECT_DISCOVERY: {
    code: '04',
    label: 'Tìm kiếm hiện vật ẩn',
    description: 'Quan sát bối cảnh để phát hiện hiện vật hoặc manh mối học tập.',
  },
  GAME_TYPE_05_EVIDENCE_INVESTIGATION: {
    code: '05',
    label: 'Đối chiếu tư liệu',
    description: 'Thu thập, so sánh nguồn sử liệu và rút ra kết luận có căn cứ.',
  },
  GAME_TYPE_06_GEOGRAPHIC_MAPPING: {
    code: '06',
    label: 'Định vị địa lí',
    description: 'Xác định vị trí, tuyến đường hoặc phân bố không gian trên bản đồ.',
  },
  GAME_TYPE_07_TRADITIONAL_CRAFT_SIMULATION: {
    code: '07',
    label: 'Mô phỏng làng nghề',
    description: 'Thực hành từng công đoạn tạo nên sản phẩm thủ công truyền thống.',
  },
  GAME_TYPE_08_ARCHITECTURE_ASSEMBLY: {
    code: '08',
    label: 'Lắp ghép kiến trúc',
    description: 'Lắp ráp các cấu kiện kiến trúc theo đúng trật tự và chức năng.',
  },
  GAME_TYPE_09_CLASSIFICATION_CHALLENGE: {
    code: '09',
    label: 'Phân loại học thuật',
    description: 'Phân nhóm hiện vật, tư liệu hoặc đặc trưng văn hóa theo tiêu chí.',
  },
  GAME_TYPE_10_HISTORICAL_DECISION: {
    code: '10',
    label: 'Tình huống lịch sử',
    description: 'Đưa ra lựa chọn có lập luận trong một bối cảnh lịch sử phù hợp.',
  },
  GAME_TYPE_11_PATTERN_RECOGNITION: {
    code: '11',
    label: 'Nhận diện hoa văn',
    description: 'Quan sát, phân biệt và tìm hiểu ý nghĩa họa tiết văn hóa Huế.',
  },
  GAME_TYPE_12_CULTURAL_MEMORY: {
    code: '12',
    label: 'Kết nối ký ức văn hóa',
    description: 'Ghi nhớ và ghép nối các cặp hiện vật – giá trị có quan hệ mật thiết.',
  },
  GAME_TYPE_13_HERITAGE_CONSERVATION: {
    code: '13',
    label: 'Bảo tồn di sản',
    description: 'Giải quyết tình huống bảo vệ và phát huy giá trị di sản bền vững.',
  },
  GAME_TYPE_14_RESOURCE_MANAGEMENT: {
    code: '14',
    label: 'Quản trị nguồn lực',
    description: 'Cân đối nguồn lực trong mô phỏng quy hoạch hoặc gìn giữ di sản.',
  },
  GAME_TYPE_15_CREATIVE_CHALLENGE: {
    code: '15',
    label: 'Thử thách sáng tạo',
    description: 'Tạo sản phẩm hoặc phương án ứng dụng từ kiến thức vừa khám phá.',
  },
};

export interface MinigameRegistryEntry {
  gameId: string;
  stationId: string;
  archetype: MinigameArchetypeId;
  isTechnicalSandboxGame: boolean;
  factory: MinigameFactory;
}

/**
 * Phase 09 §20–§24: Extensible Minigame Registry & Result Adapter.
 * Supports lazy-loading up to 45+ independent Canvas learning game modules in Phase 10+
 * without loading or running more than one active game loop at any time.
 */
export class MinigameRegistry {
  private readonly entries = new Map<string, MinigameRegistryEntry>();
  private readonly attempts: MinigameAttemptResult[] = [];
  private readonly eventBus: GameplayEventBus;

  constructor(eventBus: GameplayEventBus) {
    this.eventBus = eventBus;
  }

  public register(entry: MinigameRegistryEntry): void {
    this.entries.set(entry.gameId, entry);
  }

  public has(gameId: string): boolean {
    return this.entries.has(gameId);
  }

  public listForStation(stationId: string): MinigameRegistryEntry[] {
    return Array.from(this.entries.values()).filter((e) => e.stationId === stationId);
  }

  public async loadModule(gameId: string): Promise<MinigameModule | null> {
    const entry = this.entries.get(gameId);
    if (!entry) return null;
    const mod = await entry.factory();
    await mod.preload();
    return mod;
  }

  public notifyGameStarted(mod: MinigameModule, sceneId?: string): void {
    this.eventBus.emit({
      eventId: createEventId(`mg-start-${mod.gameId}`),
      type: 'MINIGAME_STARTED',
      stationId: mod.stationId,
      sceneId,
      source: 'MinigameRegistry',
      payload: {
        gameId: mod.gameId,
        questId: mod.questId,
        archetype: mod.archetype,
        isTechnicalSandboxGame: Boolean(mod.isTechnicalSandboxGame),
      },
    });
  }

  public reportAttemptResult(result: MinigameAttemptResult, sceneId?: string): void {
    this.attempts.push(result);
    this.eventBus.emit({
      eventId: createEventId(`mg-finish-${result.attemptId}`),
      type: 'MINIGAME_FINISHED',
      stationId: result.stationId,
      sceneId,
      source: 'MinigameRegistry',
      payload: {
        gameId: result.gameId,
        questId: result.questId,
        completionStatus: result.completionStatus,
        score: result.score,
        maximumScore: result.maximumScore,
        result,
      },
    });
  }

  public getAttempts(stationId?: string): MinigameAttemptResult[] {
    return stationId
      ? this.attempts.filter((a) => a.stationId === stationId)
      : [...this.attempts];
  }
}
