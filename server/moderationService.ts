import type { DatabaseSync } from 'node:sqlite';

export const STUDENT_QUICK_REPLIES = [
  'Bạn có muốn khám phá cùng mình không?',
  'Mình tìm thấy một hiện vật rồi!',
  'Bạn có gợi ý cho mật thư này không?',
  'Chúng ta đến trạm tiếp theo nhé!',
  'Mình chưa hiểu nhiệm vụ này.',
  'Cảm ơn bạn đã hỗ trợ!',
] as const;

export interface ModerationDecision {
  status: 'APPROVED' | 'FLAGGED' | 'BLOCKED';
  reason: string | null;
  cleanedText: string;
}

const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const URL_REGEX = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|vn|net|org|io|gg|xyz|edu)\b)/i;
const PHONE_REGEX = /(?:\+84|0)(?:[\s.-]?\d){8,10}\b/;

/** Per-user sliding window chat flood detector (in-memory, zero DB bloat). */
const chatRateMap = new Map<string, { timestamps: number[]; lastText: string }>();

export function checkChatRateLimit(userId: string, text: string, nowMs = Date.now()): string | null {
  const windowMs = 15_000;
  const maxMessages = 8;
  const entry = chatRateMap.get(userId) ?? { timestamps: [], lastText: '' };
  entry.timestamps = entry.timestamps.filter((t) => nowMs - t < windowMs);

  if (entry.timestamps.length >= maxMessages) {
    return 'Bạn đang gửi tin nhắn quá nhanh. Vui lòng chờ vài giây rồi thử lại.';
  }
  const normalized = text.trim().toLowerCase();
  if (
    entry.timestamps.length >= 2 &&
    entry.lastText === normalized &&
    nowMs - entry.timestamps[entry.timestamps.length - 1] < 4_000
  ) {
    return 'Vui lòng không gửi lặp lại cùng một tin nhắn liên tiếp.';
  }

  entry.timestamps.push(nowMs);
  entry.lastText = normalized;
  chatRateMap.set(userId, entry);
  return null;
}

/**
 * Deterministic server-side moderation (V9.0 §17 — zero paid AI API cost).
 * Blocks external links, emails, phone numbers, and configured BLOCK keywords;
 * flags WARN keywords for teacher/admin review without automatic punishment.
 */
export function moderateMessageContent(db: DatabaseSync, rawText: string): ModerationDecision {
  const cleanedText = rawText.replace(/\s+/g, ' ').trim();
  if (!cleanedText) {
    return { status: 'BLOCKED', reason: 'Nội dung tin nhắn không được để trống.', cleanedText: '' };
  }
  if (cleanedText.length > 240) {
    return {
      status: 'BLOCKED',
      reason: 'Tin nhắn tối đa 240 ký tự để giữ hội thoại gọn gàng.',
      cleanedText: cleanedText.slice(0, 240),
    };
  }
  if (URL_REGEX.test(cleanedText)) {
    return {
      status: 'BLOCKED',
      reason: 'Không được gửi liên kết ngoài trong khung trò chuyện học tập.',
      cleanedText,
    };
  }
  if (EMAIL_REGEX.test(cleanedText)) {
    return {
      status: 'BLOCKED',
      reason: 'Không chia sẻ địa chỉ email cá nhân trong khung trò chuyện.',
      cleanedText,
    };
  }
  if (PHONE_REGEX.test(cleanedText)) {
    return {
      status: 'BLOCKED',
      reason: 'Không chia sẻ số điện thoại cá nhân trong khung trò chuyện.',
      cleanedText,
    };
  }

  const lower = cleanedText.toLowerCase();
  const keywords = db
    .prepare(`SELECT keyword, severity FROM moderation_keywords WHERE is_active = 1`)
    .all() as Array<{ keyword: string; severity: 'WARN' | 'BLOCK' }>;

  for (const kw of keywords) {
    if (kw.keyword && lower.includes(kw.keyword.toLowerCase())) {
      if (kw.severity === 'BLOCK') {
        return {
          status: 'BLOCKED',
          reason: 'Tin nhắn chứa từ ngữ không phù hợp với môi trường học tập.',
          cleanedText,
        };
      }
      return {
        status: 'FLAGGED',
        reason: `Cần giáo viên xem xét (từ khóa cảnh báo: "${kw.keyword}").`,
        cleanedText,
      };
    }
  }

  return { status: 'APPROVED', reason: null, cleanedText };
}
