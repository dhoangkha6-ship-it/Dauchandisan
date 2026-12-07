import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest } from './authRoutes.ts';
import { validateCharacterPayload } from './characterSchema.ts';
import type { DbCharacterRow } from './db.ts';
import { generateId } from './security.ts';

export interface SerializedCharacter {
  id: string;
  userId: string;
  displayName: string;
  baseCharacterId: string;
  gender: 'MALE' | 'FEMALE';
  skinToneId: string;
  hairStyleId: string;
  hairColorId: string;
  faceId: string;
  outfitId: string;
  accessoryIds: string[];
  animationProfileId: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export function serializeCharacterRow(row: DbCharacterRow): SerializedCharacter {
  let accessoryIds: string[] = [];
  try {
    const parsed = JSON.parse(row.accessory_ids_json);
    if (Array.isArray(parsed)) {
      accessoryIds = parsed.map(String);
    }
  } catch {
    accessoryIds = [];
  }

  return {
    id: row.id,
    userId: row.user_id,
    displayName: row.display_name,
    baseCharacterId: row.base_character_id,
    gender: row.gender,
    skinToneId: row.skin_tone_id,
    hairStyleId: row.hair_style_id,
    hairColorId: row.hair_color_id,
    faceId: row.face_id,
    outfitId: row.outfit_id,
    accessoryIds,
    animationProfileId: row.animation_profile_id,
    version: Number(row.version ?? 1),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getStudentCharacterByUserId(
  db: DatabaseSync,
  userId: string,
): SerializedCharacter | null {
  const row = db
    .prepare(`SELECT * FROM characters WHERE user_id = ?`)
    .get(userId) as unknown as DbCharacterRow | undefined;
  return row ? serializeCharacterRow(row) : null;
}

export function createCharacterRouter(db: DatabaseSync): Router {
  const router = Router();

  const requireActiveStudent = (req: Request, res: Response) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return null;
    }

    if (auth.context.user.role !== 'STUDENT') {
      res.status(403).json({
        ok: false,
        code: 'STUDENT_ROLE_REQUIRED',
        message: 'Chỉ tài khoản Học sinh mới có thể khởi tạo hoặc tùy chỉnh nhân vật học sinh.',
      });
      return null;
    }

    if (auth.context.user.account_status !== 'ACTIVE') {
      res.status(403).json({
        ok: false,
        code: 'ACCOUNT_NOT_ACTIVE',
        message: 'Tài khoản học sinh hiện chưa ở trạng thái hoạt động.',
      });
      return null;
    }

    return auth.context.user;
  };

  router.get('/me', (req: Request, res: Response) => {
    const user = requireActiveStudent(req, res);
    if (!user) return;

    const character = getStudentCharacterByUserId(db, user.id);
    res.json({
      ok: true,
      character,
      characterCreated: Boolean(character || user.character_created),
    });
  });

  const handleSaveCharacter = (req: Request, res: Response) => {
    const user = requireActiveStudent(req, res);
    if (!user) return;

    const validation = validateCharacterPayload(req.body);
    if (!validation.ok) {
      res.status(400).json({ ok: false, message: validation.message });
      return;
    }

    const payload = validation.value;
    const now = new Date().toISOString();
    const existing = db
      .prepare(`SELECT * FROM characters WHERE user_id = ?`)
      .get(user.id) as unknown as DbCharacterRow | undefined;

    const characterId = existing?.id ?? generateId('CHR');
    const nextVersion = existing ? Number(existing.version ?? 1) + 1 : 1;
    const accessoryJson = JSON.stringify(payload.accessoryIds);

    db.exec('BEGIN IMMEDIATE');
    try {
      if (existing) {
        db.prepare(
          `UPDATE characters
           SET display_name = ?,
               base_character_id = ?,
               gender = ?,
               skin_tone_id = ?,
               hair_style_id = ?,
               hair_color_id = ?,
               face_id = ?,
               outfit_id = ?,
               accessory_ids_json = ?,
               animation_profile_id = ?,
               version = ?,
               updated_at = ?
           WHERE user_id = ?`,
        ).run(
          payload.displayName,
          payload.baseCharacterId,
          payload.gender,
          payload.skinToneId,
          payload.hairStyleId,
          payload.hairColorId,
          payload.faceId,
          payload.outfitId,
          accessoryJson,
          payload.animationProfileId,
          nextVersion,
          now,
          user.id,
        );
      } else {
        db.prepare(
          `INSERT INTO characters
            (id, user_id, display_name, base_character_id, gender, skin_tone_id, hair_style_id, hair_color_id, face_id, outfit_id, accessory_ids_json, animation_profile_id, version, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        ).run(
          characterId,
          user.id,
          payload.displayName,
          payload.baseCharacterId,
          payload.gender,
          payload.skinToneId,
          payload.hairStyleId,
          payload.hairColorId,
          payload.faceId,
          payload.outfitId,
          accessoryJson,
          payload.animationProfileId,
          now,
          now,
        );
      }

      db.prepare(
        `UPDATE users
         SET character_created = 1,
             last_visited_route = COALESCE(last_visited_route, '/student/school'),
             updated_at = ?
         WHERE id = ?`,
      ).run(now, user.id);

      db.prepare(
        `INSERT INTO user_activity (user_id, last_login_at, last_seen_at, last_route, updated_at)
         VALUES (?, NULL, ?, '/student/school', ?)
         ON CONFLICT(user_id) DO UPDATE SET last_seen_at = excluded.last_seen_at, last_route = '/student/school', updated_at = excluded.updated_at`,
      ).run(user.id, now, now);

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const saved = getStudentCharacterByUserId(db, user.id);
    res.status(existing ? 200 : 201).json({
      ok: true,
      message: existing
        ? 'Đã cập nhật cấu hình nhân vật thành công.'
        : 'Đã khởi tạo nhân vật thành công! Sẵn sàng đến FPT School Huế.',
      character: saved,
      nextRoute: '/student/school',
    });
  };

  router.post('/me', handleSaveCharacter);
  router.put('/me', handleSaveCharacter);

  return router;
}
