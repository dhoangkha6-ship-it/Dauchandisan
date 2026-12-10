import crypto from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import { getStudentCharacterByUserId, type SerializedCharacter } from './characterRoutes.ts';
import type { DbLibraryProgressRow, DbPassportRow, DbRegionRow, DbSchoolProgressRow } from './db.ts';
import { grantEconomyReward } from './economyService.ts';
import { generateId } from './security.ts';

interface PassportAuthedRequest extends Request {
  studentContext?: AuthContext;
}

export interface SerializedPassport {
  passportId: string;
  userId: string;
  explorerCode: string;
  status: 'NOT_ISSUED' | 'ISSUING' | 'ISSUED';
  issuedAt: string;
  updatedAt: string;
  version: number;
}

export interface SerializedPassportRegion {
  id: string;
  code: string;
  name: string;
  displayOrder: number;
  unlocked: boolean;
  completedCount: number;
  totalSlots: number;
}

export interface SerializedPassportStampSlot {
  stampId: string;
  regionId: string;
  regionCode: string;
  slotNumber: number;
  slotCode: string;
  earned: boolean;
  awardedAt: string | null;
}

export interface SerializedPassportBundle {
  status: 'NOT_ISSUED' | 'ISSUING' | 'ISSUED';
  passport: SerializedPassport | null;
  character: SerializedCharacter | null;
  explorerDisplayName: string;
  regions: SerializedPassportRegion[];
  stampSlots: SerializedPassportStampSlot[];
  earnedStamps: Array<{
    id: string;
    stampId: string;
    heritageId: string;
    awardedAt: string;
  }>;
  summary: {
    unlockedRegionsCount: number;
    completedJourneysCount: number;
    earnedStampsCount: number;
    totalSlotsCount: number;
  };
  worldMapUnlocked: boolean;
  libraryIntroCompleted: boolean;
}

const EXPLORER_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateExplorerCode(): string {
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += EXPLORER_CODE_ALPHABET[bytes[i] % EXPLORER_CODE_ALPHABET.length];
  }
  return `DCDS-HUE-${suffix}`;
}

export function serializePassportRow(row: DbPassportRow): SerializedPassport {
  return {
    passportId: row.passport_id,
    userId: row.user_id,
    explorerCode: row.explorer_code,
    status: row.status,
    issuedAt: row.issued_at,
    updatedAt: row.updated_at,
    version: Number(row.version ?? 1),
  };
}

export function getStudentPassportSummary(
  db: DatabaseSync,
  userId: string,
): SerializedPassport | null {
  const row = db
    .prepare(`SELECT * FROM passports WHERE user_id = ?`)
    .get(userId) as DbPassportRow | undefined;
  return row ? serializePassportRow(row) : null;
}

