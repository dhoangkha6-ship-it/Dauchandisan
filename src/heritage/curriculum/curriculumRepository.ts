import sourceRegistryJson from '../../../content/sources/source-registry.json';
import grade6Json from '../../../content/curriculum/grade-6/knowledge.json';
import grade7Json from '../../../content/curriculum/grade-7/knowledge.json';
import grade8Json from '../../../content/curriculum/grade-8/knowledge.json';
import missionMapJson from '../../../content/missions/curriculum-mission-map.json';
import citationsJson from '../../../content/source-references/citations.json';
import {
  GRADE_LABELS,
  type CurriculumGradeLevel,
  type CurriculumKnowledgeItem,
  type GradeLearningResolution,
  type GroundedKnowledgeHit,
  type MissionCurriculumMapping,
  type SourceCitationRecord,
} from './curriculumTypes';

const ALL_KNOWLEDGE_ITEMS: readonly CurriculumKnowledgeItem[] = [
  ...(grade6Json as CurriculumKnowledgeItem[]),
  ...(grade7Json as CurriculumKnowledgeItem[]),
  ...(grade8Json as CurriculumKnowledgeItem[]),
];

const SOURCE_TITLES: Record<string, string> = Object.fromEntries(
  sourceRegistryJson.sources.map((s) => [s.sourceId, s.documentTitle]),
);

const ALL_MISSIONS: readonly MissionCurriculumMapping[] =
  missionMapJson.missions as MissionCurriculumMapping[];

const CITATIONS_BY_STATION: Record<string, SourceCitationRecord[]> =
  citationsJson.byStation as Record<string, SourceCitationRecord[]>;

const CITATIONS_BY_MISSION: Record<string, SourceCitationRecord[]> =
  citationsJson.byMission as Record<string, SourceCitationRecord[]>;

function normalizeVietnamese(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'la', 'gi', 'cua', 'o', 'tai', 'va', 'cac', 'nhung', 'mot', 'trong', 've', 'co',
  'duoc', 'cho', 'voi', 'em', 'hay', 'hoi', 'biet', 'the', 'nao', 'sao', 'khong',
  'nhu', 'khi', 'tu', 'den', 'nam', 'nay', 'day', 'xin', 'choi', 'nhiem', 'vu',
  'xay', 'dung', 'boi', 'lam', 'gom', 'may', 'dau', 'ai', 'bao', 'nhieu', 'cach',
  'qua', 'truoc', 'sau', 'nguoi', 'nao', 'theo', 'viet', 'tinh', 'vung', 'cong', 'trinh',
]);

function extractSearchTokens(query: string): string[] {
  const norm = normalizeVietnamese(query);
  if (!norm) return [];
  return norm
    .split(' ')
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
}

export function getAllKnowledgeItems(): readonly CurriculumKnowledgeItem[] {
  return ALL_KNOWLEDGE_ITEMS;
}

export function getSourceTitle(sourceId: string): string {
  return SOURCE_TITLES[sourceId] ?? sourceId;
}

export function getStationCitations(stationId: string): SourceCitationRecord[] {
  return CITATIONS_BY_STATION[stationId] ?? [];
}

export function getMissionCitations(missionId: string): SourceCitationRecord[] {
  return CITATIONS_BY_MISSION[missionId] ?? [];
}

export function getMissionCurriculumMeta(missionId: string): MissionCurriculumMapping | null {
  return ALL_MISSIONS.find((m) => m.missionId === missionId) ?? null;
}

export function getStationMissionsMeta(stationId: string): MissionCurriculumMapping[] {
  return ALL_MISSIONS.filter((m) => m.stationId === stationId);
}

/**
 * Infers student's grade level from their classCode (e.g. "6A1" -> GRADE_6, "7/2" -> GRADE_7, "8C" -> GRADE_8).
 */
export function inferStudentGradeFromClassCode(classCode?: string | null): CurriculumGradeLevel | null {
  if (!classCode) return null;
  const cleaned = classCode.trim().toUpperCase();
  if (/^6\b|^6[A-Z0-9/]|L6|LOP\s*6|GRADE_6/.test(cleaned)) return 'GRADE_6';
  if (/^7\b|^7[A-Z0-9/]|L7|LOP\s*7|GRADE_7/.test(cleaned)) return 'GRADE_7';
  if (/^8\b|^8[A-Z0-9/]|L8|LOP\s*8|GRADE_8/.test(cleaned)) return 'GRADE_8';
  return null;
}

/**
 * Grade-Based Learning Policy:
 * - Required for student's grade -> CORE_REQUIRED (counts toward core grade score).
 * - Optional / out-of-grade -> EXTENDED_EXPLORATION ("Khám phá mở rộng", does NOT auto-count toward core score).
 */
export function resolveMissionGradePolicy(
  missionId: string,
  studentGrade: CurriculumGradeLevel | null,
): GradeLearningResolution {
  const meta = getMissionCurriculumMeta(missionId);
  if (!meta || !studentGrade) {
    return {
      studentGrade,
      mode: 'ALL_GRADES',
      badgeLabel: meta ? meta.requiredGrades.map((g) => GRADE_LABELS[g]).join(' · ') : 'GDĐP THCS',
      countsTowardCoreScore: true,
      explanation: 'Nhiệm vụ thuộc chương trình Giáo dục địa phương cấp THCS.',
    };
  }

  if (meta.requiredGrades.includes(studentGrade)) {
    return {
      studentGrade,
      mode: 'CORE_REQUIRED',
      badgeLabel: `Chính khóa ${GRADE_LABELS[studentGrade]}`,
      countsTowardCoreScore: true,
      explanation: `Nhiệm vụ nằm trong mạch kiến thức chính khóa ${GRADE_LABELS[studentGrade]} và được tính vào tiến độ chuẩn của khối lớp.`,
    };
  }

  return {
    studentGrade,
    mode: 'EXTENDED_EXPLORATION',
    badgeLabel: 'Khám phá mở rộng',
    countsTowardCoreScore: false,
    explanation: `Nhiệm vụ này thuộc chính khóa ${meta.requiredGrades.map((g) => GRADE_LABELS[g]).join(', ')}. Học sinh ${GRADE_LABELS[studentGrade]} có thể trải nghiệm mở rộng mà không bị tính vào điểm chính khóa.`,
  };
}

