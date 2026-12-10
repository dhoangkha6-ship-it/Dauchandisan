import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { authenticateBearerRequest, type AuthContext } from './authRoutes.ts';
import { getStudentClassMembership } from './gradeAccessRoutes.ts';
import {
  checkChatRateLimit,
  moderateMessageContent,
  STUDENT_QUICK_REPLIES,
} from './moderationService.ts';
import {
  multiplayerHub,
  type PublicAvatarProfile,
  type RoomPlayerPresence,
} from './multiplayerService.ts';
import { generateId } from './security.ts';

const VALID_ROOMS = new Set([
  'school_campus',
  'school_lobby',
  'library',
  'hue_map',
  'meeting_hub',
  'heritage_arena',
  'station_HUE-01',
  'station_HUE-02',
  'station_HUE-03',
  'station_HUE-04',
  'station_HUE-05',
  'station_HUE-06',
  'station_HUE-07',
  'station_HUE-08',
]);

function getPublicAvatar(db: DatabaseSync, userId: string): PublicAvatarProfile {
  const row = db
    .prepare(
      `SELECT gender, outfit_id, hair_style_id, hair_color_id, skin_tone_id, accessory_ids_json
         FROM characters WHERE user_id = ?`,
    )
    .get(userId) as
    | {
        gender: 'MALE' | 'FEMALE';
        outfit_id: string;
        hair_style_id: string;
        hair_color_id: string;
        skin_tone_id: string;
        accessory_ids_json: string;
      }
    | undefined;

  if (!row) {
    return {
      gender: 'MALE',
      outfitId: 'uniform_default',
      hairStyleId: 'hair_default',
      hairColorId: 'hair_chestnut',
      skinToneId: 'skin_natural',
      accessoryIds: ['acc_backpack'],
    };
  }

  let accessories: string[] = [];
  try {
    const parsed = JSON.parse(row.accessory_ids_json);
    if (Array.isArray(parsed)) accessories = parsed.map(String);
  } catch {
    accessories = [];
  }

  return {
    gender: row.gender,
    outfitId: row.outfit_id,
    hairStyleId: row.hair_style_id,
    hairColorId: row.hair_color_id,
    skinToneId: row.skin_tone_id,
    accessoryIds: accessories,
  };
}

function getFriendshipStatus(
  db: DatabaseSync,
  userA: string,
  userB: string,
): { id: string; requesterId: string; addresseeId: string; status: string } | null {
  const row = db
    .prepare(
      `SELECT id, requester_id, addressee_id, status
         FROM friendships
        WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)`,
    )
    .get(userA, userB, userB, userA) as
    | { id: string; requester_id: string; addressee_id: string; status: string }
    | undefined;

  if (!row) return null;
  return {
    id: row.id,
    requesterId: row.requester_id,
    addresseeId: row.addressee_id,
    status: row.status,
  };
}

function makeDirectChannelId(userA: string, userB: string): string {
  return [userA, userB].sort().join('::');
}

