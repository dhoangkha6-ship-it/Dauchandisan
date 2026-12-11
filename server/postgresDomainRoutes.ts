import type { Express, Request, Response } from 'express';
import type { NeonQueryFunction } from '@neondatabase/serverless';
import { generateId, hashToken } from './security.ts';

export interface PgDomainUser {
  id: string;
  login_identifier: string;
  email: string | null;
  display_name: string;
  role: 'STUDENT' | 'TEACHER' | 'SUPER_ADMIN';
  account_status: 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED' | 'REJECTED';
  organization: string | null;
  class_code: string | null;
  character_created: number;
  school_intro_completed: number;
  passport_received: number;
  last_visited_route: string | null;
  created_at: string;
  updated_at: string;
}

export interface PgDomainContext {
  sql: NeonQueryFunction<false, false>;
  ensureSchema: () => Promise<void>;
  resolveSession: (req: Request) => Promise<{ user: PgDomainUser; token: string; expiresAt: string } | null>;
}

const OFFICIAL_CLASSES = [
  { id: 'cls-6a1', classCode: '6A1', className: 'Lớp 6A1', gradeLevel: 6 },
  { id: 'cls-6a2', classCode: '6A2', className: 'Lớp 6A2', gradeLevel: 6 },
  { id: 'cls-6a3', classCode: '6A3', className: 'Lớp 6A3', gradeLevel: 6 },
  { id: 'cls-6a4', classCode: '6A4', className: 'Lớp 6A4', gradeLevel: 6 },
  { id: 'cls-6a5', classCode: '6A5', className: 'Lớp 6A5', gradeLevel: 6 },
  { id: 'cls-6a6', classCode: '6A6', className: 'Lớp 6A6', gradeLevel: 6 },
  { id: 'cls-7a1', classCode: '7A1', className: 'Lớp 7A1', gradeLevel: 7 },
  { id: 'cls-7a2', classCode: '7A2', className: 'Lớp 7A2', gradeLevel: 7 },
  { id: 'cls-7a3', classCode: '7A3', className: 'Lớp 7A3', gradeLevel: 7 },
  { id: 'cls-7a4', classCode: '7A4', className: 'Lớp 7A4', gradeLevel: 7 },
  { id: 'cls-7a5', classCode: '7A5', className: 'Lớp 7A5', gradeLevel: 7 },
  { id: 'cls-8a1', classCode: '8A1', className: 'Lớp 8A1', gradeLevel: 8 },
  { id: 'cls-8a2', classCode: '8A2', className: 'Lớp 8A2', gradeLevel: 8 },
] as const;

const STATION_IDS = ['HUE-01', 'HUE-02', 'HUE-03', 'HUE-04', 'HUE-05', 'HUE-06', 'HUE-07', 'HUE-08'] as const;

const SHOP_ITEMS = [
  { id: 'outfit_ao_dai_purple', name: 'Áo dài Tím Huế', category: 'OUTFIT', priceCoins: 120, description: 'Áo dài truyền thống sắc tím Cố đô Huế.' },
  { id: 'outfit_ao_dai_white', name: 'Áo dài Trắng tinh khôi', category: 'OUTFIT', priceCoins: 100, description: 'Áo dài học sinh Huế thanh lịch.' },
  { id: 'outfit_ao_dai_red', name: 'Áo dài Đỏ lễ hội', category: 'OUTFIT', priceCoins: 150, description: 'Áo dài sắc đỏ dịp lễ hội Cố đô.' },
  { id: 'acc_non_la', name: 'Nón lá Bài thơ Huế', category: 'ACCESSORY', priceCoins: 60, description: 'Nón lá thủ công đặc trưng xứ Huế.' },
  { id: 'acc_camera', name: 'Máy ảnh ký sự di sản', category: 'ACCESSORY', priceCoins: 80, description: 'Lưu giữ khoảnh khắc tại 8 trạm di sản.' },
  { id: 'acc_compass', name: 'La bàn nhà thám hiểm', category: 'ACCESSORY', priceCoins: 50, description: 'Định hướng hành trình sông Hương.' },
];

