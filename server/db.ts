import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { generateId, hashPassword, isStrongPassword, isValidEmail, normalizeIdentifier } from './security.ts';
import { runV9Migrations } from './v9Schema.ts';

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
  | 'PASSWORD_RESET_REQUESTED'
  | 'PASSWORD_RESET_COMPLETED'
  | 'ACCESS_ACTIVATED';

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
  registration_access_policy: 'OPEN',
  login_access_mode: 'ONE_TIME_ACTIVATION',
  teacher_code_required: 'false',
  teacher_approval_required: 'true',
  leaderboard_enabled: 'true',
  email_sender_name: 'Dấu chân di sản',
};

export function createDatabase(dbPath?: string): DatabaseSync {
  const resolvedPath = dbPath ?? path.resolve(process.cwd(), 'data', 'dau-chan-di-san.sqlite');
  const isDefaultLiveDb = !dbPath;
  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (resolvedPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  runMigrations(db, { enforceAccessCodeDefault: isDefaultLiveDb });
  return db;
}

export function runMigrations(
  db: DatabaseSync,
  options: { enforceAccessCodeDefault?: boolean } = {},
): void {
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

    CREATE TABLE IF NOT EXISTS teacher_classes (
      class_id TEXT PRIMARY KEY,
      teacher_user_id TEXT NOT NULL,
      class_name TEXT NOT NULL,
      grade_band TEXT NOT NULL CHECK (grade_band IN ('GRADE_6', 'GRADE_7', 'GRADE_8')),
      join_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      school_year TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (teacher_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_teacher_classes_teacher ON teacher_classes(teacher_user_id);

    CREATE TABLE IF NOT EXISTS class_assignments (
      assignment_id TEXT PRIMARY KEY,
      class_id TEXT NOT NULL,
      teacher_user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      station_ids_json TEXT NOT NULL,
      grade_band TEXT NOT NULL CHECK (grade_band IN ('GRADE_6', 'GRADE_7', 'GRADE_8')),
      due_date TEXT,
      instructions TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ARCHIVED')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (class_id) REFERENCES teacher_classes(class_id) ON DELETE CASCADE,
      FOREIGN KEY (teacher_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_class_assignments_class ON class_assignments(class_id);

    CREATE TABLE IF NOT EXISTS teacher_rubric_reviews (
      review_id TEXT PRIMARY KEY,
      reflection_id TEXT NOT NULL UNIQUE,
      teacher_user_id TEXT NOT NULL,
      rubric_score INTEGER NOT NULL CHECK (rubric_score IN (0, 1, 2)),
      feedback_note TEXT NOT NULL DEFAULT '',
      review_status TEXT NOT NULL CHECK (review_status IN ('REVIEWED', 'NEEDS_REVISION')),
      reviewed_at TEXT NOT NULL,
      FOREIGN KEY (reflection_id) REFERENCES heritage_reflections(reflection_id) ON DELETE CASCADE,
      FOREIGN KEY (teacher_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_teacher_rubric_reviews_reflection ON teacher_rubric_reviews(reflection_id);

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      requested_ip TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_password_reset_user ON password_reset_tokens(user_id);
    CREATE INDEX IF NOT EXISTS idx_password_reset_expires ON password_reset_tokens(expires_at);

    CREATE TABLE IF NOT EXISTS email_delivery_logs (
      id TEXT PRIMARY KEY,
      recipient_masked TEXT NOT NULL,
      email_type TEXT NOT NULL,
      subject TEXT NOT NULL,
      provider TEXT NOT NULL,
      delivery_status TEXT NOT NULL CHECK (delivery_status IN ('QUEUED', 'ACCEPTED', 'FAILED', 'NOT_CONFIGURED')),
      provider_message_id TEXT,
      error_message TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_email_logs_created ON email_delivery_logs(created_at);

    CREATE TABLE IF NOT EXISTS access_codes (
      id TEXT PRIMARY KEY,
      code_hash TEXT NOT NULL UNIQUE,
      masked_code TEXT NOT NULL,
      label TEXT NOT NULL,
      code_type TEXT NOT NULL CHECK (code_type IN ('PERSONAL', 'CLASSROOM', 'TEACHER', 'DEMO', 'SESSION')),
      target_role TEXT NOT NULL CHECK (target_role IN ('STUDENT', 'TEACHER')),
      class_id TEXT,
      allowed_emails_json TEXT NOT NULL DEFAULT '[]',
      max_uses INTEGER NOT NULL DEFAULT 1,
      used_count INTEGER NOT NULL DEFAULT 0,
      starts_at TEXT,
      registration_expires_at TEXT,
      access_duration_days INTEGER,
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT', 'ACTIVE', 'EXHAUSTED', 'EXPIRED', 'LOCKED', 'REVOKED')),
      notes TEXT NOT NULL DEFAULT '',
      created_by TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_access_codes_status ON access_codes(status);
    CREATE INDEX IF NOT EXISTS idx_access_codes_role ON access_codes(target_role);

    CREATE TABLE IF NOT EXISTS access_code_redemptions (
      id TEXT PRIMARY KEY,
      access_code_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      redeemed_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REVOKED')),
      UNIQUE(access_code_id, user_id),
      FOREIGN KEY (access_code_id) REFERENCES access_codes(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_redemptions_code ON access_code_redemptions(access_code_id);
    CREATE INDEX IF NOT EXISTS idx_redemptions_user ON access_code_redemptions(user_id);

    CREATE TABLE IF NOT EXISTS user_access_grants (
      user_id TEXT PRIMARY KEY,
      access_status TEXT NOT NULL CHECK (access_status IN ('GRANTED', 'UNACTIVATED', 'EXPIRED', 'LOCKED', 'REVOKED')),
      source_type TEXT NOT NULL CHECK (source_type IN ('ACCESS_CODE', 'ADMIN_DIRECT', 'LEGACY_MIGRATED', 'OPEN_REGISTRATION')),
      source_code_id TEXT,
      granted_by TEXT,
      granted_at TEXT,
      expires_at TEXT,
      revoked_at TEXT,
      revoke_reason TEXT,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_access_grants_status ON user_access_grants(access_status);

    CREATE TABLE IF NOT EXISTS question_bank (
      id TEXT PRIMARY KEY,
      teacher_user_id TEXT NOT NULL,
      station_id TEXT NOT NULL,
      grade_band TEXT NOT NULL CHECK (grade_band IN ('GRADE_6', 'GRADE_7', 'GRADE_8')),
      topic TEXT NOT NULL,
      question_type TEXT NOT NULL CHECK (question_type IN ('MCQ', 'TRUE_FALSE', 'MATCHING', 'ORDERING', 'FILL_BLANK', 'SOURCE_ANALYSIS', 'ESSAY')),
      cognitive_level TEXT NOT NULL CHECK (cognitive_level IN ('REMEMBER', 'UNDERSTAND', 'APPLY')),
      prompt TEXT NOT NULL,
      options_json TEXT NOT NULL DEFAULT '[]',
      answer_key TEXT NOT NULL DEFAULT '',
      explanation TEXT NOT NULL DEFAULT '',
      source_reference TEXT NOT NULL DEFAULT '',
      ai_generated INTEGER NOT NULL DEFAULT 0,
      publish_status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (publish_status IN ('DRAFT', 'APPROVED')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (teacher_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_question_bank_teacher ON question_bank(teacher_user_id);
    CREATE INDEX IF NOT EXISTS idx_question_bank_station ON question_bank(station_id);

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      link_route TEXT,
      dedupe_key TEXT UNIQUE,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);

    CREATE TABLE IF NOT EXISTS ai_usage_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      feature_type TEXT NOT NULL,
      prompt_summary TEXT NOT NULL,
      provider TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_ai_usage_created ON ai_usage_logs(created_at);
  `);

  const now = new Date().toISOString();
  const insertSetting = db.prepare(
    `INSERT OR IGNORE INTO system_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, ?)`,
  );
  for (const [key, value] of Object.entries(DEFAULT_SYSTEM_SETTINGS)) {
    const resolvedVal =
      key === 'registration_access_policy' && options.enforceAccessCodeDefault
        ? 'ACCESS_CODE_REQUIRED'
        : value;
    insertSetting.run(key, resolvedVal, 'SYSTEM', now);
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

  // Curriculum Content Foundation V1.0 — Non-destructive knowledge review & audit tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS curriculum_knowledge_items (
      knowledge_id TEXT PRIMARY KEY,
      source_id TEXT NOT NULL,
      grade_level TEXT NOT NULL CHECK (grade_level IN ('GRADE_6', 'GRADE_7', 'GRADE_8')),
      topic TEXT NOT NULL,
      lesson_title TEXT NOT NULL,
      section_title TEXT NOT NULL,
      printed_page TEXT NOT NULL,
      pdf_page TEXT NOT NULL,
      category TEXT NOT NULL,
      content_summary TEXT NOT NULL,
      key_facts_json TEXT NOT NULL,
      related_station_ids_json TEXT NOT NULL,
      related_mission_ids_json TEXT NOT NULL,
      source_evidence_json TEXT NOT NULL,
      review_status TEXT NOT NULL CHECK (review_status IN ('extracted', 'needs_verification', 'draft', 'approved', 'published')),
      display_status TEXT NOT NULL CHECK (display_status IN ('Đã kiểm chứng', 'Chờ kiểm duyệt', 'Có mâu thuẫn', 'Thiếu nguồn', 'Thiếu tài nguyên', 'Đã xuất bản')),
      source_verified INTEGER NOT NULL DEFAULT 1,
      teacher_approved INTEGER NOT NULL DEFAULT 0,
      questions_approved INTEGER NOT NULL DEFAULT 0,
      npc_dialogue_approved INTEGER NOT NULL DEFAULT 0,
      materials_approved INTEGER NOT NULL DEFAULT 0,
      rubric_approved INTEGER NOT NULL DEFAULT 0,
      review_notes TEXT,
      reviewed_by TEXT,
      reviewed_at TEXT,
      version TEXT NOT NULL DEFAULT '1.0.0',
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_curriculum_knowledge_grade ON curriculum_knowledge_items(grade_level);
    CREATE INDEX IF NOT EXISTS idx_curriculum_knowledge_status ON curriculum_knowledge_items(review_status);

    CREATE TABLE IF NOT EXISTS curriculum_review_actions (
      id TEXT PRIMARY KEY,
      knowledge_id TEXT NOT NULL,
      actor_user_id TEXT NOT NULL,
      actor_display_name TEXT NOT NULL,
      action_type TEXT NOT NULL,
      previous_status TEXT,
      next_status TEXT,
      note TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (knowledge_id) REFERENCES curriculum_knowledge_items(knowledge_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_curriculum_review_actions_kid ON curriculum_review_actions(knowledge_id);

    CREATE TABLE IF NOT EXISTS curriculum_issue_reports (
      id TEXT PRIMARY KEY,
      knowledge_id TEXT NOT NULL,
      source_id TEXT NOT NULL,
      printed_page TEXT NOT NULL,
      issue_type TEXT NOT NULL CHECK (issue_type IN ('ERROR_REPORT', 'CONFLICT', 'MISSING_SOURCE', 'MISSING_ASSET', 'UPDATE_PROPOSAL')),
      description TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('OPEN', 'RESOLVED')) DEFAULT 'OPEN',
      reported_by_user_id TEXT NOT NULL,
      reported_by_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (knowledge_id) REFERENCES curriculum_knowledge_items(knowledge_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_curriculum_issue_reports_kid ON curriculum_issue_reports(knowledge_id);

    CREATE TABLE IF NOT EXISTS student_learning_artifacts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      station_id TEXT NOT NULL,
      mission_id TEXT NOT NULL,
      grade_level TEXT NOT NULL,
      artifact_type TEXT NOT NULL,
      title TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      review_status TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
      rubric_score INTEGER,
      teacher_feedback TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_student_artifacts_user ON student_learning_artifacts(user_id);
    CREATE INDEX IF NOT EXISTS idx_student_artifacts_station ON student_learning_artifacts(station_id);

    CREATE TABLE IF NOT EXISTS journey_certificates (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE,
      passport_id TEXT NOT NULL,
      certificate_code TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      stamps_count INTEGER NOT NULL,
      issued_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  runV9Migrations(db);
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