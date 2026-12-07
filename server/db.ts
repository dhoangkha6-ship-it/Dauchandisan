import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { generateId, hashPassword, isStrongPassword, isValidEmail, normalizeIdentifier } from './security.ts';

export type ServerUserRole = 'STUDENT' | 'TEACHER' | 'SUPER_ADMIN';
export type ServerAccountStatus = 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED' | 'REJECTED';
export type LoginEventType =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'SESSION_EXPIRED'
  | 'ACCOUNT_CREATED'
  | 'ACCOUNT_APPROVED'
  | 'ACCOUNT_SUSPENDED'
  | 'ACCOUNT_REACTIVATED'
  | 'ACCOUNT_REJECTED'
  | 'PASSWORD_RESET_REQUESTED';

export interface DbUserRow {
  id: string;
  login_identifier: string;
  email: string | null;
  display_name: string;
  password_hash: string;
  role: ServerUserRole;
  account_status: ServerAccountStatus;
  organization: string | null;
  class_code: string | null;
  character_created: number;
  school_intro_completed: number;
  passport_received: number;
  last_visited_route: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbSessionRow {
  id: string;
  user_id: string;
  token_hash: string;
  role: ServerUserRole;
  ip_address: string | null;
  user_agent: string | null;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
}

export interface DbCharacterRow {
  id: string;
  user_id: string;
  display_name: string;
  base_character_id: string;
  gender: 'MALE' | 'FEMALE';
  skin_tone_id: string;
  hair_style_id: string;
  hair_color_id: string;
  face_id: string;
  outfit_id: string;
  accessory_ids_json: string;
  animation_profile_id: string;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface DbSchoolProgressRow {
  user_id: string;
  active_scene_id: string;
  current_mission_id: string;
  mission_status: 'NOT_STARTED' | 'IN_PROGRESS' | 'READY_TO_ENTER_LIBRARY' | 'COMPLETED';
  school_intro_started: number;
  teacher_met: number;
  dialogue_completed: number;
  school_intro_completed: number;
  library_unlocked: number;
  last_valid_x: number;
  last_valid_y: number;
  updated_at: string;
}

export interface DbPassportRow {
  passport_id: string;
  user_id: string;
  explorer_code: string;
  status: 'NOT_ISSUED' | 'ISSUING' | 'ISSUED';
  issued_at: string;
  updated_at: string;
  version: number;
}

export interface DbRegionRow {
  id: string;
  code: string;
  name: string;
  display_order: number;
  unlocked_by_default: number;
  created_at: string;
}

export interface DbStampRow {
  id: string;
  region_id: string;
  slot_number: number;
  code: string;
  created_at: string;
}

export interface DbUserStampRow {
  id: string;
  user_id: string;
  passport_id: string;
  stamp_id: string;
  heritage_id: string;
  awarded_at: string;
}

export interface DbLibraryProgressRow {
  user_id: string;
  active_scene_id: string;
  current_mission_id: string;
  mission_status: 'NOT_STARTED' | 'IN_PROGRESS' | 'PASSPORT_ISSUED' | 'COMPLETED';
  library_intro_started: number;
  librarian_met: number;
  dialogue_completed: number;
  passport_received: number;
  rules_reviewed: number;
  library_intro_completed: number;
  world_map_unlocked: number;
  last_valid_x: number;
  last_valid_y: number;
  updated_at: string;
}

export const DEFAULT_SYSTEM_SETTINGS: Record<string, string> = {
  recent_activity_minutes: '5',
  heartbeat_seconds: '60',
  session_ttl_hours: '12',
  max_login_attempts_per_window: '8',
  rate_limit_window_minutes: '15',
  bootstrap_locked: 'false',
};

export function createDatabase(dbPath?: string): DatabaseSync {
  const resolvedPath = dbPath ?? path.resolve(process.cwd(), 'data', 'dau-chan-di-san.sqlite');
  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (resolvedPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  runMigrations(db);
  return db;
}

export function runMigrations(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      login_identifier TEXT NOT NULL UNIQUE COLLATE NOCASE,
      email TEXT UNIQUE COLLATE NOCASE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('STUDENT', 'TEACHER', 'SUPER_ADMIN')),
      account_status TEXT NOT NULL CHECK (account_status IN ('ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED', 'REJECTED')),
      organization TEXT,
      class_code TEXT,
      character_created INTEGER NOT NULL DEFAULT 0,
      school_intro_completed INTEGER NOT NULL DEFAULT 0,
      passport_received INTEGER NOT NULL DEFAULT 0,
      last_visited_route TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
    CREATE INDEX IF NOT EXISTS idx_users_status ON users(account_status);
    CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

    CREATE TABLE IF NOT EXISTS user_roles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('STUDENT', 'TEACHER', 'SUPER_ADMIN')),
      granted_by TEXT,
      granted_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);