export function resolveStationGradePolicy(
  stationId: string,
  studentGrade: CurriculumGradeLevel | null,
): GradeLearningResolution {
  const stationMeta = missionMapJson.stations.find((s) => s.stationId === stationId);
  if (!stationMeta || !studentGrade) {
    const primary = stationMeta?.primaryGrades.map((g) => GRADE_LABELS[g as CurriculumGradeLevel]).join(' · ') ?? 'Lớp 6–8';
    return {
      studentGrade,
      mode: 'ALL_GRADES',
      badgeLabel: `Trọng tâm ${primary}`,
      countsTowardCoreScore: true,
      explanation: `Trạm ${stationId} gắn với tài liệu GDĐP ${primary}.`,
    };
  }

  if ((stationMeta.primaryGrades as string[]).includes(studentGrade)) {
    return {
      studentGrade,
      mode: 'CORE_REQUIRED',
      badgeLabel: `Chính khóa ${GRADE_LABELS[studentGrade]}`,
      countsTowardCoreScore: true,
      explanation: `Trạm ${stationId} thuộc mạch học liệu chính khóa ${GRADE_LABELS[studentGrade]}.`,
    };
  }

  return {
    studentGrade,
    mode: 'EXTENDED_EXPLORATION',
    badgeLabel: 'Khám phá mở rộng',
    countsTowardCoreScore: false,
    explanation: `Trạm ${stationId} trọng tâm ${stationMeta.primaryGrades.map((g) => GRADE_LABELS[g as CurriculumGradeLevel]).join(', ')}; học sinh ${GRADE_LABELS[studentGrade]} khám phá ở chế độ mở rộng (không tính điểm chính khóa).`,
  };
}

/**
 * Grounded Knowledge Base Retrieval for Robot AI DẤU.
 * Searches ONLY source-verified official GDĐP 6–7–8 items (never fabricates facts).
 */
export function searchGroundedKnowledge(params: {
  query: string;
  stationId?: string;
  missionId?: string;
  gradeLevel?: CurriculumGradeLevel | null;
  approvedOnly?: boolean;
  limit?: number;
}): GroundedKnowledgeHit[] {
  const rawQuery = params.query.trim();
  const normQuery = normalizeVietnamese(rawQuery);
  const tokens = extractSearchTokens(rawQuery);
  if (!normQuery || tokens.length === 0) {
    return [];
  }

  const hits: GroundedKnowledgeHit[] = [];

  for (const item of ALL_KNOWLEDGE_ITEMS) {
    if (!item.sourceVerified) continue;
    if (params.approvedOnly && !item.teacherApproved && item.reviewStatus !== 'approved' && item.reviewStatus !== 'published') {
      continue;
    }

    const haystackParts = [
      item.topic,
      item.lessonTitle,
      item.sectionTitle,
      item.contentSummary,
      ...item.keyFacts,
      ...item.historicalFigures,
      ...item.historicalEvents,
      ...item.geographicalLocations,
      ...item.terminology.map((t) => `${t.term} ${t.definition}`),
    ];
    const normHaystack = normalizeVietnamese(haystackParts.join(' '));
    const normTitle = normalizeVietnamese(`${item.topic} ${item.lessonTitle} ${item.sectionTitle}`);
    const normTerms = normalizeVietnamese(
      [...item.historicalFigures, ...item.geographicalLocations, ...item.terminology.map((t) => t.term)].join(' '),
    );
    const haystackWords = new Set(normHaystack.split(' '));
    const titleWords = new Set(normTitle.split(' '));
    const termWords = new Set(normTerms.split(' '));

    let score = 0;
    const matchedTerms: string[] = [];

    // Direct phrase match boost
    const hasPhraseHit = normQuery.length >= 4 && normHaystack.includes(normQuery);
    if (hasPhraseHit) {
      score += 12;
      matchedTerms.push(rawQuery);
    }

    for (const tok of tokens) {
      if (titleWords.has(tok)) {
        score += 4;
        matchedTerms.push(tok);
      } else if (termWords.has(tok)) {
        score += 3.5;
        matchedTerms.push(tok);
      } else if (haystackWords.has(tok)) {
        score += 2;
        matchedTerms.push(tok);
      }
    }

    // Require meaningful lexical overlap (avoid false positives on unrelated questions)
    const uniqueMatched = Array.from(new Set(matchedTerms));
    const coverage = uniqueMatched.length / tokens.length;
    const minScore = tokens.length <= 2 ? 3.5 : 6;
    if (!hasPhraseHit && (score < minScore || coverage < 0.45)) continue;

    // Context boosts (station / mission / grade)
    if (params.missionId && item.relatedMissionIds.includes(params.missionId)) {
      score += 4;
    } else if (params.stationId && item.relatedStationIds.includes(params.stationId)) {
      score += 2.5;
    }
    if (params.gradeLevel && item.gradeLevel === params.gradeLevel) {
      score += 1;
    }

    hits.push({
      item,
      documentTitle: getSourceTitle(item.sourceId),
      score,
      matchedTerms: uniqueMatched,
    });
  }

  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, params.limit ?? 3);
}