import fs from 'node:fs';
import path from 'node:path';
import { Router, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import { generateId } from './security.ts';

interface CurriculumAuthedRequest extends Request {
  curriculumAuth?: AuthContext;
}

interface RawKnowledgeItem {
  knowledgeId: string;
  sourceId: string;
  gradeLevel: 'GRADE_6' | 'GRADE_7' | 'GRADE_8';
  topic: string;
  lessonTitle: string;
  sectionTitle: string;
  printedPage: string;
  pdfPage: string;
  category: string;
  contentSummary: string;
  keyFacts: string[];
  relatedStationIds: string[];
  relatedMissionIds: string[];
  sourceEvidence: Array<{ type: string; printedPage: string; pdfPage: string; excerpt: string }>;
  reviewStatus: 'extracted' | 'needs_verification' | 'draft' | 'approved' | 'published';
  sourceVerified?: boolean;
  teacherApproved?: boolean;
  reviewNotes?: string;
  version?: string;
}

interface RawGroundedQuestion {
  questionId: string;
  stationId: string;
  missionId: string;
  knowledgeId: string;
  sourceId: string;
  printedPage: string;
  pdfPage: string;
  gradeLevels: string[];
  questionType: 'CLOSED_SINGLE_CHOICE' | 'OPEN_RUBRIC';
  prompt: string;
  options?: Array<{ id: string; label: string }>;
  answerKey?: string;
  explanation?: string;
  rubric?: Array<{ score: number; descriptor: string }>;
  reviewStatus: string;
  teacherApproved: boolean;
}

const EXACT_FALLBACK =
  'Thông tin này chưa có trong kho học liệu đã được kiểm chứng. Em có thể hỏi giáo viên để tìm hiểu thêm.';

function loadJsonFile<T>(relPath: string, fallback: T): T {
  try {
    const fullPath = path.resolve(process.cwd(), 'content', relPath);
    if (!fs.existsSync(fullPath)) return fallback;
    return JSON.parse(fs.readFileSync(fullPath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function mapInitialDisplayStatus(item: RawKnowledgeItem): string {
  if (item.reviewStatus === 'published') return 'Đã xuất bản';
  if (item.reviewStatus === 'needs_verification') {
    return item.reviewNotes && item.reviewNotes.includes('SAI LỆCH')
      ? 'Có mâu thuẫn'
      : 'Chờ kiểm duyệt';
  }
  return 'Chờ kiểm duyệt';
}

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

export function seedCurriculumKnowledgeIfNeeded(db: DatabaseSync): number {
  const g6 = loadJsonFile<RawKnowledgeItem[]>('curriculum/grade-6/knowledge.json', []);
  const g7 = loadJsonFile<RawKnowledgeItem[]>('curriculum/grade-7/knowledge.json', []);
  const g8 = loadJsonFile<RawKnowledgeItem[]>('curriculum/grade-8/knowledge.json', []);
  const all = [...g6, ...g7, ...g8];
  const now = new Date().toISOString();

  const insert = db.prepare(
    `INSERT OR IGNORE INTO curriculum_knowledge_items (
      knowledge_id, source_id, grade_level, topic, lesson_title, section_title,
      printed_page, pdf_page, category, content_summary, key_facts_json,
      related_station_ids_json, related_mission_ids_json, source_evidence_json,
      review_status, display_status, source_verified, teacher_approved,
      questions_approved, npc_dialogue_approved, materials_approved, rubric_approved,
      review_notes, reviewed_by, reviewed_at, version, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, ?, NULL, NULL, ?, ?)`,
  );

  for (const item of all) {
    // STRICT RULE: Never auto-mark AI-extracted items as teacher_approved = 1
    insert.run(
      item.knowledgeId,
      item.sourceId,
      item.gradeLevel,
      item.topic,
      item.lessonTitle,
      item.sectionTitle,
      item.printedPage,
      item.pdfPage,
      item.category,
      item.contentSummary,
      JSON.stringify(item.keyFacts ?? []),
      JSON.stringify(item.relatedStationIds ?? []),
      JSON.stringify(item.relatedMissionIds ?? []),
      JSON.stringify(item.sourceEvidence ?? []),
      item.reviewStatus === 'published' || item.reviewStatus === 'approved'
        ? 'extracted'
        : item.reviewStatus,
      mapInitialDisplayStatus(item),
      item.sourceVerified === false ? 0 : 1,
      item.reviewNotes ?? null,
      item.version ?? '1.0.0',
      now,
    );
  }
  return all.length;
}

function requireActiveTeacherOrAdmin(db: DatabaseSync) {
  return (req: CurriculumAuthedRequest, res: Response, next: NextFunction) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return;
    }
    const { role, account_status } = auth.context.user;
    if ((role !== 'TEACHER' && role !== 'SUPER_ADMIN') || account_status !== 'ACTIVE') {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_CURRICULUM_REVIEW',
        message: 'Chỉ giáo viên đã kích hoạt hoặc quản trị viên mới có quyền kiểm duyệt học liệu.',
      });
      return;
    }
    req.curriculumAuth = auth.context;
    next();
  };
}

function formatKnowledgeRow(row: Record<string, unknown>) {
  return {
    knowledgeId: String(row.knowledge_id),
    sourceId: String(row.source_id),
    gradeLevel: String(row.grade_level),
    topic: String(row.topic),
    lessonTitle: String(row.lesson_title),
    sectionTitle: String(row.section_title),
    printedPage: String(row.printed_page),
    pdfPage: String(row.pdf_page),
    category: String(row.category),
    contentSummary: String(row.content_summary),
    keyFacts: JSON.parse(String(row.key_facts_json || '[]')) as string[],
    relatedStationIds: JSON.parse(String(row.related_station_ids_json || '[]')) as string[],
    relatedMissionIds: JSON.parse(String(row.related_mission_ids_json || '[]')) as string[],
    sourceEvidence: JSON.parse(String(row.source_evidence_json || '[]')) as Array<{
      type: string;
      printedPage: string;
      pdfPage: string;
      excerpt: string;
    }>,
    reviewStatus: String(row.review_status),
    displayStatus: String(row.display_status),
    sourceVerified: Number(row.source_verified) === 1,
    teacherApproved: Number(row.teacher_approved) === 1,
    questionsApproved: Number(row.questions_approved) === 1,
    npcDialogueApproved: Number(row.npc_dialogue_approved) === 1,
    materialsApproved: Number(row.materials_approved) === 1,
    rubricApproved: Number(row.rubric_approved) === 1,
    reviewNotes: row.review_notes ? String(row.review_notes) : '',
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : null,
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : null,
    version: String(row.version || '1.0.0'),
    updatedAt: String(row.updated_at),
  };
}

export function createCurriculumRouter(db: DatabaseSync): Router {
  const router = Router();
  seedCurriculumKnowledgeIfNeeded(db);

  // 1. Public-safe Source Registry (no PDF binaries)
  router.get('/sources', (_req: Request, res: Response) => {
    const registry = loadJsonFile<Record<string, unknown>>('sources/source-registry.json', { sources: [] });
    res.json({ ok: true, registry });
  });

  const isActiveTeacherOrAdmin = (req: Request): boolean => {
    const auth = authenticateBearerRequest(db, req);
    return (
      auth.ok &&
      (auth.context.user.role === 'TEACHER' || auth.context.user.role === 'SUPER_ADMIN') &&
      auth.context.user.account_status === 'ACTIVE'
    );
  };

  const sanitizeStudentRecord = (item: unknown): unknown => {
    if (!item || typeof item !== 'object') return item;
    const record = item as Record<string, unknown>;
    const {
      reviewStatus: _rs,
      review_status: _rs2,
      reviewNotes: _rn,
      review_notes: _rn2,
      teacherApproved: _ta,
      teacher_approved: _ta2,
      displayStatus: _ds,
      display_status: _ds2,
      reviewedBy: _rb,
      reviewedAt: _ra,
      ...studentSafe
    } = record;
    return studentSafe;
  };

  // 2. Citations by stationId or missionId (role-sanitized for students)
  router.get('/citations', (req: Request, res: Response) => {
    const teacherOrAdmin = isActiveTeacherOrAdmin(req);
    const stationId = typeof req.query.stationId === 'string' ? req.query.stationId.trim() : '';
    const missionId = typeof req.query.missionId === 'string' ? req.query.missionId.trim() : '';
    const citations = loadJsonFile<{
      byStation: Record<string, unknown[]>;
      byMission: Record<string, unknown[]>;
    }>('source-references/citations.json', { byStation: {}, byMission: {} });

    const transformList = (list: unknown[]) =>
      teacherOrAdmin ? list : list.map(sanitizeStudentRecord);

    if (missionId) {
      res.json({ ok: true, missionId, citations: transformList(citations.byMission[missionId] ?? []) });
      return;
    }
    if (stationId) {
      res.json({ ok: true, stationId, citations: transformList(citations.byStation[stationId] ?? []) });
      return;
    }
    if (teacherOrAdmin) {
      res.json({ ok: true, citations });
      return;
    }
    const safeByStation: Record<string, unknown[]> = {};
    for (const [k, v] of Object.entries(citations.byStation)) {
      safeByStation[k] = transformList(v);
    }
    const safeByMission: Record<string, unknown[]> = {};
    for (const [k, v] of Object.entries(citations.byMission)) {
      safeByMission[k] = transformList(v);
    }
    res.json({ ok: true, citations: { byStation: safeByStation, byMission: safeByMission } });
  });

  // 3. Grounded Question Bank — STRICTLY strips answerKey & internal review metadata for students!
  router.get('/questions', (req: Request, res: Response) => {
    const isTeacherOrAdmin = isActiveTeacherOrAdmin(req);

    const stationId = typeof req.query.stationId === 'string' ? req.query.stationId.trim() : '';
    const missionId = typeof req.query.missionId === 'string' ? req.query.missionId.trim() : '';
    const bank = loadJsonFile<{ questions: RawGroundedQuestion[] }>(
      'question-bank/grounded-questions.json',
      { questions: [] },
    );

    const filtered = bank.questions.filter((q) => {
      if (stationId && q.stationId !== stationId) return false;
      if (missionId && q.missionId !== missionId) return false;
      return true;
    });

    const sanitized = filtered.map((q) => {
      if (isTeacherOrAdmin) return q;
      // Strip answerKey, explanation, and internal review metadata before student submission
      const { answerKey: _omitKey, explanation: _omitExp, ...studentSafe } = q;
      return sanitizeStudentRecord(studentSafe);
    });

    res.json({ ok: true, questions: sanitized, includesAnswerKey: isTeacherOrAdmin });
  });

  // 4. Source-Grounded Robot AI DẤU Retrieval API (zero unnecessary PII)
  router.post('/assistant/query', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      query?: unknown;
      stationId?: unknown;
      missionId?: unknown;
      gradeLevel?: unknown;
      isEvaluating?: unknown;
    };
    const query = typeof body.query === 'string' ? body.query.trim().slice(0, 300) : '';
    const stationId = typeof body.stationId === 'string' ? body.stationId.trim() : '';
    const isEvaluating = Boolean(body.isEvaluating);

    if (!query) {
      res.status(400).json({ ok: false, message: 'Vui lòng nhập câu hỏi cần tra cứu.' });
      return;
    }

    const stopWords = new Set([
      'la', 'gi', 'cua', 'o', 'tai', 'va', 'cac', 'nhung', 'mot', 'trong', 've', 'co',
      'duoc', 'cho', 'voi', 'em', 'hay', 'hoi', 'biet', 'the', 'nao', 'sao', 'khong',
      'nhu', 'khi', 'tu', 'den', 'nam', 'nay', 'xay', 'dung', 'boi', 'lam', 'dau', 'ai',
    ]);
    const normQuery = normalizeVietnamese(query);
    const tokens = normQuery.split(' ').filter((t) => t.length >= 2 && !stopWords.has(t));
    const rows = db
      .prepare(`SELECT * FROM curriculum_knowledge_items WHERE source_verified = 1`)
      .all() as Array<Record<string, unknown>>;

    const scored = rows
      .map((r) => {
        const item = formatKnowledgeRow(r);
        const hay = normalizeVietnamese(
          `${item.topic} ${item.lessonTitle} ${item.sectionTitle} ${item.contentSummary} ${item.keyFacts.join(' ')}`,
        );
        let score = 0;
        let matchedCount = 0;
        const hasPhrase = normQuery.length >= 4 && hay.includes(normQuery);
        if (hasPhrase) score += 10;
        for (const t of tokens) {
          if (hay.includes(t)) {
            score += 2.5;
            matchedCount += 1;
          }
        }
        const coverage = tokens.length > 0 ? matchedCount / tokens.length : 0;
        if (!hasPhrase && (score < (tokens.length <= 2 ? 2.5 : 5) || coverage < 0.35)) {
          return { item, score: 0 };
        }
        if (stationId && item.relatedStationIds.includes(stationId)) score += 3;
        return { item, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (scored.length === 0) {
      res.json({
        ok: true,
        matched: false,
        answer: EXACT_FALLBACK,
        citations: [],
      });
      return;
    }

    const teacherOrAdmin = isActiveTeacherOrAdmin(req);
    const top = scored[0].item;
    const answer = isEvaluating
      ? `Gợi mở theo ${top.sourceId}: ${top.contentSummary} Em hãy tự đối chiếu để hoàn thành thử thách nhé!`
      : `Theo ${top.sourceId} (${top.lessonTitle}): ${top.contentSummary}`;

    res.json({
      ok: true,
      matched: true,
      answer,
      citations: scored.map((s) => {
        const base = {
          knowledgeId: s.item.knowledgeId,
          sourceId: s.item.sourceId,
          gradeLevel: s.item.gradeLevel,
          topic: s.item.topic,
          lessonTitle: s.item.lessonTitle,
          printedPage: s.item.printedPage,
          pdfPage: s.item.pdfPage,
          version: s.item.version,
        };
        return teacherOrAdmin ? { ...base, teacherApproved: s.item.teacherApproved } : base;
      }),
    });
  });

  // 5. Teacher / Admin Content Review Center — List items + counts + open issues
  router.get('/review/items', requireActiveTeacherOrAdmin(db), (req: CurriculumAuthedRequest, res: Response) => {
    const grade = typeof req.query.gradeLevel === 'string' ? req.query.gradeLevel.trim() : '';
    const station = typeof req.query.stationId === 'string' ? req.query.stationId.trim() : '';
    const displayStatus = typeof req.query.displayStatus === 'string' ? req.query.displayStatus.trim() : '';

    const rows = db
      .prepare(`SELECT * FROM curriculum_knowledge_items ORDER BY grade_level ASC, knowledge_id ASC`)
      .all() as Array<Record<string, unknown>>;

    let items = rows.map(formatKnowledgeRow);
    const summaryCounts = {
      total: items.length,
      teacherApproved: items.filter((i) => i.teacherApproved).length,
      published: items.filter((i) => i.reviewStatus === 'published').length,
      needsVerification: items.filter((i) => i.reviewStatus === 'needs_verification').length,
      pendingReview: items.filter((i) => !i.teacherApproved).length,
    };

    if (grade) items = items.filter((i) => i.gradeLevel === grade);
    if (station) items = items.filter((i) => i.relatedStationIds.includes(station));
    if (displayStatus) items = items.filter((i) => i.displayStatus === displayStatus);

    const issues = db
      .prepare(`SELECT * FROM curriculum_issue_reports ORDER BY created_at DESC LIMIT 50`)
      .all() as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      summary: summaryCounts,
      items,
      issues: issues.map((iss) => ({
        id: String(iss.id),
        knowledgeId: String(iss.knowledge_id),
        sourceId: String(iss.source_id),
        printedPage: String(iss.printed_page),
        issueType: String(iss.issue_type),
        description: String(iss.description),
        status: String(iss.status),
        reportedByName: String(iss.reported_by_name),
        createdAt: String(iss.created_at),
      })),
    });
  });

  // 6. Teacher / Admin Content Review Center — Edit paraphrase, approve components, publish version
  router.put('/review/items/:knowledgeId', requireActiveTeacherOrAdmin(db), (req: CurriculumAuthedRequest, res: Response) => {
    const knowledgeId = String(req.params.knowledgeId || '').trim();
    const actor = req.curriculumAuth!.user;
    const existing = db
      .prepare(`SELECT * FROM curriculum_knowledge_items WHERE knowledge_id = ?`)
      .get(knowledgeId) as Record<string, unknown> | undefined;

    if (!existing) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy mục kiến thức cần kiểm duyệt.' });
      return;
    }

    const body = (req.body ?? {}) as {
      contentSummary?: unknown;
      reviewStatus?: unknown;
      displayStatus?: unknown;
      teacherApproved?: unknown;
      questionsApproved?: unknown;
      npcDialogueApproved?: unknown;
      materialsApproved?: unknown;
      rubricApproved?: unknown;
      reviewNotes?: unknown;
      version?: unknown;
    };

    const allowedReview = new Set(['extracted', 'needs_verification', 'draft', 'approved', 'published']);
    const allowedDisplay = new Set([
      'Đã kiểm chứng',
      'Chờ kiểm duyệt',
      'Có mâu thuẫn',
      'Thiếu nguồn',
      'Thiếu tài nguyên',
      'Đã xuất bản',
    ]);

    const nextSummary =
      typeof body.contentSummary === 'string' && body.contentSummary.trim().length >= 10
        ? body.contentSummary.trim()
        : String(existing.content_summary);
    const nextReviewStatus =
      typeof body.reviewStatus === 'string' && allowedReview.has(body.reviewStatus)
        ? body.reviewStatus
        : String(existing.review_status);
    const nextDisplayStatus =
      typeof body.displayStatus === 'string' && allowedDisplay.has(body.displayStatus)
        ? body.displayStatus
        : nextReviewStatus === 'published'
          ? 'Đã xuất bản'
          : nextReviewStatus === 'approved'
            ? 'Đã kiểm chứng'
            : String(existing.display_status);

    const nextTeacherApproved =
      typeof body.teacherApproved === 'boolean'
        ? body.teacherApproved
          ? 1
          : 0
        : nextReviewStatus === 'approved' || nextReviewStatus === 'published'
          ? 1
          : Number(existing.teacher_approved);
    const nextQuestionsApproved =
      typeof body.questionsApproved === 'boolean'
        ? body.questionsApproved
          ? 1
          : 0
        : Number(existing.questions_approved);
    const nextNpcApproved =
      typeof body.npcDialogueApproved === 'boolean'
        ? body.npcDialogueApproved
          ? 1
          : 0
        : Number(existing.npc_dialogue_approved);
    const nextMaterialsApproved =
      typeof body.materialsApproved === 'boolean'
        ? body.materialsApproved
          ? 1
          : 0
        : Number(existing.materials_approved);
    const nextRubricApproved =
      typeof body.rubricApproved === 'boolean'
        ? body.rubricApproved
          ? 1
          : 0
        : Number(existing.rubric_approved);
    const nextNotes =
      typeof body.reviewNotes === 'string' ? body.reviewNotes.trim() : existing.review_notes ? String(existing.review_notes) : null;
    const nextVersion =
      typeof body.version === 'string' && body.version.trim()
        ? body.version.trim()
        : String(existing.version || '1.0.0');

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE curriculum_knowledge_items
       SET content_summary = ?, review_status = ?, display_status = ?,
           teacher_approved = ?, questions_approved = ?, npc_dialogue_approved = ?,
           materials_approved = ?, rubric_approved = ?, review_notes = ?,
           reviewed_by = ?, reviewed_at = ?, version = ?, updated_at = ?
       WHERE knowledge_id = ?`,
    ).run(
      nextSummary,
      nextReviewStatus,
      nextDisplayStatus,
      nextTeacherApproved,
      nextQuestionsApproved,
      nextNpcApproved,
      nextMaterialsApproved,
      nextRubricApproved,
      nextNotes,
      actor.display_name,
      now,
      nextVersion,
      now,
      knowledgeId,
    );

    db.prepare(
      `INSERT INTO curriculum_review_actions
       (id, knowledge_id, actor_user_id, actor_display_name, action_type, previous_status, next_status, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      generateId('CRA'),
      knowledgeId,
      actor.id,
      actor.display_name,
      nextReviewStatus === 'published' ? 'PUBLISH_VERSION' : 'UPDATE_REVIEW',
      String(existing.review_status),
      nextReviewStatus,
      nextNotes ?? 'Cập nhật kiểm duyệt học liệu bởi giáo viên',
      now,
    );

    const updated = db
      .prepare(`SELECT * FROM curriculum_knowledge_items WHERE knowledge_id = ?`)
      .get(knowledgeId) as Record<string, unknown>;

    res.json({ ok: true, item: formatKnowledgeRow(updated) });
  });

  // 7. Teacher / Admin Content Review Center — Report error / conflict / propose update
  router.post('/review/items/:knowledgeId/issues', requireActiveTeacherOrAdmin(db), (req: CurriculumAuthedRequest, res: Response) => {
    const knowledgeId = String(req.params.knowledgeId || '').trim();
    const actor = req.curriculumAuth!.user;
    const existing = db
      .prepare(`SELECT * FROM curriculum_knowledge_items WHERE knowledge_id = ?`)
      .get(knowledgeId) as Record<string, unknown> | undefined;

    if (!existing) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy mục kiến thức.' });
      return;
    }

    const body = (req.body ?? {}) as { issueType?: unknown; description?: unknown };
    const allowedTypes = new Set(['ERROR_REPORT', 'CONFLICT', 'MISSING_SOURCE', 'MISSING_ASSET', 'UPDATE_PROPOSAL']);
    const issueType =
      typeof body.issueType === 'string' && allowedTypes.has(body.issueType)
        ? body.issueType
        : 'ERROR_REPORT';
    const description = typeof body.description === 'string' ? body.description.trim() : '';

    if (description.length < 6) {
      res.status(400).json({ ok: false, message: 'Vui lòng mô tả chi tiết lỗi hoặc đề xuất cập nhật (tối thiểu 6 ký tự).' });
      return;
    }

    const now = new Date().toISOString();
    const issueId = generateId('CIR');
    db.prepare(
      `INSERT INTO curriculum_issue_reports
       (id, knowledge_id, source_id, printed_page, issue_type, description, status, reported_by_user_id, reported_by_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'OPEN', ?, ?, ?)`,
    ).run(
      issueId,
      knowledgeId,
      String(existing.source_id),
      String(existing.printed_page),
      issueType,
      description,
      actor.id,
      actor.display_name,
      now,
    );

    const nextDisplay =
      issueType === 'CONFLICT'
        ? 'Có mâu thuẫn'
        : issueType === 'MISSING_SOURCE'
          ? 'Thiếu nguồn'
          : issueType === 'MISSING_ASSET'
            ? 'Thiếu tài nguyên'
            : 'Chờ kiểm duyệt';

    db.prepare(
      `UPDATE curriculum_knowledge_items SET display_status = ?, review_status = 'needs_verification', updated_at = ? WHERE knowledge_id = ?`,
    ).run(nextDisplay, now, knowledgeId);

    res.status(201).json({
      ok: true,
      issue: {
        id: issueId,
        knowledgeId,
        issueType,
        description,
        status: 'OPEN',
        reportedByName: actor.display_name,
        createdAt: now,
      },
    });
  });

  // 8. Audit trail for Teacher / Admin
  router.get('/review/audit', requireActiveTeacherOrAdmin(db), (_req: CurriculumAuthedRequest, res: Response) => {
    const rows = db
      .prepare(`SELECT * FROM curriculum_review_actions ORDER BY created_at DESC LIMIT 50`)
      .all() as Array<Record<string, unknown>>;
    res.json({ ok: true, actions: rows });
  });

  return router;
}