function writeModerationAudit(
  db: DatabaseSync,
  actorId: string,
  actorRole: string,
  action: string,
  targetId: string | null,
  details: Record<string, unknown>,
): void {
  db.prepare(
    `INSERT INTO moderation_audit_logs (id, actor_id, actor_role, action, target_id, details_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(generateId('mal'), actorId, actorRole, action, targetId, JSON.stringify(details));
}

export function createSocialRouter(db: DatabaseSync): Router {
  const router = Router();

  const requireAuth = (req: Request, res: Response): AuthContext | null => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return null;
    }
    return auth.context;
  };

  /* ==========================================================================
   * 1. REALTIME MULTIPLAYER PRESENCE (SSE + REST)
   * ========================================================================== */

  router.get('/presence/stream', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const roomId = String(req.query.roomId ?? 'school_campus').trim();
    if (!VALID_ROOMS.has(roomId)) {
      res.status(400).json({ ok: false, message: 'Phòng không hợp lệ.' });
      return;
    }

    const membership = getStudentClassMembership(db, auth.user.id);
    const schoolId = membership?.schoolId ?? 'FPT-SCHOOL-HUE';
    multiplayerHub.subscribeSse(auth.user.id, roomId, schoolId, res);
  });

  router.post('/presence/join', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const roomId = String(req.body?.roomId ?? 'school_campus').trim();
    if (!VALID_ROOMS.has(roomId)) {
      res.status(400).json({ ok: false, message: 'Mã phòng không hợp lệ.' });
      return;
    }

    const membership = getStudentClassMembership(db, auth.user.id);
    const schoolId = membership?.schoolId ?? 'FPT-SCHOOL-HUE';

    const presence: RoomPlayerPresence = {
      playerId: auth.user.id,
      nickname: auth.user.display_name,
      avatarProfile: getPublicAvatar(db, auth.user.id),
      roomId,
      schoolId,
      x: Number(req.body?.x ?? 50),
      y: Number(req.body?.y ?? 74),
      direction: (req.body?.direction ?? 'FRONT') as RoomPlayerPresence['direction'],
      animState: 'IDLE',
      online: true,
      timestamp: Date.now(),
    };

    const players = multiplayerHub.joinRoom(presence);
    res.json({ ok: true, roomId, players });
  });

  router.post('/presence/move', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const roomId = String(req.body?.roomId ?? '').trim();
    const x = Number(req.body?.x);
    const y = Number(req.body?.y);
    const direction = (req.body?.direction ?? 'FRONT') as RoomPlayerPresence['direction'];
    const animState = (req.body?.animState ?? 'WALK') as RoomPlayerPresence['animState'];

    const updated = multiplayerHub.updatePosition(auth.user.id, roomId, x, y, direction, animState);
    if (!updated) {
      res.status(404).json({ ok: false, message: 'Người chơi chưa tham gia phòng này.' });
      return;
    }
    res.json({ ok: true, presence: updated });
  });

  router.post('/presence/leave', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    multiplayerHub.leaveAllRooms(auth.user.id);
    res.json({ ok: true });
  });

  router.get('/presence/room/:roomId', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const roomId = String(req.params.roomId ?? '').trim();
    if (!VALID_ROOMS.has(roomId)) {
      res.status(400).json({ ok: false, message: 'Mã phòng không hợp lệ.' });
      return;
    }
    const membership = getStudentClassMembership(db, auth.user.id);
    const schoolId = membership?.schoolId ?? 'FPT-SCHOOL-HUE';
    res.json({ ok: true, roomId, players: multiplayerHub.getRoomPlayers(roomId, schoolId) });
  });

  /* ==========================================================================
   * 2. PUBLIC EXPLORER PROFILE & FRIEND SYSTEM (V9.0 §13)
   * ========================================================================== */

  router.get('/profile/:userId', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const targetId = String(req.params.userId ?? '').trim();
    const user = db
      .prepare(`SELECT id, display_name, class_code, role FROM users WHERE id = ? AND account_status = 'ACTIVE'`)
      .get(targetId) as { id: string; display_name: string; class_code: string | null; role: string } | undefined;

    if (!user) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy hồ sơ nhà khám phá.' });
      return;
    }

    const stampCount = (
      db.prepare(`SELECT COUNT(*) AS cnt FROM user_stamps WHERE user_id = ?`).get(targetId) as { cnt: number }
    ).cnt;
    const badges = db
      .prepare(`SELECT badge_code, badge_name, category, awarded_at FROM student_badges WHERE user_id = ? ORDER BY awarded_at DESC LIMIT 8`)
      .all(targetId);

    const friendship = targetId === auth.user.id ? null : getFriendshipStatus(db, auth.user.id, targetId);

    // Strictly public safe explorer info (ZERO email, loginIdentifier, phone, GPS)
    res.json({
      ok: true,
      profile: {
        playerId: user.id,
        nickname: user.display_name,
        classCode: user.class_code,
        avatarProfile: getPublicAvatar(db, user.id),
        stampCount,
        badges,
        online: multiplayerHub.isUserOnline(user.id),
        friendshipStatus: friendship?.status ?? 'NONE',
      },
    });
  });

  router.get('/friends/search', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const q = String(req.query.q ?? '').trim();
    const pattern = q ? `%${q}%` : '%';
    const rows = db
      .prepare(
        `SELECT u.id, u.display_name, u.class_code, p.explorer_code
           FROM users u
           LEFT JOIN passports p ON p.user_id = u.id
          WHERE u.role = 'STUDENT' AND u.account_status = 'ACTIVE' AND u.id != ?
            AND (u.display_name LIKE ? COLLATE NOCASE OR COALESCE(p.explorer_code, '') LIKE ? COLLATE NOCASE OR COALESCE(u.class_code, '') LIKE ? COLLATE NOCASE)
          ORDER BY u.display_name ASC
          LIMIT 25`,
      )
      .all(auth.user.id, pattern, pattern, pattern) as Array<{
      id: string;
      display_name: string;
      class_code: string | null;
      explorer_code: string | null;
    }>;

    res.json({
      ok: true,
      students: rows.map((r) => {
        const rel = getFriendshipStatus(db, auth.user.id, r.id);
        return {
          playerId: r.id,
          nickname: r.display_name,
          classCode: r.class_code,
          explorerCode: r.explorer_code,
          online: multiplayerHub.isUserOnline(r.id),
          friendshipId: rel?.id ?? null,
          friendshipStatus: rel?.status ?? 'NONE',
          friendshipDirection: rel
            ? rel.requesterId === auth.user.id
              ? 'OUTGOING'
              : 'INCOMING'
            : null,
        };
      }),
    });
  });

  router.get('/friends', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const rows = db
      .prepare(
        `SELECT f.id, f.requester_id, f.addressee_id, f.status, f.updated_at,
                u.id AS peer_id, u.display_name AS peer_name, u.class_code AS peer_class,
                p.explorer_code AS peer_explorer_code
           FROM friendships f
           JOIN users u ON u.id = CASE WHEN f.requester_id = ? THEN f.addressee_id ELSE f.requester_id END
           LEFT JOIN passports p ON p.user_id = u.id
          WHERE f.requester_id = ? OR f.addressee_id = ?
          ORDER BY f.updated_at DESC`,
      )
      .all(auth.user.id, auth.user.id, auth.user.id) as Array<{
      id: string;
      requester_id: string;
      addressee_id: string;
      status: string;
      updated_at: string;
      peer_id: string;
      peer_name: string;
      peer_class: string | null;
      peer_explorer_code: string | null;
    }>;

    res.json({
      ok: true,
      friends: rows.map((r) => ({
        friendshipId: r.id,
        peerId: r.peer_id,
        nickname: r.peer_name,
        classCode: r.peer_class,
        explorerCode: r.peer_explorer_code,
        status: r.status,
        direction: r.requester_id === auth.user.id ? 'OUTGOING' : 'INCOMING',
        online: multiplayerHub.isUserOnline(r.peer_id),
        currentRoom: multiplayerHub.getUserCurrentRoom(r.peer_id),
        updatedAt: r.updated_at,
      })),
    });
  });

  router.post('/friends/request', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const targetUserId = String(req.body?.targetUserId ?? '').trim();
    if (!targetUserId || targetUserId === auth.user.id) {
      res.status(400).json({ ok: false, message: 'Người nhận lời mời kết bạn không hợp lệ.' });
      return;
    }

    const target = db
      .prepare(`SELECT id, display_name FROM users WHERE id = ? AND account_status = 'ACTIVE'`)
      .get(targetUserId) as { id: string; display_name: string } | undefined;
    if (!target) {
      res.status(404).json({ ok: false, message: 'Không tìm thấy tài khoản học sinh.' });
      return;
    }

    const existing = getFriendshipStatus(db, auth.user.id, targetUserId);
    if (existing) {
      if (existing.status === 'BLOCKED') {
        res.status(403).json({ ok: false, message: 'Không thể gửi lời mời kết bạn tới tài khoản này.' });
        return;
      }
      if (existing.status === 'ACCEPTED') {
        res.status(409).json({ ok: false, message: 'Hai bạn đã là bạn bè rồi.' });
        return;
      }
      if (existing.status === 'PENDING') {
        res.status(409).json({ ok: false, message: 'Lời mời kết bạn đang chờ xác nhận.' });
        return;
      }
      db.prepare(`UPDATE friendships SET requester_id = ?, addressee_id = ?, status = 'PENDING', updated_at = datetime('now') WHERE id = ?`).run(
        auth.user.id,
        targetUserId,
        existing.id,
      );
      multiplayerHub.sendToUser(targetUserId, 'FRIEND_EVENT', {
        type: 'REQUEST_RECEIVED',
        friendshipId: existing.id,
        fromUserId: auth.user.id,
        fromNickname: auth.user.display_name,
      });
      res.status(201).json({ ok: true, friendshipId: existing.id, status: 'PENDING' });
      return;
    }

    const id = generateId('frd');
    db.prepare(
      `INSERT INTO friendships (id, requester_id, addressee_id, status) VALUES (?, ?, ?, 'PENDING')`,
    ).run(id, auth.user.id, targetUserId);

    multiplayerHub.sendToUser(targetUserId, 'FRIEND_EVENT', {
      type: 'REQUEST_RECEIVED',
      friendshipId: id,
      fromUserId: auth.user.id,
      fromNickname: auth.user.display_name,
    });

    res.status(201).json({ ok: true, friendshipId: id, status: 'PENDING' });
  });

  router.post('/friends/respond', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const friendshipId = String(req.body?.friendshipId ?? '').trim();
    const action = String(req.body?.action ?? '').trim().toUpperCase();
    if (!friendshipId || (action !== 'ACCEPTED' && action !== 'DECLINED')) {
      res.status(400).json({ ok: false, message: 'Yêu cầu phản hồi kết bạn không hợp lệ.' });
      return;
    }

    const row = db
      .prepare(`SELECT id, requester_id, addressee_id, status FROM friendships WHERE id = ?`)
      .get(friendshipId) as
      | { id: string; requester_id: string; addressee_id: string; status: string }
      | undefined;

    if (!row || row.addressee_id !== auth.user.id || row.status !== 'PENDING') {
      res.status(403).json({ ok: false, message: 'Chỉ người nhận lời mời mới có thể chấp nhận hoặc từ chối.' });
      return;
    }

    db.prepare(`UPDATE friendships SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
      action,
      friendshipId,
    );

    multiplayerHub.sendToUser(row.requester_id, 'FRIEND_EVENT', {
      type: action === 'ACCEPTED' ? 'REQUEST_ACCEPTED' : 'REQUEST_DECLINED',
      friendshipId,
      byUserId: auth.user.id,
      byNickname: auth.user.display_name,
    });

    res.json({ ok: true, friendshipId, status: action });
  });

  router.post('/friends/cancel', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const friendshipId = String(req.body?.friendshipId ?? '').trim();
    if (!friendshipId) {
      res.status(400).json({ ok: false, message: 'Mã lời mời không hợp lệ.' });
      return;
    }

    const row = db
      .prepare(`SELECT id, requester_id, addressee_id, status FROM friendships WHERE id = ?`)
      .get(friendshipId) as
      | { id: string; requester_id: string; addressee_id: string; status: string }
      | undefined;

    if (!row || row.requester_id !== auth.user.id || row.status !== 'PENDING') {
      res.status(403).json({ ok: false, message: 'Chỉ người gửi mới có thể hủy lời mời đang chờ.' });
      return;
    }

    db.prepare(`DELETE FROM friendships WHERE id = ?`).run(friendshipId);
    res.json({ ok: true, friendshipId, status: 'CANCELLED' });
  });

  router.post('/friends/remove', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const peerId = String(req.body?.peerId ?? '').trim();
    db.prepare(
      `DELETE FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)`,
    ).run(auth.user.id, peerId, peerId, auth.user.id);
    res.json({ ok: true });
  });

  router.post('/friends/block', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const targetUserId = String(req.body?.targetUserId ?? '').trim();
    if (!targetUserId || targetUserId === auth.user.id) {
      res.status(400).json({ ok: false, message: 'Tài khoản cần chặn không hợp lệ.' });
      return;
    }
    const existing = getFriendshipStatus(db, auth.user.id, targetUserId);
    if (existing) {
      db.prepare(`UPDATE friendships SET requester_id = ?, addressee_id = ?, status = 'BLOCKED', updated_at = datetime('now') WHERE id = ?`).run(
        auth.user.id,
        targetUserId,
        existing.id,
      );
    } else {
      db.prepare(
        `INSERT INTO friendships (id, requester_id, addressee_id, status) VALUES (?, ?, ?, 'BLOCKED')`,
      ).run(generateId('frd'), auth.user.id, targetUserId);
    }
    res.json({ ok: true, status: 'BLOCKED' });
  });

  /* ==========================================================================
   * 3. COMPANION GROUPS (2–4 STUDENTS, CONSENT-BASED) (V9.0 §14)
   * ========================================================================== */

  router.get('/companions/my', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const groups = db
      .prepare(
        `SELECT g.id, g.leader_id, g.max_size, g.target_station_id, g.meeting_point, g.status, m.status AS my_status
           FROM companion_groups g
           JOIN companion_group_members m ON m.group_id = g.id
          WHERE m.user_id = ? AND g.status = 'ACTIVE' AND m.status IN ('ACCEPTED', 'INVITED')
          ORDER BY g.updated_at DESC`,
      )
      .all(auth.user.id) as Array<{
      id: string;
      leader_id: string;
      max_size: number;
      target_station_id: string | null;
      meeting_point: string | null;
      status: string;
      my_status: string;
    }>;

    const detailed = groups.map((g) => {
      const members = db
        .prepare(
          `SELECT m.user_id, m.status, u.display_name, u.class_code
             FROM companion_group_members m
             JOIN users u ON u.id = m.user_id
            WHERE m.group_id = ? AND m.status IN ('ACCEPTED', 'INVITED')`,
        )
        .all(g.id) as Array<{
        user_id: string;
        status: string;
        display_name: string;
        class_code: string | null;
      }>;
      return {
        groupId: g.id,
        leaderId: g.leader_id,
        maxSize: g.max_size,
        targetStationId: g.target_station_id,
        meetingPoint: g.meeting_point,
        myStatus: g.my_status,
        members: members.map((m) => ({
          userId: m.user_id,
          nickname: m.display_name,
          classCode: m.class_code,
          status: m.status,
          online: multiplayerHub.isUserOnline(m.user_id),
          currentRoom: multiplayerHub.getUserCurrentRoom(m.user_id),
        })),
      };
    });

    res.json({ ok: true, groups: detailed });
  });

  router.post('/companions/create', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const maxSize = Math.max(2, Math.min(4, Number(req.body?.maxSize ?? 4)));
    const membership = getStudentClassMembership(db, auth.user.id);
    const groupId = generateId('grp');

    db.prepare(
      `INSERT INTO companion_groups (id, leader_id, school_id, max_size, status) VALUES (?, ?, ?, ?, 'ACTIVE')`,
    ).run(groupId, auth.user.id, membership?.schoolId ?? 'FPT-SCHOOL-HUE', maxSize);

    db.prepare(
      `INSERT INTO companion_group_members (group_id, user_id, status) VALUES (?, ?, 'ACCEPTED')`,
    ).run(groupId, auth.user.id);

    res.status(201).json({ ok: true, groupId, leaderId: auth.user.id, maxSize });
  });

  router.post('/companions/:groupId/invite', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const groupId = String(req.params.groupId ?? '').trim();
    const friendUserId = String(req.body?.friendUserId ?? '').trim();

    const group = db
      .prepare(`SELECT id, leader_id, max_size, status FROM companion_groups WHERE id = ? AND status = 'ACTIVE'`)
      .get(groupId) as { id: string; leader_id: string; max_size: number; status: string } | undefined;

    if (!group || group.leader_id !== auth.user.id) {
      res.status(403).json({ ok: false, message: 'Chỉ trưởng nhóm mới có thể mời bạn đồng hành.' });
      return;
    }

    const friendship = getFriendshipStatus(db, auth.user.id, friendUserId);
    if (!friendship || friendship.status !== 'ACCEPTED') {
      res.status(403).json({ ok: false, message: 'Chỉ có thể mời đồng hành với học sinh đã kết bạn.' });
      return;
    }

    const activeCount = (
      db
        .prepare(`SELECT COUNT(*) AS cnt FROM companion_group_members WHERE group_id = ? AND status IN ('ACCEPTED', 'INVITED')`)
        .get(groupId) as { cnt: number }
    ).cnt;

    if (activeCount >= group.max_size) {
      res.status(409).json({ ok: false, message: `Nhóm đồng hành đã đạt tối đa ${group.max_size} thành viên.` });
      return;
    }

    db.prepare(
      `INSERT INTO companion_group_members (group_id, user_id, status) VALUES (?, ?, 'INVITED')
       ON CONFLICT(group_id, user_id) DO UPDATE SET status = 'INVITED', joined_at = datetime('now')`,
    ).run(groupId, friendUserId);

    multiplayerHub.sendToUser(friendUserId, 'COMPANION_EVENT', {
      type: 'INVITED',
      groupId,
      leaderId: auth.user.id,
      leaderNickname: auth.user.display_name,
    });

    res.json({ ok: true, groupId, invitedUserId: friendUserId });
  });

  router.post('/companions/:groupId/respond', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const groupId = String(req.params.groupId ?? '').trim();
    const action = String(req.body?.action ?? '').trim().toUpperCase();
    if (action !== 'ACCEPTED' && action !== 'DECLINED') {
      res.status(400).json({ ok: false, message: 'Phản hồi không hợp lệ.' });
      return;
    }

    const member = db
      .prepare(`SELECT status FROM companion_group_members WHERE group_id = ? AND user_id = ?`)
      .get(groupId, auth.user.id) as { status: string } | undefined;

    if (!member || member.status !== 'INVITED') {
      res.status(404).json({ ok: false, message: 'Không tìm thấy lời mời đồng hành đang chờ.' });
      return;
    }

    db.prepare(
      `UPDATE companion_group_members SET status = ?, joined_at = datetime('now') WHERE group_id = ? AND user_id = ?`,
    ).run(action, groupId, auth.user.id);

    const group = db.prepare(`SELECT leader_id FROM companion_groups WHERE id = ?`).get(groupId) as
      | { leader_id: string }
      | undefined;
    if (group) {
      multiplayerHub.sendToUser(group.leader_id, 'COMPANION_EVENT', {
        type: action === 'ACCEPTED' ? 'MEMBER_JOINED' : 'INVITE_DECLINED',
        groupId,
        userId: auth.user.id,
        nickname: auth.user.display_name,
      });
    }

    res.json({ ok: true, groupId, status: action });
  });

  router.post('/companions/:groupId/invite-station', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const groupId = String(req.params.groupId ?? '').trim();
    const targetStationId = String(req.body?.targetStationId ?? '').trim();
    const meetingPoint = String(req.body?.meetingPoint ?? '').trim().slice(0, 120);

    const isMember = db
      .prepare(`SELECT status FROM companion_group_members WHERE group_id = ? AND user_id = ? AND status = 'ACCEPTED'`)
      .get(groupId, auth.user.id);
    if (!isMember) {
      res.status(403).json({ ok: false, message: 'Bạn không thuộc nhóm đồng hành này.' });
      return;
    }

    db.prepare(
      `UPDATE companion_groups SET target_station_id = ?, meeting_point = ?, updated_at = datetime('now') WHERE id = ?`,
    ).run(targetStationId || null, meetingPoint || null, groupId);

    const peers = db
      .prepare(`SELECT user_id FROM companion_group_members WHERE group_id = ? AND status = 'ACCEPTED' AND user_id != ?`)
      .all(groupId, auth.user.id) as Array<{ user_id: string }>;

    for (const p of peers) {
      multiplayerHub.sendToUser(p.user_id, 'COMPANION_EVENT', {
        type: 'STATION_INVITE',
        groupId,
        fromUserId: auth.user.id,
        fromNickname: auth.user.display_name,
        targetStationId,
        meetingPoint,
        requiresConsent: true,
      });
    }

    res.json({ ok: true, groupId, targetStationId, meetingPoint });
  });

  router.post('/companions/:groupId/leave', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const groupId = String(req.params.groupId ?? '').trim();

    db.prepare(`UPDATE companion_group_members SET status = 'LEFT' WHERE group_id = ? AND user_id = ?`).run(
      groupId,
      auth.user.id,
    );

    const remaining = db
      .prepare(`SELECT user_id FROM companion_group_members WHERE group_id = ? AND status = 'ACCEPTED' ORDER BY joined_at ASC`)
      .all(groupId) as Array<{ user_id: string }>;

    if (remaining.length === 0) {
      db.prepare(`UPDATE companion_groups SET status = 'DISBANDED', updated_at = datetime('now') WHERE id = ?`).run(groupId);
    } else {
      const group = db.prepare(`SELECT leader_id FROM companion_groups WHERE id = ?`).get(groupId) as
        | { leader_id: string }
        | undefined;
      if (group?.leader_id === auth.user.id) {
        db.prepare(`UPDATE companion_groups SET leader_id = ?, updated_at = datetime('now') WHERE id = ?`).run(
          remaining[0].user_id,
          groupId,
        );
      }
    }

    res.json({ ok: true });
  });

  router.post('/companions/:groupId/transfer-leader', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const groupId = String(req.params.groupId ?? '').trim();
    const newLeaderId = String(req.body?.newLeaderId ?? '').trim();

    const group = db.prepare(`SELECT leader_id FROM companion_groups WHERE id = ? AND status = 'ACTIVE'`).get(groupId) as
      | { leader_id: string }
      | undefined;
    if (!group || group.leader_id !== auth.user.id) {
      res.status(403).json({ ok: false, message: 'Chỉ trưởng nhóm mới có thể chuyển quyền.' });
      return;
    }

    const member = db
      .prepare(`SELECT user_id FROM companion_group_members WHERE group_id = ? AND user_id = ? AND status = 'ACCEPTED'`)
      .get(groupId, newLeaderId);
    if (!member) {
      res.status(404).json({ ok: false, message: 'Thành viên mới không thuộc nhóm.' });
      return;
    }

    db.prepare(`UPDATE companion_groups SET leader_id = ?, updated_at = datetime('now') WHERE id = ?`).run(
      newLeaderId,
      groupId,
    );
    res.json({ ok: true, groupId, leaderId: newLeaderId });
  });

  /* ==========================================================================
   * 4. MODERATED EDUCATIONAL CHAT & OVERHEAD CHAT BUBBLES (V9.0 §15–§16)
   * ========================================================================== */

  router.get('/chat/quick-replies', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      safetyNotice:
        'Khung trò chuyện học tập được giám sát bởi giáo viên và nhà trường. Không chia sẻ thông tin cá nhân hoặc liên kết ngoài.',
      quickReplies: STUDENT_QUICK_REPLIES,
    });
  });

  router.get('/chat/messages', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const channelType = String(req.query.channelType ?? 'FRIEND').toUpperCase();
    const targetId = String(req.query.targetId ?? '').trim();
    const limit = Math.max(1, Math.min(50, Number(req.query.limit ?? 30)));

    let channelId = targetId;
    if (channelType === 'FRIEND') {
      const friendship = getFriendshipStatus(db, auth.user.id, targetId);
      if (!friendship || friendship.status !== 'ACCEPTED') {
        res.status(403).json({ ok: false, message: 'Chỉ xem được hội thoại giữa những học sinh đã kết bạn.' });
        return;
      }
      channelId = makeDirectChannelId(auth.user.id, targetId);
    } else if (channelType === 'COMPANION_GROUP') {
      const isMember = db
        .prepare(`SELECT user_id FROM companion_group_members WHERE group_id = ? AND user_id = ? AND status = 'ACCEPTED'`)
        .get(targetId, auth.user.id);
      if (!isMember) {
        res.status(403).json({ ok: false, message: 'Bạn không thuộc nhóm đồng hành này.' });
        return;
      }
    } else {
      res.status(400).json({ ok: false, message: 'Kênh trò chuyện không hợp lệ.' });
      return;
    }

    const rows = db
      .prepare(
        `SELECT m.id, m.channel_type, m.channel_id, m.sender_id, m.recipient_id, m.content,
                m.moderation_status, m.is_quick_reply, m.created_at, u.display_name AS sender_name
           FROM chat_messages m
           JOIN users u ON u.id = m.sender_id
          WHERE m.channel_type = ? AND m.channel_id = ? AND m.moderation_status != 'BLOCKED'
          ORDER BY m.created_at DESC
          LIMIT ?`,
      )
      .all(channelType, channelId, limit) as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      messages: rows.reverse().map((r) => ({
        id: r.id,
        channelType: r.channel_type,
        channelId: r.channel_id,
        senderId: r.sender_id,
        senderName: r.sender_name,
        recipientId: r.recipient_id,
        content: r.content,
        moderationStatus: r.moderation_status,
        isQuickReply: Boolean(r.is_quick_reply),
        createdAt: r.created_at,
      })),
    });
  });

  router.post('/chat/send', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const channelType = String(req.body?.channelType ?? 'FRIEND').toUpperCase();
    const targetId = String(req.body?.targetId ?? '').trim();
    const rawContent = String(req.body?.content ?? '');
    const roomId = typeof req.body?.roomId === 'string' ? req.body.roomId.trim() : multiplayerHub.getUserCurrentRoom(auth.user.id);

    // 1. Check user mute restriction
    const restriction = db
      .prepare(`SELECT muted_until, reason FROM chat_user_restrictions WHERE user_id = ?`)
      .get(auth.user.id) as { muted_until: string | null; reason: string | null } | undefined;

    if (restriction?.muted_until && new Date(restriction.muted_until).getTime() > Date.now()) {
      res.status(403).json({
        ok: false,
        code: 'USER_MUTED',
        message: restriction.reason || 'Tính năng trò chuyện của tài khoản đang tạm khóa theo hướng dẫn giáo viên.',
      });
      return;
    }

    // 2. Check class chat settings (chat_enabled & quick_reply_only)
    const membership = getStudentClassMembership(db, auth.user.id);
    if (membership && !membership.chatEnabled) {
      res.status(403).json({
        ok: false,
        code: 'CLASS_CHAT_DISABLED',
        message: 'Giáo viên đang tạm tắt tính năng trò chuyện của lớp trong giờ học.',
      });
      return;
    }

    const isQuickReply = (STUDENT_QUICK_REPLIES as readonly string[]).includes(rawContent.trim());
    if (membership?.quickReplyOnly && !isQuickReply) {
      res.status(403).json({
        ok: false,
        code: 'QUICK_REPLY_ONLY',
        message: 'Lớp đang bật chế độ chỉ sử dụng câu giao tiếp học tập mẫu.',
      });
      return;
    }

    // 3. Rate limit / spam check
    const rateErr = checkChatRateLimit(auth.user.id, rawContent);
    if (rateErr) {
      res.status(429).json({ ok: false, code: 'CHAT_RATE_LIMITED', message: rateErr });
      return;
    }

    // 4. Verify channel authorization & recipients
    let channelId = targetId;
    let recipientId: string | null = null;
    let allowedBubbleRecipients: string[] = [];

    if (channelType === 'FRIEND') {
      const friendship = getFriendshipStatus(db, auth.user.id, targetId);
      if (!friendship || friendship.status === 'BLOCKED') {
        res.status(403).json({ ok: false, code: 'BLOCKED_OR_NOT_FRIENDS', message: 'Không thể nhắn tin với tài khoản này.' });
        return;
      }
      if (friendship.status !== 'ACCEPTED') {
        res.status(403).json({ ok: false, code: 'NOT_FRIENDS', message: 'Hai học sinh cần kết bạn trước khi nhắn tin.' });
        return;
      }
      channelId = makeDirectChannelId(auth.user.id, targetId);
      recipientId = targetId;
      allowedBubbleRecipients = [auth.user.id, targetId];
    } else if (channelType === 'COMPANION_GROUP') {
      const members = db
        .prepare(`SELECT user_id FROM companion_group_members WHERE group_id = ? AND status = 'ACCEPTED'`)
        .all(targetId) as Array<{ user_id: string }>;
      if (!members.some((m) => m.user_id === auth.user.id)) {
        res.status(403).json({ ok: false, message: 'Bạn không thuộc nhóm đồng hành này.' });
        return;
      }
      allowedBubbleRecipients = members.map((m) => m.user_id);
    } else {
      res.status(400).json({ ok: false, message: 'Kênh trò chuyện không được hỗ trợ.' });
      return;
    }

    // 5. Server-side content moderation
    const decision = moderateMessageContent(db, rawContent);
    const messageId = generateId('msg');
    const createdAt = new Date().toISOString();

    // Always persist audit record for Teacher/Admin moderation (even BLOCKED attempts)
    db.prepare(
      `INSERT INTO chat_messages
        (id, channel_type, channel_id, sender_id, recipient_id, class_id, content, moderation_status, moderation_reason, is_quick_reply, room_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      messageId,
      channelType,
      channelId,
      auth.user.id,
      recipientId,
      membership?.classId ?? null,
      decision.cleanedText || rawContent.slice(0, 240),
      decision.status,
      decision.reason,
      isQuickReply ? 1 : 0,
      roomId ?? null,
      createdAt,
    );

    if (decision.status === 'BLOCKED') {
      res.status(422).json({
        ok: false,
        code: 'MESSAGE_MODERATION_BLOCKED',
        message: decision.reason,
      });
      return;
    }

    const messagePayload = {
      id: messageId,
      channelType,
      channelId,
      senderId: auth.user.id,
      senderName: auth.user.display_name,
      recipientId,
      content: decision.cleanedText,
      moderationStatus: decision.status,
      isQuickReply,
      createdAt,
    };

    // Deliver realtime CHAT_MESSAGE to authorized participants
    for (const uid of allowedBubbleRecipients) {
      if (uid !== auth.user.id) {
        multiplayerHub.sendToUser(uid, 'CHAT_MESSAGE', messagePayload);
      }
    }

    // Deliver temporary Overhead Chat Bubble ONLY to authorized friends/companions in the SAME room
    let bubbleDeliveredCount = 0;
    const durationMs = Math.min(6000, Math.max(4000, 3500 + decision.cleanedText.length * 35));
    if (roomId && decision.status === 'APPROVED') {
      bubbleDeliveredCount = multiplayerHub.emitOverheadBubble(allowedBubbleRecipients, {
        messageId,
        senderId: auth.user.id,
        roomId,
        text: decision.cleanedText.slice(0, 90),
        durationMs,
        createdAt,
      });
    }

    res.status(201).json({
      ok: true,
      message: messagePayload,
      bubble: roomId && decision.status === 'APPROVED' ? { durationMs, deliveredTo: bubbleDeliveredCount } : null,
    });
  });

  router.post('/chat/report', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;

    const messageId = req.body?.messageId ? String(req.body.messageId).trim() : null;
    const reportedUserId = String(req.body?.reportedUserId ?? '').trim();
    const reason = String(req.body?.reason ?? '').trim().slice(0, 240);
    if (!reportedUserId || !reason) {
      res.status(400).json({ ok: false, message: 'Vui lòng cung cấp lý do báo cáo.' });
      return;
    }

    const reportId = generateId('rep');
    db.prepare(
      `INSERT INTO chat_reports (id, message_id, reporter_id, reported_user_id, reason, status)
       VALUES (?, ?, ?, ?, ?, 'OPEN')`,
    ).run(reportId, messageId, auth.user.id, reportedUserId, reason);

    res.status(201).json({ ok: true, reportId });
  });

  /* ==========================================================================
   * 5. TEACHER & ADMIN MODERATION CONSOLES (V9.0 §17 — STRICTLY CLASS-SCOPED)
   * ========================================================================== */

  router.get('/moderation/teacher/overview', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'TEACHER' && auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Chỉ giáo viên hoặc quản trị viên được phép truy cập.' });
      return;
    }

    const requestedClassId = req.query.classId ? String(req.query.classId).trim() : null;
    const managedClasses = (
      auth.user.role === 'SUPER_ADMIN'
        ? db.prepare(`SELECT id, class_code, class_name, grade_level, chat_enabled, quick_reply_only, leaderboard_visible FROM school_classes WHERE is_active = 1`).all()
        : db
            .prepare(
              `SELECT id, class_code, class_name, grade_level, chat_enabled, quick_reply_only, leaderboard_visible
                 FROM school_classes
                WHERE is_active = 1 AND teacher_id = ?`,
            )
            .all(auth.user.id)
    ) as Array<{
      id: string;
      class_code: string;
      class_name: string;
      grade_level: number;
      chat_enabled: number;
      quick_reply_only: number;
      leaderboard_visible: number;
    }>;

    const allowedClassIds = new Set(managedClasses.map((c) => c.id));
    if (requestedClassId && !allowedClassIds.has(requestedClassId)) {
      res.status(403).json({
        ok: false,
        code: 'TEACHER_CLASS_SCOPE_DENIED',
        message: 'Giáo viên không có quyền truy cập lịch sử tương tác của lớp ngoài phạm vi phụ trách.',
      });
      return;
    }

    const targetClassIds = requestedClassId ? [requestedClassId] : [...allowedClassIds];
    if (targetClassIds.length === 0) {
      res.json({ ok: true, classes: [], messages: [], reports: [], onlineStudents: [] });
      return;
    }

    const placeholders = targetClassIds.map(() => '?').join(',');
    const messages = db
      .prepare(
        `SELECT m.id, m.channel_type, m.class_id, m.sender_id, m.content, m.moderation_status, m.moderation_reason, m.created_at,
                u.display_name AS sender_name
           FROM chat_messages m
           JOIN users u ON u.id = m.sender_id
          WHERE m.class_id IN (${placeholders})
          ORDER BY m.created_at DESC
          LIMIT 60`,
      )
      .all(...targetClassIds);

    const reports = db
      .prepare(
        `SELECT r.id, r.message_id, r.reporter_id, r.reported_user_id, r.reason, r.status, r.internal_note, r.created_at
           FROM chat_reports r
           JOIN student_class_memberships scm ON scm.student_id = r.reported_user_id
          WHERE scm.class_id IN (${placeholders})
          ORDER BY r.created_at DESC
          LIMIT 40`,
      )
      .all(...targetClassIds);

    const classStudents = db
      .prepare(
        `SELECT scm.student_id, scm.class_id, u.display_name
           FROM student_class_memberships scm
           JOIN users u ON u.id = scm.student_id
          WHERE scm.class_id IN (${placeholders})`,
      )
      .all(...targetClassIds) as Array<{ student_id: string; class_id: string; display_name: string }>;

    const onlineStudents = classStudents
      .filter((s) => multiplayerHub.isUserOnline(s.student_id))
      .map((s) => ({
        studentId: s.student_id,
        classId: s.class_id,
        nickname: s.display_name,
        currentRoom: multiplayerHub.getUserCurrentRoom(s.student_id),
      }));

    res.json({ ok: true, classes: managedClasses, messages, reports, onlineStudents });
  });

  router.post('/moderation/teacher/class-settings', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'TEACHER' && auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Không có quyền thay đổi cài đặt lớp.' });
      return;
    }

    const classId = String(req.body?.classId ?? '').trim();
    const cls = db.prepare(`SELECT id, teacher_id FROM school_classes WHERE id = ?`).get(classId) as
      | { id: string; teacher_id: string | null }
      | undefined;

    if (!cls || (auth.user.role === 'TEACHER' && cls.teacher_id !== auth.user.id)) {
      res.status(403).json({ ok: false, message: 'Giáo viên không phụ trách lớp này.' });
      return;
    }

    const chatEnabled = req.body?.chatEnabled !== undefined ? (req.body.chatEnabled ? 1 : 0) : null;
    const quickReplyOnly = req.body?.quickReplyOnly !== undefined ? (req.body.quickReplyOnly ? 1 : 0) : null;
    const leaderboardVisible =
      req.body?.leaderboardVisible !== undefined ? (req.body.leaderboardVisible ? 1 : 0) : null;

    db.prepare(
      `UPDATE school_classes
          SET chat_enabled = COALESCE(?, chat_enabled),
              quick_reply_only = COALESCE(?, quick_reply_only),
              leaderboard_visible = COALESCE(?, leaderboard_visible)
        WHERE id = ?`,
    ).run(chatEnabled, quickReplyOnly, leaderboardVisible, classId);

    writeModerationAudit(db, auth.user.id, auth.user.role, 'UPDATE_CLASS_CHAT_SETTINGS', classId, {
      chatEnabled,
      quickReplyOnly,
      leaderboardVisible,
    });
    res.json({ ok: true, classId });
  });

  router.post('/moderation/teacher/mute', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'TEACHER' && auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Không có quyền tạm khóa trò chuyện.' });
      return;
    }

    const studentId = String(req.body?.studentId ?? '').trim();
    const minutes = Math.max(0, Math.min(1440, Number(req.body?.minutes ?? 30)));
    const reason = String(req.body?.reason ?? 'Tạm khóa trò chuyện theo nhắc nhở của giáo viên.').slice(0, 200);

    if (auth.user.role === 'TEACHER') {
      const owned = db
        .prepare(
          `SELECT scm.student_id
             FROM student_class_memberships scm
             JOIN school_classes c ON c.id = scm.class_id
            WHERE scm.student_id = ? AND c.teacher_id = ?`,
        )
        .get(studentId, auth.user.id);
      if (!owned) {
        res.status(403).json({ ok: false, message: 'Học sinh không thuộc lớp giáo viên phụ trách.' });
        return;
      }
    }

    const mutedUntil = minutes > 0 ? new Date(Date.now() + minutes * 60_000).toISOString() : null;
    db.prepare(
      `INSERT INTO chat_user_restrictions (user_id, muted_until, reason, restricted_by, updated_at)
       VALUES (?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id) DO UPDATE SET muted_until = excluded.muted_until, reason = excluded.reason, restricted_by = excluded.restricted_by, updated_at = datetime('now')`,
    ).run(studentId, mutedUntil, reason, auth.user.id);

    writeModerationAudit(db, auth.user.id, auth.user.role, minutes > 0 ? 'MUTE_STUDENT' : 'UNMUTE_STUDENT', studentId, {
      minutes,
      reason,
    });
    res.json({ ok: true, studentId, mutedUntil });
  });

  router.get('/moderation/admin/overview', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Chỉ quản trị viên mới có quyền xem tổng quan kiểm duyệt.' });
      return;
    }

    const keywords = db.prepare(`SELECT * FROM moderation_keywords ORDER BY created_at DESC`).all();
    const flaggedMessages = db
      .prepare(
        `SELECT m.id, m.sender_id, m.content, m.moderation_status, m.moderation_reason, m.created_at, u.display_name AS sender_name
           FROM chat_messages m
           JOIN users u ON u.id = m.sender_id
          WHERE m.moderation_status IN ('FLAGGED', 'BLOCKED')
          ORDER BY m.created_at DESC
          LIMIT 50`,
      )
      .all();
    const reports = db.prepare(`SELECT * FROM chat_reports ORDER BY created_at DESC LIMIT 50`).all();
    const auditLogs = db.prepare(`SELECT * FROM moderation_audit_logs ORDER BY created_at DESC LIMIT 50`).all();

    res.json({ ok: true, keywords, flaggedMessages, reports, auditLogs });
  });

  router.post('/moderation/admin/keywords', (req: Request, res: Response) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    if (auth.user.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, message: 'Chỉ quản trị viên mới có thể quản lý từ khóa.' });
      return;
    }

    const keyword = String(req.body?.keyword ?? '').trim().toLowerCase();
    const severity = String(req.body?.severity ?? 'BLOCK').toUpperCase() === 'WARN' ? 'WARN' : 'BLOCK';
    if (!keyword) {
      res.status(400).json({ ok: false, message: 'Từ khóa không được để trống.' });
      return;
    }

    const id = generateId('kw');
    db.prepare(
      `INSERT INTO moderation_keywords (id, keyword, severity, is_active, created_by)
       VALUES (?, ?, ?, 1, ?)
       ON CONFLICT(keyword) DO UPDATE SET severity = excluded.severity, is_active = 1`,
    ).run(id, keyword, severity, auth.user.id);

    writeModerationAudit(db, auth.user.id, auth.user.role, 'UPSERT_MODERATION_KEYWORD', keyword, { severity });
    res.status(201).json({ ok: true, keyword, severity });
  });

  return router;
}