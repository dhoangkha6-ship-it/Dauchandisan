import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { GoogleGenAI } from '@google/genai';
import { authenticateBearerRequest } from './authRoutes.ts';
import { createNotification } from './accessControlService.ts';
import { generateId, SlidingWindowRateLimiter } from './security.ts';

const aiLimiter = new SlidingWindowRateLimiter(12, 10 * 60 * 1000);

/**
 * V3.0 Shared Platform Routes (`/api/platform/*`):
 * - Shared Notification Center (Student / Teacher / Super Admin) with dedupe_key.
 * - Real Teacher AI Education Assistant (server-side GEMINI_API_KEY, anonymized data, honest 422 when unconfigured — ZERO canned fake AI!).
 * - Student Classroom Join (`POST /api/platform/join-class`) strictly separate from website access codes.
 */
export function createPlatformRouter(db: DatabaseSync): Router {
  const router = Router();

  // GET /api/platform/notifications
  router.get('/notifications', (req: Request, res: Response) => {
    const auth = authenticateBearerRequest(db, req, { allowUnactivatedAccess: true });
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return;
    }

    const rows = db
      .prepare(
        `SELECT id, category, title, message, link_route, is_read, created_at
         FROM notifications
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 50`,
      )
      .all(auth.context.user.id) as Array<Record<string, unknown>>;

    const unreadCount = rows.filter((r) => Number(r.is_read) === 0).length;
    res.json({
      ok: true,
      unreadCount,
      notifications: rows.map((r) => ({
        id: String(r.id),
        category: String(r.category),
        title: String(r.title),
        message: String(r.message),
        linkRoute: typeof r.link_route === 'string' ? r.link_route : null,
        isRead: Number(r.is_read) > 0,
        createdAt: String(r.created_at),
      })),
    });
  });

  // POST /api/platform/notifications/:id/read
  router.post('/notifications/:id/read', (req: Request, res: Response) => {
    const auth = authenticateBearerRequest(db, req, { allowUnactivatedAccess: true });
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return;
    }
    const id = String(req.params.id ?? '').trim();
    db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`).run(
      id,
      auth.context.user.id,
    );
    res.json({ ok: true });
  });

  // POST /api/platform/notifications/read-all
  router.post('/notifications/read-all', (req: Request, res: Response) => {
    const auth = authenticateBearerRequest(db, req, { allowUnactivatedAccess: true });
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return;
    }
    db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0`).run(
      auth.context.user.id,
    );
    res.json({ ok: true });
  });

  // POST /api/platform/join-class — Student joins a Teacher's classroom via classroom join code (requires already-granted website access!)
  router.post('/join-class', (req: Request, res: Response) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return;
    }
    const user = auth.context.user;
    if (user.role !== 'STUDENT') {
      res.status(403).json({ ok: false, message: 'Chỉ tài khoản học sinh mới tham gia lớp học bằng mã lớp.' });
      return;
    }
    const joinCode = String((req.body as Record<string, unknown> | undefined)?.joinCode ?? '')
      .trim()
      .toUpperCase();

    const cls = db
      .prepare(`SELECT class_id, teacher_user_id, class_name, grade_band, join_code FROM teacher_classes WHERE UPPER(join_code) = ?`)
      .get(joinCode) as
      | { class_id: string; teacher_user_id: string; class_name: string; grade_band: string; join_code: string }
      | undefined;

    if (!cls) {
      res.status(404).json({
        ok: false,
        code: 'CLASS_NOT_FOUND',
        message: 'Không tìm thấy lớp học với mã tham gia này. Lưu ý: Mã lớp khác với Mã truy cập website.',
      });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`UPDATE users SET class_code = ?, updated_at = ? WHERE id = ?`).run(
      cls.join_code,
      now,
      user.id,
    );

    createNotification(db, {
      userId: cls.teacher_user_id,
      category: 'STUDENT_JOINED_CLASS',
      title: `Học sinh mới tham gia lớp ${cls.class_name}`,
      message: `${user.display_name} vừa tham gia lớp ${cls.class_name} (${cls.join_code}).`,
      linkRoute: `/teacher/classes/${cls.class_id}`,
      dedupeKey: `join:${cls.class_id}:${user.id}`,
    });

    res.json({
      ok: true,
      message: `Đã tham gia lớp ${cls.class_name} (${cls.join_code}) thành công!`,
      classroom: {
        classId: cls.class_id,
        className: cls.class_name,
        gradeBand: cls.grade_band,
        joinCode: cls.join_code,
      },
    });
  });

  // GET /api/platform/ai/status — Honest server-side AI readiness check
  router.get('/ai/status', (req: Request, res: Response) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return;
    }
    const configured = Boolean((process.env.GEMINI_API_KEY ?? '').trim());
    res.json({
      ok: true,
      configured,
      provider: configured ? 'GOOGLE_GEMINI' : 'NOT_CONFIGURED',
      model: configured ? process.env.GEMINI_MODEL || 'gemini-2.5-flash' : null,
      note: configured
        ? 'API Gemini phía máy chủ đã sẵn sàng. Mọi nội dung do AI đề xuất đều ở trạng thái bản nháp chờ giáo viên duyệt.'
        : 'Chưa thiết lập GEMINI_API_KEY trong biến môi trường máy chủ. Hệ thống tuyệt đối không giả lập AI bằng câu trả lời viết sẵn.',
    });
  });

  // POST /api/platform/ai/teacher-assist — Real Server-Side Gemini AI Assistant for Teachers/Admins
  router.post('/ai/teacher-assist', async (req: Request, res: Response) => {
    const auth = authenticateBearerRequest(db, req);
    if (!auth.ok) {
      res.status(auth.status).json({ ok: false, code: auth.code, message: auth.message });
      return;
    }
    const actor = auth.context.user;
    if (actor.role !== 'TEACHER' && actor.role !== 'SUPER_ADMIN') {
      res.status(403).json({ ok: false, code: 'FORBIDDEN_ROLE', message: 'Chỉ giáo viên hoặc quản trị viên được dùng Trợ lý AI giáo viên.' });
      return;
    }

    const rate = aiLimiter.check(`ai:${actor.id}`);
    if (!rate.allowed) {
      res.status(429).json({
        ok: false,
        code: 'AI_RATE_LIMITED',
        message: `Bạn đã vượt giới hạn tần suất gọi Trợ lý AI. Vui lòng thử lại sau ${rate.retryAfterSeconds} giây.`,
      });
      return;
    }

    const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
    const body = (req.body ?? {}) as Record<string, unknown>;
    const featureType = String(body.featureType ?? 'GENERATE_QUESTIONS').trim().toUpperCase();
    const gradeBand = String(body.gradeBand ?? 'GRADE_7').trim();
    const stationId = String(body.stationId ?? 'HUE-02').trim();
    const topic = String(body.topic ?? '').trim().slice(0, 200);
    const details = String(body.details ?? '').trim().slice(0, 800);
    const now = new Date().toISOString();

    if (!apiKey) {
      db.prepare(
        `INSERT INTO ai_usage_logs (id, user_id, role, feature_type, prompt_summary, provider, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'NOT_CONFIGURED', 'BLOCKED_NO_KEY', ?)`,
      ).run(generateId('AIU'), actor.id, actor.role, featureType, topic || stationId, now);

      res.status(422).json({
        ok: false,
        code: 'AI_KEY_NOT_CONFIGURED',
        message:
          'Chưa cấu hình GEMINI_API_KEY trên máy chủ nên Trợ lý AI thực tế chưa thể tạo nội dung. Vui lòng thiết lập biến môi trường GEMINI_API_KEY (hệ thống không sử dụng câu trả lời viết sẵn giả lập AI).',
      });
      return;
    }

    aiLimiter.recordAttempt(`ai:${actor.id}`);
    const modelName = (process.env.GEMINI_MODEL ?? '').trim() || 'gemini-2.5-flash';

    const systemInstruction = [
      'Bạn là Trợ lý sư phạm Giáo dục địa phương Huế (Lớp 6, 7, 8) cho hệ thống DẤU CHÂN DI SẢN.',
      'TUYỆT ĐỐI không bịa đặt niên đại, nhân vật, trích dẫn hay tên địa danh lịch sử.',
      'Phân biệt rõ thông tin dựa trên sách Giáo dục địa phương Huế với gợi ý sư phạm mở rộng.',
      'Mọi nội dung trả về là BẢN NHÁP để giáo viên kiểm duyệt trước khi sử dụng; không gửi hoặc suy diễn dữ liệu cá nhân học sinh.',
    ].join(' ');

    const userPrompt = [
      `Yêu cầu: ${featureType}`,
      `Khối lớp: ${gradeBand} | Trạm di sản: ${stationId}`,
      `Chủ đề: ${topic || 'Di sản lịch sử – văn hóa Huế'}`,
      details ? `Chi tiết bổ sung (đã ẩn danh): ${details}` : '',
      'Trả lời bằng tiếng Việt rõ ràng, cấu trúc gạch đầu dòng sư phạm theo mô hình 5K.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: modelName,
        contents: userPrompt,
        config: { systemInstruction },
      });
      const text = response.text?.trim() || '';

      db.prepare(
        `INSERT INTO ai_usage_logs (id, user_id, role, feature_type, prompt_summary, provider, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'SUCCESS', ?)`,
      ).run(generateId('AIU'), actor.id, actor.role, featureType, topic || stationId, modelName, now);

      res.json({
        ok: true,
        provider: 'GOOGLE_GEMINI',
        model: modelName,
        draftStatus: 'DRAFT_PENDING_TEACHER_REVIEW',
        content: text,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI provider error';
      db.prepare(
        `INSERT INTO ai_usage_logs (id, user_id, role, feature_type, prompt_summary, provider, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'FAILED', ?)`,
      ).run(generateId('AIU'), actor.id, actor.role, featureType, topic || stationId, modelName, now);

      res.status(502).json({
        ok: false,
        code: 'AI_PROVIDER_ERROR',
        message: `Không thể gọi dịch vụ AI Gemini: ${msg}`,
      });
    }
  });

  return router;
}
