import type {
  DiscoveryCategory,
  DiscoveryRecord,
  JournalEntry,
  KnowledgeResourceRecord,
  LearningReflectionRecord,
} from '../../shared/types/heritageGameplay.types';
import { GameplayEventBus, createEventId } from '../gameplay/GameplayEventBus';

/**
 * Phase 09 §14, §15 & §30:
 * - Discovery Recorder (idempotent per station + objectId).
 * - Grounded Knowledge Registry (honestly empty of unapproved historical texts;
 *   returns `CONTENT_REQUIRED` notice when no verified GDĐP resource matches).
 * - Adventure Knowledge Journal (`Sổ tay khám phá`) entry assembler.
 */
export class DiscoveryAndKnowledgeSystem {
  private readonly discoveries = new Map<string, DiscoveryRecord>();
  private readonly resources = new Map<string, KnowledgeResourceRecord>();
  private readonly reflections: LearningReflectionRecord[] = [];
  private readonly eventBus: GameplayEventBus;

  constructor(eventBus: GameplayEventBus) {
    this.eventBus = eventBus;
  }

  public registerKnowledgeResource(resource: KnowledgeResourceRecord): void {
    this.resources.set(resource.resourceId, resource);
  }

  public listApprovedResources(stationId?: string): KnowledgeResourceRecord[] {
    return Array.from(this.resources.values()).filter(
      (r) =>
        r.verificationStatus === 'APPROVED' &&
        (!stationId || r.associatedStations.includes(stationId)),
    );
  }

  /**
   * Grounded lookup for AI Learning Companion & Sổ tay khám phá.
   * Never fabricates citations or page numbers.
   */
  public lookupGroundedResources(stationId: string, query?: string): {
    status: 'MATCHED' | 'CONTENT_REQUIRED';
    matches: KnowledgeResourceRecord[];
    notice: string;
  } {
    const approved = this.listApprovedResources(stationId);
    if (approved.length === 0) {
      return {
        status: 'CONTENT_REQUIRED',
        matches: [],
        notice:
          'Thông tin học liệu chính thức (GDĐP lớp 6–7–8) cho trạm này chưa được nạp vào Knowledge Registry (CONTENT REQUIRED).',
      };
    }
    const q = (query ?? '').trim().toLowerCase();
    const matches = q
      ? approved.filter(
          (r) =>
            r.topic.toLowerCase().includes(q) ||
            r.documentTitle.toLowerCase().includes(q) ||
            r.approvedContent.toLowerCase().includes(q),
        )
      : approved;

    return {
      status: matches.length > 0 ? 'MATCHED' : 'CONTENT_REQUIRED',
      matches,
      notice:
        matches.length > 0
          ? `Tìm thấy ${matches.length} tư liệu đã được xác nhận.`
          : 'Không tìm thấy nội dung tương ứng trong bộ tư liệu đã cung cấp.',
    };
  }

  public recordDiscovery(input: {
    stationId: string;
    sceneId: string;
    objectId: string;
    category: DiscoveryCategory;
    title: string;
    summary: string;
    sourceReference: string;
    questId?: string;
    imageAssetPath?: string;
  }): { record: DiscoveryRecord; isNew: boolean } {
    const key = `${input.stationId}::${input.objectId}`;
    const existing = this.discoveries.get(key);
    if (existing) {
      return { record: existing, isNew: false };
    }

    const record: DiscoveryRecord = {
      discoveryId: `DISC-${input.stationId}-${input.objectId}`,
      stationId: input.stationId,
      sceneId: input.sceneId,
      objectId: input.objectId,
      category: input.category,
      title: input.title,
      summary: input.summary,
      sourceReference: input.sourceReference,
      questId: input.questId,
      discoveredAt: new Date().toISOString(),
      completed: true,
      imageAssetPath: input.imageAssetPath,
    };

    this.discoveries.set(key, record);
    this.eventBus.emit({
      eventId: createEventId(`clue-${input.objectId}`),
      type: 'CLUE_DISCOVERED',
      stationId: input.stationId,
      sceneId: input.sceneId,
      source: 'DiscoverySystem',
      payload: {
        discoveryId: record.discoveryId,
        objectId: record.objectId,
        category: record.category,
      },
    });

    return { record, isNew: true };
  }

  public hydrateDiscoveries(records: readonly DiscoveryRecord[]): void {
    for (const r of records) {
      this.discoveries.set(`${r.stationId}::${r.objectId}`, r);
    }
  }

  public getDiscoveries(stationId?: string): DiscoveryRecord[] {
    const list = Array.from(this.discoveries.values());
    return stationId ? list.filter((d) => d.stationId === stationId) : list;
  }

  public addReflection(input: {
    stationId: string;
    questId?: string;
    impression: string;
    questionOrWonder: string;
    conservationAction: string;
  }): LearningReflectionRecord {
    const rec: LearningReflectionRecord = {
      reflectionId: createEventId('REFL'),
      stationId: input.stationId,
      questId: input.questId,
      impression: input.impression.trim(),
      questionOrWonder: input.questionOrWonder.trim(),
      conservationAction: input.conservationAction.trim(),
      createdAt: new Date().toISOString(),
    };
    this.reflections.push(rec);

    this.eventBus.emit({
      eventId: createEventId(`reflection-${input.stationId}`),
      type: 'LEARNING_RESPONSE_SUBMITTED',
      stationId: input.stationId,
      source: 'DiscoverySystem',
      payload: {
        kind: 'REFLECTION',
        stationId: input.stationId,
        reflectionId: rec.reflectionId,
        passed: true,
      },
    });

    return rec;
  }

  public getReflections(stationId?: string): LearningReflectionRecord[] {
    return stationId
      ? this.reflections.filter((r) => r.stationId === stationId)
      : [...this.reflections];
  }

  public buildJournalEntries(stationId?: string): JournalEntry[] {
    const entries: JournalEntry[] = [];

    for (const d of this.getDiscoveries(stationId)) {
      entries.push({
        entryId: d.discoveryId,
        stationId: d.stationId,
        kind: 'DISCOVERY',
        title: d.title,
        body: d.summary,
        sourceReference: d.sourceReference,
        createdAt: d.discoveredAt,
      });
    }

    for (const r of this.getReflections(stationId)) {
      entries.push({
        entryId: r.reflectionId,
        stationId: r.stationId,
        kind: 'REFLECTION',
        title: 'Ghi chép phản tư & Bảo tồn di sản',
        body: `Điều ấn tượng: ${r.impression}\nĐiều còn băn khoăn: ${r.questionOrWonder}\nHành động bảo tồn: ${r.conservationAction}`,
        createdAt: r.createdAt,
      });
    }

    return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export const DISCOVERY_CATEGORY_LABELS: Record<DiscoveryCategory, string> = {
  VISUAL_OBSERVATION: 'Quan sát trực quan',
  HISTORICAL_EVIDENCE: 'Tư liệu lịch sử',
  ARTIFACT_DISCOVERY: 'Khám phá hiện vật',
  SPATIAL_EXPLORATION: 'Khám phá không gian',
  CULTURAL_ENCOUNTER: 'Gặp gỡ văn hóa',
  HIDDEN_CLUE: 'Manh mối ẩn',
  KNOWLEDGE_COMPARISON: 'Đối chiếu kiến thức',
};