export function getStudentPassportBundle(
  db: DatabaseSync,
  userId: string,
): SerializedPassportBundle {
  const passportRow = db
    .prepare(`SELECT * FROM passports WHERE user_id = ?`)
    .get(userId) as DbPassportRow | undefined;

  const userRow = db
    .prepare(`SELECT display_name FROM users WHERE id = ?`)
    .get(userId) as { display_name: string } | undefined;

  const character = getStudentCharacterByUserId(db, userId);

  const libRow = db
    .prepare(`SELECT * FROM library_progress WHERE user_id = ?`)
    .get(userId) as DbLibraryProgressRow | undefined;

  const worldMapUnlocked = Boolean(passportRow && libRow?.world_map_unlocked);
  const libraryIntroCompleted = Boolean(passportRow && libRow?.library_intro_completed);

  const regionRows = db
    .prepare(`SELECT * FROM regions ORDER BY display_order ASC`)
    .all() as unknown as DbRegionRow[];

  const slotRows = db
    .prepare(
      `SELECT
         s.id AS stamp_id,
         s.region_id,
         r.code AS region_code,
         s.slot_number,
         s.code AS slot_code,
         us.id AS user_stamp_id,
         us.heritage_id,
         us.awarded_at
       FROM stamps s
       INNER JOIN regions r ON r.id = s.region_id
       LEFT JOIN user_stamps us ON us.stamp_id = s.id AND us.user_id = ?
       ORDER BY r.display_order ASC, s.slot_number ASC`,
    )
    .all(userId) as Array<{
    stamp_id: string;
    region_id: string;
    region_code: string;
    slot_number: number;
    slot_code: string;
    user_stamp_id: string | null;
    heritage_id: string | null;
    awarded_at: string | null;
  }>;

  const stampSlots: SerializedPassportStampSlot[] = slotRows.map((slot) => ({
    stampId: slot.stamp_id,
    regionId: slot.region_id,
    regionCode: slot.region_code,
    slotNumber: Number(slot.slot_number),
    slotCode: slot.slot_code,
    earned: Boolean(slot.user_stamp_id),
    awardedAt: slot.awarded_at,
  }));

  const earnedStamps = slotRows
    .filter((slot) => Boolean(slot.user_stamp_id && slot.awarded_at && slot.heritage_id))
    .map((slot) => ({
      id: slot.user_stamp_id!,
      stampId: slot.stamp_id,
      heritageId: slot.heritage_id!,
      awardedAt: slot.awarded_at!,
    }));

  const completedJourneysRow = db
    .prepare(
      `SELECT COUNT(*) AS count FROM heritage_progress WHERE user_id = ? AND status = 'COMPLETED'`,
    )
    .get(userId) as { count: number } | undefined;

  const regions: SerializedPassportRegion[] = regionRows.map((region) => {
    const regionSlots = stampSlots.filter((s) => s.regionId === region.id);
    const earnedInRegion = regionSlots.filter((s) => s.earned).length;
    // Region unlocks only when student has unlocked World Map (Phase 06 completion) or default unlocked
    const unlocked = Boolean(region.unlocked_by_default) || (worldMapUnlocked && region.code === 'VN-HUE');
    return {
      id: region.id,
      code: region.code,
      name: region.name,
      displayOrder: Number(region.display_order),
      unlocked,
      completedCount: earnedInRegion,
      totalSlots: regionSlots.length,
    };
  });

  const unlockedRegionsCount = regions.filter((r) => r.unlocked).length;

  return {
    status: passportRow ? passportRow.status : 'NOT_ISSUED',
    passport: passportRow ? serializePassportRow(passportRow) : null,
    character,
    explorerDisplayName: character?.displayName || userRow?.display_name || 'Nhà khám phá trẻ',
    regions,
    stampSlots,
    earnedStamps,
    summary: {
      unlockedRegionsCount,
      completedJourneysCount: Number(completedJourneysRow?.count ?? 0),
      earnedStampsCount: earnedStamps.length,
      totalSlotsCount: stampSlots.length,
    },
    worldMapUnlocked,
    libraryIntroCompleted,
  };
}

/**
 * Phase 06 Heritage Passport Router (`/api/passport/*`).
 * Enforces strict STUDENT ACTIVE RBAC, user ownership isolation,
 * server-side eligibility checks, idempotent BEGIN IMMEDIATE issuance,
 * and NEVER awards heritage stamps on issuance (strict Phase 06 boundary).
 */
