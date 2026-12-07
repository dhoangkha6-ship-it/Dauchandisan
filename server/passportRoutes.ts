import crypto from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import { getStudentCharacterByUserId, type SerializedCharacter } from './characterRoutes.ts';
import type { DbLibraryProgressRow, DbPassportRow, DbRegionRow, DbSchoolProgressRow } from './db.ts';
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
    res.status(alreadyIssued ? 200 : 201).json({
      ok: true,
      alreadyIssued,
      message: alreadyIssued
        ? 'Hộ chiếu Di sản của em đã được cấp trước đó.'
        : 'Cấp Hộ chiếu Di sản thành công! Hành trình khám phá chính thức bắt đầu.',
      ...bundle,
    });
  });

  return router;
}
