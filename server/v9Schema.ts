import type { DatabaseSync } from 'node:sqlite';

/**
 * Master Prompt V9.0 — Additive SQLite Schema Migration.
 * Strictly non-destructive (`CREATE TABLE IF NOT EXISTS`). Never resets users, passports,
 * stamps, heritage progress, or existing classes.
 */
export function runV9Migrations(db: DatabaseSync): void {
  db.exec(`
    /* ===== BATCH B: SCHOOL CLASSES, STUDENT MEMBERSHIPS & GRADE ENRICHMENT ===== */
    CREATE TABLE IF NOT EXISTS school_classes (
      id TEXT PRIMARY KEY,
      school_id TEXT NOT NULL DEFAULT 'FPT-SCHOOL-HUE',
      class_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      class_name TEXT NOT NULL,
      grade_level INTEGER NOT NULL CHECK (grade_level IN (6, 7, 8)),
      academic_year TEXT NOT NULL DEFAULT '2026-2027',
      teacher_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      chat_enabled INTEGER NOT NULL DEFAULT 1,
      quick_reply_only INTEGER NOT NULL DEFAULT 0,
      leaderboard_visible INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS student_class_memberships (
      student_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      school_id TEXT NOT NULL DEFAULT 'FPT-SCHOOL-HUE',
      class_id TEXT NOT NULL REFERENCES school_classes(id) ON DELETE CASCADE,
      grade_level INTEGER NOT NULL CHECK (grade_level IN (6, 7, 8)),
      academic_year TEXT NOT NULL DEFAULT '2026-2027',
      membership_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (membership_status IN ('ACTIVE', 'PENDING', 'INACTIVE')),
      selected_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS mission_enrichment_grants (
      id TEXT PRIMARY KEY,
      class_id TEXT NOT NULL REFERENCES school_classes(id) ON DELETE CASCADE,
      mission_id TEXT NOT NULL,
      granted_by_teacher_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(class_id, mission_id)
    );

    /* ===== BATCH C: FRIENDS, COMPANION GROUPS, MODERATED CHAT & SAFETY ===== */
    CREATE TABLE IF NOT EXISTS friendships (
      id TEXT PRIMARY KEY,
      requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      addressee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED', 'BLOCKED')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(requester_id, addressee_id)
    );
    CREATE INDEX IF NOT EXISTS idx_friendships_addressee ON friendships(addressee_id, status);

    CREATE TABLE IF NOT EXISTS companion_groups (
      id TEXT PRIMARY KEY,
      leader_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      school_id TEXT NOT NULL DEFAULT 'FPT-SCHOOL-HUE',
      max_size INTEGER NOT NULL DEFAULT 4,
      target_station_id TEXT,
      meeting_point TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DISBANDED')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS companion_group_members (
      group_id TEXT NOT NULL REFERENCES companion_groups(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('INVITED', 'ACCEPTED', 'DECLINED', 'LEFT')),
      joined_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (group_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      channel_type TEXT NOT NULL CHECK (channel_type IN ('FRIEND', 'COMPANION_GROUP', 'ARENA_TEAM', 'TEACHER')),
      channel_id TEXT NOT NULL,
      sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recipient_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      class_id TEXT REFERENCES school_classes(id) ON DELETE SET NULL,
      content TEXT NOT NULL,
      moderation_status TEXT NOT NULL DEFAULT 'APPROVED' CHECK (moderation_status IN ('APPROVED', 'FLAGGED', 'BLOCKED')),
      moderation_reason TEXT,
      is_quick_reply INTEGER NOT NULL DEFAULT 0,
      room_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_chat_messages_channel ON chat_messages(channel_type, channel_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_chat_messages_class ON chat_messages(class_id, created_at);

    CREATE TABLE IF NOT EXISTS chat_reports (
      id TEXT PRIMARY KEY,
      message_id TEXT REFERENCES chat_messages(id) ON DELETE SET NULL,
      reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reported_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'REVIEWED', 'RESOLVED')),
      handled_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      internal_note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chat_user_restrictions (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      muted_until TEXT,
      reason TEXT,
      restricted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS moderation_keywords (
      id TEXT PRIMARY KEY,
      keyword TEXT NOT NULL UNIQUE COLLATE NOCASE,
      severity TEXT NOT NULL DEFAULT 'BLOCK' CHECK (severity IN ('WARN', 'BLOCK')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS moderation_audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_id TEXT,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ===== BATCH D: HERITAGE ARENA, TOURNAMENTS & ACHIEVEMENT BADGES ===== */
    CREATE TABLE IF NOT EXISTS arena_tournaments (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      school_id TEXT NOT NULL DEFAULT 'FPT-SCHOOL-HUE',
      teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK (category IN ('CIPHER', 'MORSE', 'MAP', 'MEMORY', 'LOGIC', 'SKILLS', 'MIXED')),
      allowed_class_ids_json TEXT NOT NULL DEFAULT '[]',
      allowed_grades_json TEXT NOT NULL DEFAULT '[6,7,8]',
      rules_json TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT', 'ACTIVE', 'ENDED')),
      starts_at TEXT,
      ends_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS arena_matches (
      id TEXT PRIMARY KEY,
      mode TEXT NOT NULL CHECK (mode IN ('PRACTICE', 'DUEL_1V1', 'TEAM', 'CLASS', 'INTERCLASS', 'TOURNAMENT')),
      category TEXT NOT NULL CHECK (category IN ('CIPHER', 'MORSE', 'MAP', 'MEMORY', 'LOGIC', 'SKILLS')),
      difficulty TEXT NOT NULL DEFAULT 'STANDARD' CHECK (difficulty IN ('EASY', 'STANDARD', 'HARD')),
      school_id TEXT NOT NULL DEFAULT 'FPT-SCHOOL-HUE',
      grade_scope TEXT NOT NULL DEFAULT 'CROSS_GRADE',
      tournament_id TEXT REFERENCES arena_tournaments(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'LOBBY' CHECK (status IN ('LOBBY', 'WAITING', 'READY', 'COUNTDOWN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'DISCONNECTED')),
      challenge_payload_json TEXT NOT NULL DEFAULT '[]',
      answer_key_json TEXT NOT NULL DEFAULT '[]',
      started_at TEXT,
      expires_at TEXT,
      completed_at TEXT,
      created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS arena_match_players (
      match_id TEXT NOT NULL REFERENCES arena_matches(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      class_id TEXT REFERENCES school_classes(id) ON DELETE SET NULL,
      grade_level INTEGER,
      is_ready INTEGER NOT NULL DEFAULT 0,
      submitted_answers_json TEXT,
      accuracy_score INTEGER NOT NULL DEFAULT 0,
      time_bonus INTEGER NOT NULL DEFAULT 0,
      total_score INTEGER NOT NULL DEFAULT 0,
      submitted_at TEXT,
      outcome TEXT NOT NULL DEFAULT 'PENDING' CHECK (outcome IN ('WIN', 'LOSS', 'DRAW', 'PENDING')),
      PRIMARY KEY (match_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS student_badges (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      badge_code TEXT NOT NULL,
      badge_name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'ARENA',
      awarded_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, badge_code)
    );
  `);

  // Seed default moderation keywords idempotently (safe, non-destructive)
  const defaultKeywords = [
    ['kw-profanity-1', 'đồ ngu', 'BLOCK'],
    ['kw-profanity-2', 'chửi thề', 'BLOCK'],
    ['kw-profanity-3', 'mày ngu', 'BLOCK'],
    ['kw-profanity-4', 'khốn nạn', 'BLOCK'],
    ['kw-scam-1', 'chuyển tiền', 'WARN'],
    ['kw-scam-2', 'mật khẩu của bạn', 'BLOCK'],
  ] as const;

  const insertKw = db.prepare(
    `INSERT OR IGNORE INTO moderation_keywords (id, keyword, severity, is_active) VALUES (?, ?, ?, 1)`,
  );
  for (const [id, kw, sev] of defaultKeywords) {
    insertKw.run(id, kw, sev);
  }
}