export function createPassportRouter(db: DatabaseSync): Router {
  const router = Router();

  const requireActiveStudent = (req: PassportAuthedRequest, res: Response, next: NextFunction) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({
        ok: false,
        code: auth.code,
        message: auth.message,
      });
      return;
    }

    if (auth.context.user.role !== 'STUDENT' || auth.context.user.account_status !== 'ACTIVE') {
      res.status(403).json({
        ok: false,
        code: 'STUDENT_ROLE_REQUIRED',
        message: 'Chỉ tài khoản Học sinh đang hoạt động mới có quyền truy cập và nhận Hộ chiếu Di sản.',
      });
      return;
    }

    req.studentContext = auth.context;
    next();
  };

  router.use(requireActiveStudent);

  router.get('/me', (req: PassportAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;
    const bundle = getStudentPassportBundle(db, user.id);
    res.json({
      ok: true,
      ...bundle,
    });
  });

  router.post('/issue', (req: PassportAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;

    // 1. Check character existence (required eligibility)
    const character = getStudentCharacterByUserId(db, user.id);
    if (!character && !user.character_created) {
      res.status(400).json({
        ok: false,
        code: 'CHARACTER_REQUIRED',
        message: 'Em cần tạo nhân vật trước khi nhận Hộ chiếu Di sản.',
      });
      return;
    }

    // 2. Check library/school eligibility (must have entered library or unlocked library in school)
    const schoolRow = db
      .prepare(`SELECT * FROM school_progress WHERE user_id = ?`)
      .get(user.id) as DbSchoolProgressRow | undefined;
    const libRow = db
      .prepare(`SELECT * FROM library_progress WHERE user_id = ?`)
      .get(user.id) as DbLibraryProgressRow | undefined;

    const existingBeforeTx = db
      .prepare(`SELECT * FROM passports WHERE user_id = ?`)
      .get(user.id) as DbPassportRow | undefined;

    if (existingBeforeTx) {
      const bundle = getStudentPassportBundle(db, user.id);
      res.status(200).json({
        ok: true,
        alreadyIssued: true,
        message: 'Hộ chiếu Di sản của em đã được cấp trước đó.',
        ...bundle,
      });
      return;
    }

    const isEligible = Boolean(
      libRow?.library_intro_started ||
        libRow?.librarian_met ||
        schoolRow?.library_unlocked,
    );

    if (!isEligible) {
      res.status(400).json({
        ok: false,
        code: 'LIBRARY_ELIGIBILITY_REQUIRED',
        message: 'Em cần đến Thư viện và gặp Quản thủ thư viện trước khi nhận Hộ chiếu Di sản.',
      });
      return;
    }

    // 3. Atomic idempotent issuance under BEGIN IMMEDIATE transaction + UNIQUE(user_id)
    const now = new Date().toISOString();
    let alreadyIssued = false;

    db.exec('BEGIN IMMEDIATE');
    try {
      const existingInTx = db
        .prepare(`SELECT * FROM passports WHERE user_id = ?`)
        .get(user.id) as DbPassportRow | undefined;

      if (existingInTx) {
        alreadyIssued = true;
      } else {
        const passportId = generateId('PSP');
        let explorerCode = generateExplorerCode();
        // Ensure unique explorerCode (collision guard)
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const dup = db
            .prepare(`SELECT passport_id FROM passports WHERE explorer_code = ?`)
            .get(explorerCode) as { passport_id: string } | undefined;
          if (!dup) break;
          explorerCode = generateExplorerCode();
        }

        db.prepare(
          `INSERT INTO passports (passport_id, user_id, explorer_code, status, issued_at, updated_at, version)
           VALUES (?, ?, ?, 'ISSUED', ?, ?, 1)`,
        ).run(passportId, user.id, explorerCode, now, now);

        db.prepare(
          `UPDATE users SET passport_received = 1, updated_at = ? WHERE id = ?`,
        ).run(now, user.id);

        db.prepare(
          `INSERT INTO library_progress (
             user_id, active_scene_id, current_mission_id, mission_status,
             library_intro_started, librarian_met, dialogue_completed,
             passport_received, rules_reviewed, library_intro_completed,
             world_map_unlocked, last_valid_x, last_valid_y, updated_at
           ) VALUES (?, 'SC-05', 'INTRO-LIBRARY-001', 'PASSPORT_ISSUED', 1, 1, 0, 1, 0, 0, 0, 56.0, 74.0, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             library_intro_started = 1,
             librarian_met = 1,
             passport_received = 1,
             mission_status = CASE
               WHEN library_progress.library_intro_completed = 1 THEN 'COMPLETED'
               ELSE 'PASSPORT_ISSUED'
             END,
             updated_at = excluded.updated_at`,
        ).run(user.id, now);
      }

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      // Handle rare race where unique constraint triggers cleanly
      const raceExisting = db
        .prepare(`SELECT * FROM passports WHERE user_id = ?`)
        .get(user.id) as DbPassportRow | undefined;
      if (raceExisting) {
        alreadyIssued = true;
      } else {
        throw err;
      }
    }

    const bundle = getStudentPassportBundle(db, user.id);
    if (!alreadyIssued) {
      try {
        grantEconomyReward(db, {
          userId: user.id,
          txId: `passport_first_${user.id}`,
          eventType: 'PASSPORT_FIRST_CLAIM',
          metadata: { passportId: bundle.passport?.passportId ?? null },
        });
      } catch {
        // Non-blocking fallback if wallet table not yet initialized
      }
    }

    res.status(alreadyIssued ? 200 : 201).json({
      ok: true,
      alreadyIssued,
      message: alreadyIssued
        ? 'Hộ chiếu Di sản của em đã được cấp trước đó.'
        : 'Cấp Hộ chiếu Di sản thành công! Hành trình khám phá chính thức bắt đầu.',
      ...bundle,
    });
  });

  // Phase 14–18: Save student creative learning artifacts (paintings, cultural cards, charts, city plans, 5K reflections)
  router.post('/artifacts', (req: PassportAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;
    const body = (req.body ?? {}) as {
      stationId?: unknown;
      missionId?: unknown;
      gradeLevel?: unknown;
      artifactType?: unknown;
      title?: unknown;
      payload?: unknown;
      reviewStatus?: unknown;
    };
    const stationId = typeof body.stationId === 'string' ? body.stationId.trim().slice(0, 24) : '';
    const missionId = typeof body.missionId === 'string' ? body.missionId.trim().slice(0, 32) : '';
    const gradeLevel = typeof body.gradeLevel === 'string' ? body.gradeLevel.trim().slice(0, 16) : 'GRADE_7';
    const artifactType = typeof body.artifactType === 'string' ? body.artifactType.trim().slice(0, 40) : 'OPEN_REFLECTION';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : missionId;
    const reviewStatus = body.reviewStatus === 'AUTO_PASSED' ? 'AUTO_PASSED' : 'PENDING_REVIEW';

    if (!stationId || !missionId) {
      res.status(400).json({ ok: false, message: 'Thiếu mã trạm hoặc mã nhiệm vụ.' });
      return;
    }

    const now = new Date().toISOString();
    const id = generateId('ART');
    db.prepare(
      `INSERT INTO student_learning_artifacts
       (id, user_id, station_id, mission_id, grade_level, artifact_type, title, payload_json, review_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      user.id,
      stationId,
      missionId,
      gradeLevel,
      artifactType,
      title,
      JSON.stringify(body.payload ?? {}),
      reviewStatus,
      now,
      now,
    );

    res.status(201).json({ ok: true, artifactId: id, createdAt: now });
  });

  // Phase 18: Grand Journey Summary, Achievements & Digital Learning Portfolio
  router.get('/journey-summary', (req: PassportAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;
    const bundle = getStudentPassportBundle(db, user.id);

    const artifactRows = db
      .prepare(
        `SELECT * FROM student_learning_artifacts WHERE user_id = ? ORDER BY created_at DESC LIMIT 60`,
      )
      .all(user.id) as Array<Record<string, unknown>>;

    const certRow = db
      .prepare(`SELECT * FROM journey_certificates WHERE user_id = ?`)
      .get(user.id) as Record<string, unknown> | undefined;

    const earnedCount = bundle.summary.earnedStampsCount;
    const certificateEligible = bundle.status === 'ISSUED' && earnedCount >= 8;

    const STAMP_TITLES: Record<string, string> = {
      'STAMP-HUE-01': 'Nhà khảo cổ nhí',
      'STAMP-HUE-02': 'Người kể chuyện lịch sử',
      'STAMP-HUE-03': 'Người giải mã Hoàng thành',
      'STAMP-HUE-04': 'Người gìn giữ ký ức Huế',
      'STAMP-HUE-05': 'Nghệ nhân nhí',
      'STAMP-HUE-06': 'Sứ giả văn hóa',
      'STAMP-HUE-07': 'Nhà thám hiểm xanh',
      'STAMP-HUE-08': 'Công dân di sản',
    };

    const earnedStampIds = new Set(bundle.earnedStamps.map((s) => s.stampId));
    const achievements = [
      {
        id: 'ACH_EXPLORER',
        title: 'Nhà khám phá di sản',
        unlocked: bundle.status === 'ISSUED',
        condition: 'Nhận Hộ chiếu Di sản tại Thư viện FPT School Huế',
      },
      ...Object.entries(STAMP_TITLES).map(([stampId, title]) => ({
        id: `ACH_${stampId}`,
        title,
        unlocked: earnedStampIds.has(stampId),
        condition: `Hoàn thành tuyến nhiệm vụ và khắc dấu ${stampId}`,
      })),
    ];

    res.json({
      ok: true,
      passport: bundle.passport,
      explorerDisplayName: bundle.explorerDisplayName,
      stampSlots: bundle.stampSlots,
      summary: bundle.summary,
      certificateEligible,
      certificate: certRow
        ? {
            certificateCode: String(certRow.certificate_code),
            displayName: String(certRow.display_name),
            stampsCount: Number(certRow.stamps_count),
            issuedAt: String(certRow.issued_at),
          }
        : null,
      achievements,
      artifacts: artifactRows.map((a) => ({
        id: String(a.id),
        stationId: String(a.station_id),
        missionId: String(a.mission_id),
        gradeLevel: String(a.grade_level),
        artifactType: String(a.artifact_type),
        title: String(a.title),
        payload: JSON.parse(String(a.payload_json || '{}')),
        reviewStatus: String(a.review_status),
        rubricScore: a.rubric_score !== null ? Number(a.rubric_score) : null,
        teacherFeedback: a.teacher_feedback ? String(a.teacher_feedback) : null,
        createdAt: String(a.created_at),
      })),
    });
  });

  // Phase 18: Server-Authoritative Heritage Completion Certificate Issuance (Idempotent, NEVER client-trusted)
  router.post('/certificate', (req: PassportAuthedRequest, res: Response) => {
    const user = req.studentContext!.user;
    const bundle = getStudentPassportBundle(db, user.id);

    if (bundle.status !== 'ISSUED' || !bundle.passport) {
      res.status(409).json({
        ok: false,
        code: 'PASSPORT_REQUIRED',
        message: 'Cần có Hộ chiếu Di sản hợp lệ trước khi xét cấp Chứng nhận.',
      });
      return;
    }

    if (bundle.summary.earnedStampsCount < 8) {
      res.status(409).json({
        ok: false,
        code: 'INCOMPLETE_JOURNEY',
        message: `Chưa đủ điều kiện cấp Chứng nhận (hiện đạt ${bundle.summary.earnedStampsCount}/8 con dấu hợp lệ).`,
      });
      return;
    }

    const existing = db
      .prepare(`SELECT * FROM journey_certificates WHERE user_id = ?`)
      .get(user.id) as Record<string, unknown> | undefined;

    if (existing) {
      res.status(200).json({
        ok: true,
        alreadyIssued: true,
        certificate: {
          certificateCode: String(existing.certificate_code),
          displayName: String(existing.display_name),
          stampsCount: Number(existing.stamps_count),
          issuedAt: String(existing.issued_at),
        },
      });
      return;
    }

    const now = new Date().toISOString();
    const certId = generateId('CRT');
    const code = `DCDS-HUE-${now.slice(0, 4)}-${certId.slice(-6).toUpperCase()}`;
    db.prepare(
      `INSERT INTO journey_certificates (id, user_id, passport_id, certificate_code, display_name, stamps_count, issued_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(certId, user.id, bundle.passport.passportId, code, bundle.explorerDisplayName, bundle.summary.earnedStampsCount, now);

    res.status(201).json({
      ok: true,
      alreadyIssued: false,
      certificate: {
        certificateCode: code,
        displayName: bundle.explorerDisplayName,
        stampsCount: bundle.summary.earnedStampsCount,
        issuedAt: now,
      },
    });
  });

  return router;
}