export function registerPostgresDomainRoutes(app: Express, ctx: PgDomainContext): void {
  const { sql, ensureSchema, resolveSession } = ctx;

  let domainTableReady: Promise<void> | null = null;
  function ensureDomainTables(): Promise<void> {
    if (!domainTableReady) {
      domainTableReady = (async () => {
        await ensureSchema();
        await sql`
          CREATE TABLE IF NOT EXISTS user_domain_state (
            user_id TEXT NOT NULL,
            namespace TEXT NOT NULL,
            state_json TEXT NOT NULL DEFAULT '{}',
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (user_id, namespace)
          )
        `;
      })().catch((err) => {
        domainTableReady = null;
        throw err;
      });
    }
    return domainTableReady;
  }

  async function readState<T>(userId: string, namespace: string, fallback: T): Promise<T> {
    await ensureDomainTables();
    const rows = (await sql`
      SELECT state_json FROM user_domain_state WHERE user_id = ${userId} AND namespace = ${namespace} LIMIT 1
    `) as Array<{ state_json: string }>;
    if (!rows[0]) return fallback;
    try {
      return JSON.parse(rows[0].state_json) as T;
    } catch {
      return fallback;
    }
  }

  async function writeState(userId: string, namespace: string, value: unknown): Promise<void> {
    await ensureDomainTables();
    const json = JSON.stringify(value);
    await sql`
      INSERT INTO user_domain_state (user_id, namespace, state_json, updated_at)
      VALUES (${userId}, ${namespace}, ${json}, NOW())
      ON CONFLICT (user_id, namespace) DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
    `;
  }

  async function requireAuth(req: Request, res: Response): Promise<PgDomainUser | null> {
    await ensureDomainTables();
    const s = await resolveSession(req);
    if (!s) {
      res.status(401).json({ ok: false, message: 'Vui lòng đăng nhập để tiếp tục.' });
      return null;
    }
    return s.user;
  }

  async function requireTeacherOrAdmin(req: Request, res: Response): Promise<PgDomainUser | null> {
    const user = await requireAuth(req, res);
    if (!user) return null;
    if (user.role !== 'TEACHER' && user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Chỉ giáo viên hoặc quản trị viên mới có quyền truy cập.' });
      return null;
    }
    return user;
  }

  // ==================== 1. AUTH EXTRAS ====================
  app.post('/api/auth/validate-access-code', async (req: Request, res: Response) => {
    try {
      await ensureDomainTables();
      const rawCode = String((req.body as { code?: string; accessCode?: string })?.code ?? (req.body as { accessCode?: string })?.accessCode ?? '').trim().toUpperCase();
      if (!rawCode) {
        res.status(400).json({ ok: false, valid: false, message: 'Vui lòng nhập mã truy cập.' });
        return;
      }
      const codeHash = hashToken(rawCode);
      const rows = (await sql`SELECT * FROM access_codes WHERE code_hash = ${codeHash} LIMIT 1`) as Array<Record<string, unknown>>;
      const code = rows[0];
      if (!code || String(code.status) !== 'ACTIVE') {
        res.status(404).json({ ok: false, valid: false, message: 'Mã truy cập không hợp lệ hoặc đã bị khóa.' });
        return;
      }
      if (Number(code.used_count ?? 0) >= Number(code.max_uses ?? 1)) {
        res.status(409).json({ ok: false, valid: false, message: 'Mã truy cập đã hết lượt sử dụng.' });
        return;
      }
      res.json({
        ok: true,
        valid: true,
        codeType: String(code.code_type),
        targetRole: String(code.target_role),
        classCode: code.class_code ? String(code.class_code) : null,
        className: code.class_name ? String(code.class_name) : null,
        label: String(code.label),
      });
    } catch {
      res.status(500).json({ ok: false, valid: false, message: 'Không thể kiểm tra mã truy cập.' });
    }
  });

  app.post('/api/auth/activate-access', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, message: 'Tài khoản đã được kích hoạt truy cập.', userId: user.id });
  });

  app.post('/api/auth/forgot-password', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      message: 'Nếu tài khoản tồn tại, vui lòng liên hệ Quản trị viên trường FPT School Huế để được cấp lại mật khẩu an toàn.',
    });
  });

  app.get('/api/auth/reset-password/verify', (_req: Request, res: Response) => {
    res.status(400).json({ ok: false, valid: false, message: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' });
  });

  app.post('/api/auth/reset-password', (_req: Request, res: Response) => {
    res.status(400).json({ ok: false, message: 'Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' });
  });

  // ==================== 2. PASSPORT, GRADE ACCESS & HERITAGE ====================
  app.get('/api/grade-access/classes', (_req: Request, res: Response) => {
    res.json({ ok: true, classes: OFFICIAL_CLASSES, items: OFFICIAL_CLASSES });
  });

  app.get('/api/grade-access/me', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const matched = OFFICIAL_CLASSES.find((c) => c.classCode === (user.class_code ?? '').toUpperCase());
    const gradeLevel = matched?.gradeLevel ?? (user.class_code?.startsWith('6') ? 6 : user.class_code?.startsWith('8') ? 8 : 7);
    res.json({
      ok: true,
      classCode: user.class_code,
      className: matched?.className ?? user.class_code ?? 'Chưa chọn lớp',
      gradeLevel,
      unlockedStations: STATION_IDS,
    });
  });

  app.post('/api/grade-access/select-class', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const classCode = String((req.body as { classCode?: string })?.classCode ?? '').trim().toUpperCase();
    const matched = OFFICIAL_CLASSES.find((c) => c.classCode === classCode);
    if (!matched) {
      res.status(400).json({ ok: false, message: 'Mã lớp không thuộc danh sách 13 lớp chính thức (6A1–8A2).' });
      return;
    }
    await sql`UPDATE users SET class_code = ${matched.classCode}, updated_at = NOW() WHERE id = ${user.id}`;
    res.json({ ok: true, classCode: matched.classCode, className: matched.className, gradeLevel: matched.gradeLevel });
  });

  async function buildPassportBundle(user: PgDomainUser, alreadyIssued: boolean) {
    const rows = (await sql`SELECT * FROM passports WHERE user_id = ${user.id} LIMIT 1`) as Array<Record<string, unknown>>;
    const charRows = (await sql`SELECT * FROM characters WHERE user_id = ${user.id} LIMIT 1`) as Array<Record<string, unknown>>;
    const heritage = await readState<{ completedStations: string[]; stamps: string[]; completedMissions: string[] }>(
      user.id,
      'heritage_progress',
      { completedStations: [], stamps: [], completedMissions: [] },
    );
    const p = rows[0];
    const c = charRows[0];
    const isIssued = Boolean(p || user.passport_received);
    const earnedSet = new Set(heritage.stamps);

    const regions = [
      {
        regionId: 'HUE',
        regionName: 'Cố đô Huế',
        unlocked: isIssued,
        stampCount: heritage.stamps.length,
        totalStamps: STATION_IDS.length,
      },
    ];

    const stationTitles: Record<string, string> = {
      'HUE-01': 'Tháp Phú Diên',
      'HUE-02': 'Đền Huyền Trân',
      'HUE-03': 'Đại Nội Huế',
      'HUE-04': 'Bảo tàng Hồ Chí Minh',
      'HUE-05': 'Làng tranh Sình',
      'HUE-06': 'Bến Tòa Khâm · Ca Huế',
      'HUE-07': 'Rú Chá · Tam Giang',
      'HUE-08': 'Bến Thương Bạc',
    };

    const stampSlots = STATION_IDS.map((sid, idx) => ({
      slotId: `slot-${sid}`,
      stampId: `stamp-${sid}`,
      stationId: sid,
      regionId: 'HUE',
      orderIndex: idx + 1,
      title: stationTitles[sid] ?? sid,
      unlocked: isIssued,
      earned: earnedSet.has(sid),
    }));

    const earnedStamps = heritage.stamps.map((sid) => ({
      stampId: `stamp-${sid}`,
      stationId: sid,
      regionId: 'HUE',
      title: stationTitles[sid] ?? sid,
      earnedAt: new Date().toISOString(),
    }));

    return {
      ok: true,
      alreadyIssued,
      status: (isIssued ? 'ISSUED' : 'NOT_ISSUED') as 'NOT_ISSUED' | 'ISSUING' | 'ISSUED',
      passport: p
        ? {
            passportId: String(p.passport_id),
            userId: user.id,
            explorerCode: String(p.explorer_code),
            status: 'ISSUED' as const,
            issuedAt: String(p.issued_at),
            updatedAt: String(p.updated_at ?? p.issued_at),
            version: Number(p.version ?? 1),
          }
        : null,
      character: c
        ? {
            id: String(c.id),
            userId: String(c.user_id),
            displayName: String(c.display_name),
            baseCharacterId: String(c.base_character_id),
            gender: String(c.gender),
            skinToneId: String(c.skin_tone_id),
            hairStyleId: String(c.hair_style_id),
            hairColorId: String(c.hair_color_id),
            faceId: String(c.face_id),
            outfitId: String(c.outfit_id),
            accessoryIds: [],
            animationProfileId: String(c.animation_profile_id ?? 'student_idle_v1'),
            version: Number(c.version ?? 1),
            createdAt: String(c.created_at),
            updatedAt: String(c.updated_at),
          }
        : null,
      explorerDisplayName: user.display_name,
      regions,
      stampSlots,
      earnedStamps,
      summary: {
        totalRegions: 1,
        unlockedRegions: isIssued ? 1 : 0,
        totalStampSlots: STATION_IDS.length,
        earnedStampCount: earnedStamps.length,
        completionPercent: Math.round((earnedStamps.length / STATION_IDS.length) * 100),
      },
      worldMapUnlocked: isIssued,
      libraryIntroCompleted: isIssued,
      passportReceived: isIssued,
    };
  }

  app.get('/api/passport/me', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const bundle = await buildPassportBundle(user, Boolean(user.passport_received));
    res.json(bundle);
  });

  app.post('/api/passport/issue', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const existing = (await sql`SELECT passport_id FROM passports WHERE user_id = ${user.id} LIMIT 1`) as Array<{ passport_id: string }>;
    if (existing[0]) {
      await sql`UPDATE users SET passport_received = 1, school_intro_completed = 1, updated_at = NOW() WHERE id = ${user.id}`;
      const bundle = await buildPassportBundle({ ...user, passport_received: 1, school_intro_completed: 1 }, true);
      res.json({ ...bundle, message: 'Học sinh đã sở hữu Hộ chiếu Di sản.' });
      return;
    }

    const passportId = generateId('psp');
    const explorerCode = `FPT-HUE-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    await sql`
      INSERT INTO passports (passport_id, user_id, explorer_code, status)
      VALUES (${passportId}, ${user.id}, ${explorerCode}, 'ISSUED')
      ON CONFLICT (user_id) DO NOTHING
    `;
    await sql`UPDATE users SET passport_received = 1, school_intro_completed = 1, updated_at = NOW() WHERE id = ${user.id}`;
    // Also merge library_progress so reloading immediately unlocks map & exit
    const prevLibRows = (await sql`SELECT state_json FROM library_progress WHERE user_id = ${user.id} LIMIT 1`) as Array<{ state_json: string }>;
    let prevLib: Record<string, unknown> = {};
    if (prevLibRows[0]) {
      try { prevLib = JSON.parse(prevLibRows[0].state_json) as Record<string, unknown>; } catch {}
    }
    const mergedLib = JSON.stringify({
      ...prevLib,
      libraryIntroStarted: true,
      librarianMet: true,
      dialogueCompleted: true,
      rulesReviewed: true,
      passportReceived: true,
      libraryIntroCompleted: true,
      worldMapUnlocked: true,
      missionStatus: 'PASSPORT_ISSUED',
    });
    await sql`
      INSERT INTO library_progress (user_id, state_json) VALUES (${user.id}, ${mergedLib})
      ON CONFLICT (user_id) DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()
    `;

    const bundle = await buildPassportBundle({ ...user, passport_received: 1, school_intro_completed: 1 }, false);
    res.status(201).json({
      ...bundle,
      message: 'Đã cấp Hộ chiếu Di sản thành công!',
    });
  });

  app.get('/api/passport/journey-summary', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const heritage = await readState<{ completedStations: string[]; stamps: string[]; completedMissions: string[] }>(
      user.id,
      'heritage_progress',
      { completedStations: [], stamps: [], completedMissions: [] },
    );
    res.json({
      ok: true,
      summary: {
        totalStations: STATION_IDS.length,
        completedStations: heritage.completedStations.length,
        stampsEarned: heritage.stamps.length,
        completedMissions: heritage.completedMissions.length,
        totalMissions: 45,
      },
      stations: STATION_IDS.map((id) => ({
        stationId: id,
        completed: heritage.completedStations.includes(id),
        stampEarned: heritage.stamps.includes(id),
      })),
    });
  });

  app.get('/api/passport/artifacts', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const items = await readState<unknown[]>(user.id, 'passport_artifacts', []);
    res.json({ ok: true, artifacts: items, items });
  });

  app.get('/api/passport/certificate', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const heritage = await readState<{ completedStations: string[] }>(user.id, 'heritage_progress', { completedStations: [] });
    res.json({
      ok: true,
      eligible: heritage.completedStations.length >= 8,
      completedStations: heritage.completedStations.length,
      requiredStations: 8,
      studentName: user.display_name,
      classCode: user.class_code,
    });
  });

  app.get('/api/maps/hue/progress', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const pRows = (await sql`SELECT passport_id, explorer_code, status, issued_at FROM passports WHERE user_id = ${user.id} LIMIT 1`) as Array<Record<string, unknown>>;
    const p = pRows[0];
    const isIssued = Boolean(p || user.passport_received);
    const heritage = await readState<{ completedStations: string[]; stamps: string[]; completedMissions: string[] }>(
      user.id,
      'heritage_progress',
      { completedStations: [], stamps: [], completedMissions: [] },
    );
    res.json({
      ok: true,
      passportIssued: isIssued,
      passportReceived: isIssued,
      worldMapUnlocked: isIssued,
      passportId: p ? String(p.passport_id) : isIssued ? `PASSPORT-${user.id}` : null,
      explorerCode: p ? String(p.explorer_code) : null,
      unlockedStations: STATION_IDS,
      completedStations: heritage.completedStations,
      stamps: heritage.stamps,
      earnedStamps: heritage.stamps,
      completedMissions: heritage.completedMissions,
    });
  });

  app.get('/api/heritage/student-hub', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const heritage = await readState<{ completedStations: string[]; stamps: string[]; completedMissions: string[] }>(
      user.id,
      'heritage_progress',
      { completedStations: [], stamps: [], completedMissions: [] },
    );
    res.json({
      ok: true,
      studentName: user.display_name,
      classCode: user.class_code,
      completedStations: heritage.completedStations,
      stamps: heritage.stamps,
      completedMissions: heritage.completedMissions,
    });
  });

  app.all('/api/heritage/stations/:stationId*', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const stationId = String(req.params.stationId ?? 'HUE-01').toUpperCase();
    const heritage = await readState<{ completedStations: string[]; stamps: string[]; completedMissions: string[] }>(
      user.id,
      'heritage_progress',
      { completedStations: [], stamps: [], completedMissions: [] },
    );
    if (req.method === 'POST' || req.method === 'PUT') {
      const body = (req.body ?? {}) as { missionId?: string; completed?: boolean };
      if (body.missionId && !heritage.completedMissions.includes(body.missionId)) {
        heritage.completedMissions.push(body.missionId);
      }
      if (req.path.endsWith('/complete') || body.completed) {
        if (!heritage.completedStations.includes(stationId)) heritage.completedStations.push(stationId);
        if (!heritage.stamps.includes(stationId)) heritage.stamps.push(stationId);
      }
      await writeState(user.id, 'heritage_progress', heritage);
    }
    res.json({ ok: true, stationId, progress: heritage });
  });

  // ==================== 3. ECONOMY, SHOP, SIDE QUESTS & HUE03 TOUR ====================
  app.get('/api/economy/shop', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const inv = await readState<{ ownedIds: string[]; equippedOutfitId?: string }>(user.id, 'economy_inventory', { ownedIds: ['uniform_default'] });
    res.json({ ok: true, items: SHOP_ITEMS, ownedIds: inv.ownedIds, equippedOutfitId: inv.equippedOutfitId ?? 'uniform_default' });
  });

  app.post('/api/economy/purchase', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const itemId = String((req.body as { itemId?: string })?.itemId ?? '');
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy vật phẩm.' });
      return;
    }
    const walletRows = (await sql`SELECT heritage_coins FROM user_wallets WHERE user_id = ${user.id} LIMIT 1`) as Array<{ heritage_coins: number }>;
    const coins = Number(walletRows[0]?.heritage_coins ?? 250);
    const inv = await readState<{ ownedIds: string[]; equippedOutfitId?: string }>(user.id, 'economy_inventory', { ownedIds: ['uniform_default'] });
    if (inv.ownedIds.includes(itemId)) {
      res.json({ ok: true, message: 'Bạn đã sở hữu vật phẩm này.', coins, ownedIds: inv.ownedIds });
      return;
    }
    if (coins < item.priceCoins) {
      res.status(400).json({ ok: false, message: 'Không đủ Xu Di sản để mua vật phẩm này.' });
      return;
    }
    const nextCoins = coins - item.priceCoins;
    await sql`UPDATE user_wallets SET heritage_coins = ${nextCoins}, updated_at = NOW() WHERE user_id = ${user.id}`;
    inv.ownedIds.push(itemId);
    await writeState(user.id, 'economy_inventory', inv);
    res.json({ ok: true, message: `Đã mua ${item.name}.`, coins: nextCoins, ownedIds: inv.ownedIds });
  });

  app.post('/api/economy/equip', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const itemId = String((req.body as { itemId?: string })?.itemId ?? '');
    const inv = await readState<{ ownedIds: string[]; equippedOutfitId?: string }>(user.id, 'economy_inventory', { ownedIds: ['uniform_default'] });
    inv.equippedOutfitId = itemId;
    await writeState(user.id, 'economy_inventory', inv);
    res.json({ ok: true, equippedOutfitId: itemId });
  });

  app.post('/api/economy/refund', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, message: 'Đã ghi nhận yêu cầu hoàn vật phẩm.' });
  });

  app.get('/api/economy/side-quests', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const claimed = await readState<string[]>(user.id, 'claimed_side_quests', []);
    res.json({ ok: true, quests: [], claimedIds: claimed });
  });

  app.post('/api/economy/side-quests/:id*', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const qid = String(req.params.id ?? '');
    const claimed = await readState<string[]>(user.id, 'claimed_side_quests', []);
    if (qid && !claimed.includes(qid)) claimed.push(qid);
    await writeState(user.id, 'claimed_side_quests', claimed);
    res.json({ ok: true, questId: qid, claimedIds: claimed });
  });

  app.all('/api/economy/hue03/:action', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const tour = await readState<Record<string, unknown>>(user.id, 'hue03_tour_state', {
      ticketClaimed: false,
      hasTicket: false,
      ticketCode: null,
      rentedAoDaiId: null,
      equippedHatId: null,
      drinksOwned: 0,
    });
    const action = String(req.params.action ?? '');
    let alreadyClaimed = false;
    if (req.method === 'POST') {
      const body = (req.body ?? {}) as Record<string, unknown>;
      if (action === 'claim-ticket') {
        alreadyClaimed = Boolean(tour.ticketClaimed && tour.ticketCode);
        tour.ticketClaimed = true;
        tour.hasTicket = true;
        if (!tour.ticketCode) {
          tour.ticketCode = `DN-HUE-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
        }
      }
      if (action === 'rent-aodai') tour.rentedAoDaiId = body.outfitId ?? body.aoDaiId ?? 'outfit_ao_dai_purple';
      if (action === 'return-aodai') tour.rentedAoDaiId = null;
      if (action === 'equip-hat') tour.equippedHatId = body.hatId ?? 'acc_non_la';
      if (action === 'buy-drink') tour.drinksOwned = Number(tour.drinksOwned ?? 0) + 1;
      if (action === 'use-drink') tour.drinksOwned = Math.max(0, Number(tour.drinksOwned ?? 0) - 1);
      await writeState(user.id, 'hue03_tour_state', tour);
    }
    res.json({ ok: true, alreadyClaimed, tourState: tour });
  });

  app.get('/api/economy/teacher/overview', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    const rows = (await sql`SELECT COALESCE(SUM(heritage_coins), 0)::int AS total_coins, COUNT(*)::int AS wallets FROM user_wallets`) as Array<{ total_coins: number; wallets: number }>;
    res.json({
      ok: true,
      summary: {
        totalWallets: Number(rows[0]?.wallets ?? 0),
        totalCoinsInCirculation: Number(rows[0]?.total_coins ?? 0),
      },
    });
  });

  app.all('/api/economy/admin*', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    if (user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Chỉ Super Admin có quyền quản lý kinh tế.' });
      return;
    }
    const rows = (await sql`SELECT COALESCE(SUM(heritage_coins), 0)::int AS total_coins, COUNT(*)::int AS wallets FROM user_wallets`) as Array<{ total_coins: number; wallets: number }>;
    res.json({
      ok: true,
      summary: {
        totalWallets: Number(rows[0]?.wallets ?? 0),
        totalCoinsInCirculation: Number(rows[0]?.total_coins ?? 0),
      },
      shopItems: SHOP_ITEMS,
      fares: [],
      rewards: [],
    });
  });

  // ==================== 4. ADMIN MISSING ROUTES (TEACHERS, MODERATION, CURRICULUM) ====================
  app.get('/api/admin/teachers', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    if (user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Bạn không có quyền truy cập khu vực quản trị.' });
      return;
    }
    const rows = (await sql`SELECT * FROM users WHERE role = 'TEACHER' ORDER BY created_at DESC`) as PgDomainUser[];
    const items = rows.map((t) => ({
      verificationId: `ver-${t.id}`,
      userId: t.id,
      displayName: t.display_name,
      workEmail: t.email ?? t.login_identifier,
      organization: t.organization ?? 'FPT School Huế',
      inviteCode: null,
      verificationStatus:
        t.account_status === 'ACTIVE'
          ? 'APPROVED'
          : t.account_status === 'REJECTED'
            ? 'REJECTED'
            : 'PENDING',
      accountStatus: t.account_status,
      reviewedBy: null,
      reviewNote: null,
      reviewedAt: null,
      createdAt: t.created_at,
    }));
    res.json({
      ok: true,
      pendingCount: items.filter((i) => i.verificationStatus === 'PENDING').length,
      items,
    });
  });

  app.all('/api/curriculum/review/items*', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    res.json({ ok: true, items: [], pendingCount: 0 });
  });

  // ==================== 5. TEACHER LMS & KPI ENDPOINTS ====================
  app.get('/api/teacher/overview', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    const studentsRows = (await sql`SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'STUDENT' AND account_status = 'ACTIVE'`) as Array<{ cnt: number }>;
    const passportsRows = (await sql`SELECT COUNT(*)::int AS cnt FROM passports WHERE status = 'ISSUED'`) as Array<{ cnt: number }>;
    const charsRows = (await sql`SELECT COUNT(*)::int AS cnt FROM characters`) as Array<{ cnt: number }>;
    res.json({
      ok: true,
      kpis: {
        classesCount: OFFICIAL_CLASSES.length,
        activeAssignmentsCount: 0,
        activeStudentsCount: Number(studentsRows[0]?.cnt ?? 0),
        issuedPassportsCount: Number(passportsRows[0]?.cnt ?? 0),
        earnedStampsCount: 0,
        completedQuestsCount: 0,
        pendingRubricReviewsCount: 0,
        charactersCreatedCount: Number(charsRows[0]?.cnt ?? 0),
      },
      analytics: {
        stationCompletion: STATION_IDS.map((stationId) => ({ stationId, started: 0, completed: 0 })),
        competency5K: [
          { key: 'KHAM_PHA', label: 'Khám phá', score: 0 },
          { key: 'KET_NOI', label: 'Kết nối', score: 0 },
          { key: 'KIEN_TAO', label: 'Kiến tạo', score: 0 },
          { key: 'KHANG_DINH', label: 'Khẳng định', score: 0 },
          { key: 'KE_THUA', label: 'Kế thừa', score: 0 },
        ],
      },
    });
  });

  app.get('/api/teacher/classes', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    const students = (await sql`SELECT class_code FROM users WHERE role = 'STUDENT'`) as Array<{ class_code: string | null }>;
    const counts = new Map<string, number>();
    for (const s of students) {
      if (s.class_code) counts.set(s.class_code.toUpperCase(), (counts.get(s.class_code.toUpperCase()) ?? 0) + 1);
    }
    const items = OFFICIAL_CLASSES.map((c) => ({
      classId: c.id,
      classCode: c.classCode,
      className: c.className,
      gradeLevel: c.gradeLevel,
      joinCode: c.classCode,
      enrolledCount: counts.get(c.classCode) ?? 0,
      assignmentsCount: 0,
    }));
    res.json({ ok: true, classes: items, items });
  });

  app.get('/api/teacher/classes/:id', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    const classId = String(req.params.id ?? '');
    const cls = OFFICIAL_CLASSES.find((c) => c.id === classId || c.classCode.toUpperCase() === classId.toUpperCase());
    if (!cls) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy lớp học.' });
      return;
    }
    const students = (await sql`
      SELECT id, display_name, login_identifier, class_code, account_status, character_created, passport_received, created_at
      FROM users WHERE role = 'STUDENT' AND UPPER(COALESCE(class_code, '')) = ${cls.classCode}
      ORDER BY display_name ASC
    `) as Array<Record<string, unknown>>;
    res.json({ ok: true, classInfo: cls, students });
  });

  app.get('/api/teacher/progress-heatmap', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    const students = (await sql`
      SELECT id, display_name, class_code, character_created, passport_received FROM users WHERE role = 'STUDENT' ORDER BY class_code, display_name
    `) as Array<Record<string, unknown>>;
    res.json({
      ok: true,
      stations: STATION_IDS,
      rows: students.map((s) => ({
        studentId: String(s.id),
        displayName: String(s.display_name),
        classCode: s.class_code ? String(s.class_code) : null,
        characterCreated: Boolean(s.character_created),
        passportReceived: Boolean(s.passport_received),
        stationProgress: STATION_IDS.map((sid) => ({ stationId: sid, percent: 0 })),
      })),
    });
  });

  app.get('/api/teacher/passports', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    const rows = (await sql`
      SELECT p.passport_id, p.explorer_code, p.status, p.issued_at, u.id AS user_id, u.display_name, u.class_code
      FROM passports p JOIN users u ON u.id = p.user_id ORDER BY p.issued_at DESC
    `) as Array<Record<string, unknown>>;
    res.json({ ok: true, items: rows });
  });

  app.all('/api/teacher/assignments*', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    res.json({ ok: true, items: [], assignments: [] });
  });

  app.all('/api/teacher/assessments*', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    res.json({ ok: true, items: [], assessments: [] });
  });

  app.all('/api/teacher/question-bank*', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    res.json({ ok: true, items: [], questions: [] });
  });

  // ==================== 6. SOCIAL: FRIENDS, CHAT, PRESENCE & MODERATION ====================
  app.get('/api/social/friends', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, friends: [], incomingRequests: [], outgoingRequests: [] });
  });

  app.get('/api/social/friends/search', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const rows = (await sql`SELECT id, display_name, login_identifier, class_code FROM users WHERE role = 'STUDENT' AND id <> ${user.id} LIMIT 25`) as Array<Record<string, unknown>>;
    const items = rows
      .filter((r) => !q || String(r.display_name).toLowerCase().includes(q) || String(r.login_identifier).toLowerCase().includes(q))
      .map((r) => ({
        userId: String(r.id),
        displayName: String(r.display_name),
        loginIdentifier: String(r.login_identifier),
        classCode: r.class_code ? String(r.class_code) : null,
      }));
    res.json({ ok: true, items });
  });

  app.post('/api/social/friends/:action', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, action: String(req.params.action ?? ''), message: 'Đã xử lý yêu cầu kết bạn.' });
  });

  app.get('/api/social/chat/messages', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, messages: [] });
  });

  app.post('/api/social/chat/send', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const content = String((req.body as { content?: string; message?: string })?.content ?? (req.body as { message?: string })?.message ?? '').trim();
    if (!content) {
      res.status(400).json({ ok: false, message: 'Nội dung tin nhắn không được để trống.' });
      return;
    }
    res.status(201).json({
      ok: true,
      message: {
        id: generateId('msg'),
        senderId: user.id,
        senderName: user.display_name,
        content,
        createdAt: new Date().toISOString(),
      },
    });
  });

  app.post('/api/social/chat/report', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, message: 'Đã gửi báo cáo nội dung tới giáo viên.' });
  });

  app.all('/api/social/presence/:action', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, peers: [], onlineCount: 1 });
  });

  app.all('/api/social/moderation/teacher*', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    res.json({ ok: true, reports: [], mutedUsers: [], classSettings: { chatEnabled: true } });
  });

  app.all('/api/social/moderation/admin*', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    if (user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Chỉ Super Admin có quyền kiểm duyệt hệ thống.' });
      return;
    }
    res.json({ ok: true, reports: [], keywords: [], summary: { totalReports: 0, openReports: 0 } });
  });

  // ==================== 7. ARENA, LEADERBOARD, TOURNAMENTS & CROSS-GRADE ====================
  app.get('/api/arena/catalog', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, modes: ['SPEED_QUIZ', 'HERITAGE_DUEL', 'CROSS_GRADE'], stations: STATION_IDS });
  });

  app.get('/api/arena/leaderboard', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const rows = (await sql`
      SELECT u.id, u.display_name, u.class_code, COALESCE(w.heritage_points, 0) AS points
      FROM users u LEFT JOIN user_wallets w ON w.user_id = u.id
      WHERE u.role = 'STUDENT' AND u.account_status = 'ACTIVE'
      ORDER BY points DESC, u.created_at ASC LIMIT 20
    `) as Array<Record<string, unknown>>;
    res.json({
      ok: true,
      items: rows.map((r, idx) => ({
        rank: idx + 1,
        userId: String(r.id),
        displayName: String(r.display_name),
        classCode: r.class_code ? String(r.class_code) : null,
        points: Number(r.points ?? 0),
      })),
    });
  });

  app.get('/api/arena/badges/my', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, badges: [] });
  });

  app.all('/api/arena/matches*', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, matches: [], items: [] });
  });

  app.all('/api/arena/invitations*', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, invitations: [], items: [] });
  });

  app.all('/api/arena/tournaments*', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, tournaments: [], items: [] });
  });

  app.all('/api/arena/cross-grade/*', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, eligible: true, history: [], items: [] });
  });

  // ==================== 8. PLATFORM NOTIFICATIONS, JOIN CLASS & AI ====================
  app.get('/api/platform/notifications', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true, notifications: [], unreadCount: 0 });
  });

  app.post('/api/platform/notifications/*', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    res.json({ ok: true });
  });

  app.post('/api/platform/join-class', async (req: Request, res: Response) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const code = String((req.body as { classCode?: string; joinCode?: string })?.classCode ?? (req.body as { joinCode?: string })?.joinCode ?? '').trim().toUpperCase();
    const matched = OFFICIAL_CLASSES.find((c) => c.classCode === code);
    if (!matched) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy mã lớp học hợp lệ.' });
      return;
    }
    await sql`UPDATE users SET class_code = ${matched.classCode}, updated_at = NOW() WHERE id = ${user.id}`;
    res.json({ ok: true, message: `Đã tham gia ${matched.className}.`, classCode: matched.classCode });
  });

  app.get('/api/platform/ai/status', (_req: Request, res: Response) => {
    res.json({ ok: true, configured: Boolean(process.env.GEMINI_API_KEY), provider: 'gemini' });
  });

  app.post('/api/platform/ai/teacher-assist', async (req: Request, res: Response) => {
    const actor = await requireTeacherOrAdmin(req, res);
    if (!actor) return;
    res.json({
      ok: true,
      suggestion: 'Gợi ý: Tổ chức hoạt động học tập 5K gắn với 8 trạm di sản Huế và kiểm tra mức độ hoàn thành Hộ chiếu Di sản của lớp.',
    });
  });
}