    CREATE TABLE IF NOT EXISTS teacher_verifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE,
      work_email TEXT NOT NULL,
      organization TEXT NOT NULL,
      invite_code TEXT,
      status TEXT NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
      reviewed_by TEXT,
      review_note TEXT,
      reviewed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_teacher_verifications_status ON teacher_verifications(status);

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL CHECK (role IN ('STUDENT', 'TEACHER', 'SUPER_ADMIN')),
      ip_address TEXT,
      user_agent TEXT,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS login_events (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      identifier TEXT NOT NULL,
      role TEXT,
      event_type TEXT NOT NULL CHECK (
        event_type IN (
          'LOGIN_SUCCESS',
          'LOGIN_FAILED',
          'LOGOUT',
          'SESSION_EXPIRED',
          'ACCOUNT_CREATED',
          'ACCOUNT_APPROVED',
          'ACCOUNT_SUSPENDED',
          'ACCOUNT_REACTIVATED',
          'ACCOUNT_REJECTED',
          'PASSWORD_RESET_REQUESTED'
        )
      ),
      ip_address TEXT,
      user_agent TEXT,
      error_code TEXT,
      metadata_json TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_login_events_created_at ON login_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_login_events_user_id ON login_events(user_id);
    CREATE INDEX IF NOT EXISTS idx_login_events_type ON login_events(event_type);

    CREATE TABLE IF NOT EXISTS user_activity (
      user_id TEXT PRIMARY KEY,
      last_login_at TEXT,
      last_seen_at TEXT,
      last_route TEXT,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT NOT NULL,
      actor_display_name TEXT NOT NULL,
      action_type TEXT NOT NULL,
      target_user_id TEXT,
      target_identifier TEXT,
      summary TEXT NOT NULL,
      details_json TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE RESTRICT
    );

    CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON admin_audit_logs(created_at);

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_by TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      base_character_id TEXT NOT NULL,
      gender TEXT NOT NULL CHECK (gender IN ('MALE', 'FEMALE')),
      skin_tone_id TEXT NOT NULL,
      hair_style_id TEXT NOT NULL,
      hair_color_id TEXT NOT NULL,
      face_id TEXT NOT NULL,
      outfit_id TEXT NOT NULL,
      accessory_ids_json TEXT NOT NULL DEFAULT '[]',
      animation_profile_id TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_characters_gender ON characters(gender);
    CREATE INDEX IF NOT EXISTS idx_characters_updated_at ON characters(updated_at);

    CREATE TABLE IF NOT EXISTS school_progress (
      user_id TEXT PRIMARY KEY,
      active_scene_id TEXT NOT NULL DEFAULT 'SC-04',
      current_mission_id TEXT NOT NULL DEFAULT 'INTRO-SCHOOL-001',
      mission_status TEXT NOT NULL DEFAULT 'NOT_STARTED' CHECK (
        mission_status IN ('NOT_STARTED', 'IN_PROGRESS', 'READY_TO_ENTER_LIBRARY', 'COMPLETED')
      ),
      school_intro_started INTEGER NOT NULL DEFAULT 0,
      teacher_met INTEGER NOT NULL DEFAULT 0,
      dialogue_completed INTEGER NOT NULL DEFAULT 0,
      school_intro_completed INTEGER NOT NULL DEFAULT 0,
      library_unlocked INTEGER NOT NULL DEFAULT 0,
      last_valid_x REAL NOT NULL DEFAULT 31.0,
      last_valid_y REAL NOT NULL DEFAULT 86.5,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_school_progress_status ON school_progress(mission_status);

    CREATE TABLE IF NOT EXISTS passports (
      passport_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE,
      explorer_code TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'ISSUED' CHECK (status IN ('NOT_ISSUED', 'ISSUING', 'ISSUED')),
      issued_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_passports_issued_at ON passports(issued_at);

    CREATE TABLE IF NOT EXISTS regions (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 1,
      unlocked_by_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stamps (
      id TEXT PRIMARY KEY,
      region_id TEXT NOT NULL,
      slot_number INTEGER NOT NULL,
      code TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      UNIQUE(region_id, slot_number),
      FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_stamps_region ON stamps(region_id, slot_number);

    CREATE TABLE IF NOT EXISTS user_stamps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      passport_id TEXT NOT NULL,
      stamp_id TEXT NOT NULL,
      heritage_id TEXT NOT NULL,
      awarded_at TEXT NOT NULL,
      UNIQUE(user_id, stamp_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (passport_id) REFERENCES passports(passport_id) ON DELETE CASCADE,
      FOREIGN KEY (stamp_id) REFERENCES stamps(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_user_stamps_user ON user_stamps(user_id);

    CREATE TABLE IF NOT EXISTS heritage_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      heritage_id TEXT NOT NULL,
      region_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'NOT_STARTED' CHECK (status IN ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED')),
      completed_stages_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, heritage_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS library_progress (
      user_id TEXT PRIMARY KEY,
      active_scene_id TEXT NOT NULL DEFAULT 'SC-05',
      current_mission_id TEXT NOT NULL DEFAULT 'INTRO-LIBRARY-001',
      mission_status TEXT NOT NULL DEFAULT 'NOT_STARTED' CHECK (
        mission_status IN ('NOT_STARTED', 'IN_PROGRESS', 'PASSPORT_ISSUED', 'COMPLETED')
      ),
      library_intro_started INTEGER NOT NULL DEFAULT 0,
      librarian_met INTEGER NOT NULL DEFAULT 0,
      dialogue_completed INTEGER NOT NULL DEFAULT 0,
      passport_received INTEGER NOT NULL DEFAULT 0,
      rules_reviewed INTEGER NOT NULL DEFAULT 0,
      library_intro_completed INTEGER NOT NULL DEFAULT 0,
      world_map_unlocked INTEGER NOT NULL DEFAULT 0,
      last_valid_x REAL NOT NULL DEFAULT 24.0,
      last_valid_y REAL NOT NULL DEFAULT 82.0,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_library_progress_status ON library_progress(mission_status);

    CREATE TABLE IF NOT EXISTS hue_map_progress (
      user_id TEXT PRIMARY KEY,
      current_station_id TEXT,
      visited_stations_json TEXT NOT NULL DEFAULT '[]',
      in_progress_stations_json TEXT NOT NULL DEFAULT '[]',
      camera_state_json TEXT,
      intro_seen INTEGER NOT NULL DEFAULT 0,
      last_activity_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_hue_map_progress_activity ON hue_map_progress(last_activity_at);

    CREATE TABLE IF NOT EXISTS heritage_quest_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      station_id TEXT NOT NULL,
      quest_id TEXT NOT NULL,
      state TEXT NOT NULL CHECK (
        state IN ('NOT_STARTED', 'AVAILABLE', 'ACCEPTED', 'IN_PROGRESS', 'READY_TO_COMPLETE', 'COMPLETED')
      ),
      objectives_json TEXT NOT NULL DEFAULT '{}',
      accepted_at TEXT,
      completed_at TEXT,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, station_id, quest_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_heritage_quest_user_station ON heritage_quest_progress(user_id, station_id);

    CREATE TABLE IF NOT EXISTS heritage_game_attempts (
      attempt_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      station_id TEXT NOT NULL,
      quest_id TEXT NOT NULL,
      game_id TEXT NOT NULL,
      started_at TEXT NOT NULL,
      finished_at TEXT NOT NULL,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      correct_actions INTEGER NOT NULL DEFAULT 0,
      incorrect_actions INTEGER NOT NULL DEFAULT 0,
      hints_used INTEGER NOT NULL DEFAULT 0,
      score REAL NOT NULL DEFAULT 0,
      maximum_score REAL NOT NULL DEFAULT 100,
      completion_status TEXT NOT NULL CHECK (completion_status IN ('PASSED', 'NEEDS_RETRY', 'CANCELLED')),
      evidence_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_heritage_attempts_user_station ON heritage_game_attempts(user_id, station_id);

    CREATE TABLE IF NOT EXISTS heritage_discoveries (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      station_id TEXT NOT NULL,
      scene_id TEXT NOT NULL,
      object_id TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      source_reference TEXT NOT NULL,
      quest_id TEXT,
      discovered_at TEXT NOT NULL,
      UNIQUE(user_id, station_id, object_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_heritage_discoveries_user_station ON heritage_discoveries(user_id, station_id);

    CREATE TABLE IF NOT EXISTS heritage_reflections (
      reflection_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      station_id TEXT NOT NULL,
      quest_id TEXT,
      impression TEXT NOT NULL,
      question_or_wonder TEXT NOT NULL,
      conservation_action TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_heritage_reflections_user_station ON heritage_reflections(user_id, station_id);
  `);

  const now = new Date().toISOString();
  const insertSetting = db.prepare(
    `INSERT OR IGNORE INTO system_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, ?)`,
  );
  for (const [key, value] of Object.entries(DEFAULT_SYSTEM_SETTINGS)) {
    insertSetting.run(key, value, 'SYSTEM', now);
  }

  // Structural region & 8 empty Hue stamp slots (zero pre-awarded stamps, zero unapproved heritage names)
  db.prepare(
    `INSERT OR IGNORE INTO regions (id, code, name, display_order, unlocked_by_default, created_at)
     VALUES ('REG-HUE', 'VN-HUE', 'Huế', 1, 0, ?)`,
  ).run(now);

  const insertStampSlot = db.prepare(
    `INSERT OR IGNORE INTO stamps (id, region_id, slot_number, code, created_at)
     VALUES (?, 'REG-HUE', ?, ?, ?)`,
  );
  for (let slot = 1; slot <= 8; slot += 1) {
    const padded = String(slot).padStart(2, '0');
    insertStampSlot.run(`STAMP-HUE-${padded}`, slot, `HUE-${padded}`, now);
  }
}

export function getSetting(db: DatabaseSync, key: string): string {
  const row = db.prepare(`SELECT value FROM system_settings WHERE key = ?`).get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? DEFAULT_SYSTEM_SETTINGS[key] ?? '';
}

export function getNumericSetting(db: DatabaseSync, key: string, fallback: number): number {
  const raw = Number(getSetting(db, key));
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

export function setSetting(
  db: DatabaseSync,
  key: string,
  value: string,
  updatedBy: string,
): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO system_settings (key, value, updated_by, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
  ).run(key, value, updatedBy, now);
}

export function countSuperAdmins(db: DatabaseSync, activeOnly = false): number {
  const sql = activeOnly
    ? `SELECT COUNT(*) AS count FROM users WHERE role = 'SUPER_ADMIN' AND account_status = 'ACTIVE'`
    : `SELECT COUNT(*) AS count FROM users WHERE role = 'SUPER_ADMIN'`;
  const row = db.prepare(sql).get() as { count: number } | undefined;
  return Number(row?.count ?? 0);
}

export function isBootstrapLocked(db: DatabaseSync): boolean {
  if (countSuperAdmins(db) > 0) return true;
  return getSetting(db, 'bootstrap_locked') === 'true';
}

export function recordLoginEvent(
  db: DatabaseSync,
  payload: {
    userId?: string | null;
    identifier: string;
    role?: ServerUserRole | null;
    eventType: LoginEventType;
    ipAddress?: string | null;
    userAgent?: string | null;
    errorCode?: string | null;
    metadata?: Record<string, unknown> | null;
    createdAt?: string;
  },
): void {
  const id = generateId('EVT');
  const createdAt = payload.createdAt ?? new Date().toISOString();
  db.prepare(
    `INSERT INTO login_events
      (id, user_id, identifier, role, event_type, ip_address, user_agent, error_code, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    payload.userId ?? null,
    payload.identifier.slice(0, 120),
    payload.role ?? null,
    payload.eventType,
    payload.ipAddress ?? null,
    payload.userAgent ?? null,
    payload.errorCode ?? null,
    payload.metadata ? JSON.stringify(payload.metadata) : null,
    createdAt,
  );
}

export function recordAdminAuditLog(
  db: DatabaseSync,
  payload: {
    actorUserId: string;
    actorDisplayName: string;
    actionType: string;
    targetUserId?: string | null;
    targetIdentifier?: string | null;
    summary: string;
    details?: Record<string, unknown> | null;
    ipAddress?: string | null;
  },
): void {
  const id = generateId('AUD');
  const createdAt = new Date().toISOString();
  db.prepare(
    `INSERT INTO admin_audit_logs
      (id, actor_user_id, actor_display_name, action_type, target_user_id, target_identifier, summary, details_json, ip_address, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    payload.actorUserId,
    payload.actorDisplayName,
    payload.actionType,
    payload.targetUserId ?? null,
    payload.targetIdentifier ?? null,
    payload.summary,
    payload.details ? JSON.stringify(payload.details) : null,
    payload.ipAddress ?? null,
    createdAt,
  );
}

/**
 * Optional environment-driven Owner Super Admin bootstrap.
 * Only executes when BOTH SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD are explicitly provided
 * in server environment variables and no SUPER_ADMIN exists yet. Never hardcodes credentials.
 */
export function bootstrapSuperAdminFromEnv(db: DatabaseSync): boolean {
  const email = (process.env.SUPER_ADMIN_EMAIL ?? '').trim();
  const password = process.env.SUPER_ADMIN_PASSWORD ?? '';
  if (!email || !password) {
    return false;
  }
  if (countSuperAdmins(db) > 0) {
    return false;
  }
  if (!isValidEmail(email) || !isStrongPassword(password, 8)) {
    return false;
  }

  const normalized = normalizeIdentifier(email);
  const displayName =
    (process.env.SUPER_ADMIN_DISPLAY_NAME ?? '').trim() || 'Quản trị viên Dấu chân di sản';
  const now = new Date().toISOString();
  const userId = generateId('ADM');

  db.exec('BEGIN IMMEDIATE');
  try {
    if (countSuperAdmins(db) > 0) {
      db.exec('ROLLBACK');
      return false;
    }

    db.prepare(
      `INSERT INTO users
        (id, login_identifier, email, display_name, password_hash, role, account_status, organization, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'SUPER_ADMIN', 'ACTIVE', ?, ?, ?)`,
    ).run(
      userId,
      normalized,
      normalized,
      displayName,
      hashPassword(password),
      'Ban Quản trị Dấu chân di sản',
      now,
      now,
    );

    db.prepare(
      `INSERT INTO user_roles (id, user_id, role, granted_by, granted_at) VALUES (?, ?, 'SUPER_ADMIN', 'ENV_BOOTSTRAP', ?)`,
    ).run(generateId('ROL'), userId, now);

    db.prepare(
      `INSERT INTO user_activity (user_id, last_login_at, last_seen_at, last_route, updated_at) VALUES (?, NULL, NULL, NULL, ?)`,
    ).run(userId, now);

    setSetting(db, 'bootstrap_locked', 'true', userId);

    recordLoginEvent(db, {
      userId,
      identifier: normalized,
      role: 'SUPER_ADMIN',
      eventType: 'ACCOUNT_CREATED',
      metadata: { source: 'ENV_BOOTSTRAP' },
      createdAt: now,
    });

    recordAdminAuditLog(db, {
      actorUserId: userId,
      actorDisplayName: displayName,
      actionType: 'SUPER_ADMIN_BOOTSTRAPPED',
      targetUserId: userId,
      targetIdentifier: normalized,
      summary: 'Khởi tạo tài khoản Super Admin từ biến môi trường an toàn và khóa cơ chế bootstrap.',
    });

    db.exec('COMMIT');
    return true;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
