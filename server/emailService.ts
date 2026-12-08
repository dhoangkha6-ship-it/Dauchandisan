import type { DatabaseSync } from 'node:sqlite';
import { getSetting } from './db.ts';
import { generateId } from './security.ts';

export type TransactionalEmailType =
  | 'VERIFY_ACCOUNT'
  | 'PASSWORD_RESET'
  | 'TEACHER_APPROVED'
  | 'TEACHER_REJECTED'
  | 'ACCESS_GRANTED'
  | 'ACCESS_REVOKED'
  | 'SECURITY_NOTICE'
  | 'ADMIN_TEST';

export interface EmailDeliveryResult {
  logId: string;
  provider: string;
  deliveryStatus: 'ACCEPTED' | 'FAILED' | 'NOT_CONFIGURED';
  providerMessageId: string | null;
  errorMessage: string | null;
  honestNote: string;
}

export interface EmailProviderStatus {
  configured: boolean;
  provider: 'RESEND' | 'BREVO' | 'SMTP_RELAY' | 'NOT_CONFIGURED';
  senderName: string;
  senderAddress: string | null;
  domainVerifiedNote: string;
}

export function maskEmailAddress(email: string): string {
  const clean = email.trim().toLowerCase();
  const at = clean.indexOf('@');
  if (at <= 1) return '***';
  const local = clean.slice(0, at);
  const domain = clean.slice(at + 1);
  const shown = local.length <= 2 ? `${local[0]}*` : `${local[0]}***${local[local.length - 1]}`;
  return `${shown}@${domain}`;
}

export function getEmailProviderStatus(db: DatabaseSync): EmailProviderStatus {
  const senderName = getSetting(db, 'email_sender_name') || 'Dấu chân di sản';
  const senderAddress = (process.env.EMAIL_FROM ?? '').trim() || null;

  if (process.env.RESEND_API_KEY && senderAddress) {
    return {
      configured: true,
      provider: 'RESEND',
      senderName,
      senderAddress,
      domainVerifiedNote: 'Đã phát hiện cấu hình Resend API phía máy chủ. Trạng thái xác minh tên miền phụ thuộc bảng điều khiển Resend.',
    };
  }
  if (process.env.BREVO_API_KEY && senderAddress) {
    return {
      configured: true,
      provider: 'BREVO',
      senderName,
      senderAddress,
      domainVerifiedNote: 'Đã phát hiện cấu hình Brevo API phía máy chủ. Trạng thái xác minh tên miền phụ thuộc bảng điều khiển Brevo.',
    };
  }
  if (process.env.SMTP_RELAY_URL && senderAddress) {
    return {
      configured: true,
      provider: 'SMTP_RELAY',
      senderName,
      senderAddress,
      domainVerifiedNote: 'Đã phát hiện cấu hình SMTP Relay phía máy chủ.',
    };
  }
  return {
    configured: false,
    provider: 'NOT_CONFIGURED',
    senderName,
    senderAddress,
    domainVerifiedNote:
      'Chưa thiết lập biến môi trường gửi email (RESEND_API_KEY / BREVO_API_KEY / SMTP_RELAY_URL và EMAIL_FROM). Hệ thống không giả lập gửi email thành công.',
  };
}

function buildBrandedHtml(params: {
  title: string;
  bodyParagraphs: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  footnote?: string;
}): string {
  const paragraphsHtml = params.bodyParagraphs
    .map((p) => `<p style="margin:0 0 14px;color:#2c3a34;font-size:15px;line-height:1.65;">${p}</p>`)
    .join('');

  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin:24px 0;text-align:center;">
          <a href="${params.ctaUrl}" style="display:inline-block;background:#28483E;color:#F5EFE0;text-decoration:none;font-weight:700;font-size:14px;padding:14px 28px;border-radius:12px;border:1px solid #D6B267;letter-spacing:0.04em;">
            ${params.ctaLabel}
          </a>
        </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:24px;background:#F5EFE0;font-family:'Be Vietnam Pro',Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border-radius:18px;border:1px solid #D6B267;overflow:hidden;">
    <tr>
      <td style="background:#28483E;padding:22px 28px;text-align:left;border-bottom:3px solid #D6B267;">
        <div style="font-family:Georgia,serif;font-size:20px;font-weight:700;color:#F5EFE0;letter-spacing:0.03em;">DẤU CHÂN DI SẢN</div>
        <div style="font-size:12px;color:#D6B267;margin-top:4px;">Mỗi bước chân, một câu chuyện lịch sử.</div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        <h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:20px;color:#28483E;">${params.title}</h1>
        ${paragraphsHtml}
        ${ctaHtml}
        ${params.footnote ? `<p style="margin:18px 0 0;font-size:12px;color:#687770;line-height:1.5;">${params.footnote}</p>` : ''}
      </td>
    </tr>
    <tr>
      <td style="background:#FAF6EC;padding:16px 28px;border-top:1px solid #E7DCC5;font-size:12px;color:#6E5A3B;">
        <strong>DẤU CHÂN DI SẢN</strong> · Mỗi bước chân, một câu chuyện lịch sử.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendTransactionalEmail(
  db: DatabaseSync,
  params: {
    toEmail: string;
    emailType: TransactionalEmailType;
    subject: string;
    html: string;
    text: string;
  },
): Promise<EmailDeliveryResult> {
  const status = getEmailProviderStatus(db);
  const logId = generateId('EML');
  const now = new Date().toISOString();
  const masked = maskEmailAddress(params.toEmail);

  const persistLog = (
    deliveryStatus: 'ACCEPTED' | 'FAILED' | 'NOT_CONFIGURED',
    providerMessageId: string | null,
    errorMessage: string | null,
  ) => {
    db.prepare(
      `INSERT INTO email_delivery_logs
        (id, recipient_masked, email_type, subject, provider, delivery_status, provider_message_id, error_message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      logId,
      masked,
      params.emailType,
      params.subject.slice(0, 160),
      status.provider,
      deliveryStatus,
      providerMessageId,
      errorMessage ? errorMessage.slice(0, 300) : null,
      now,
    );
  };

  if (!status.configured || !status.senderAddress) {
    const err =
      'Chưa cấu hình dịch vụ gửi email thật (cần RESEND_API_KEY / BREVO_API_KEY / SMTP_RELAY_URL và EMAIL_FROM).';
    persistLog('NOT_CONFIGURED', null, err);
    return {
      logId,
      provider: status.provider,
      deliveryStatus: 'NOT_CONFIGURED',
      providerMessageId: null,
      errorMessage: err,
      honestNote: 'Yêu cầu đã được ghi nhận, nhưng máy chủ chưa có cấu hình SMTP/Email API nên chưa thể phát thư thực tế.',
    };
  }

  try {
    if (status.provider === 'RESEND') {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `${status.senderName} <${status.senderAddress}>`,
          to: [params.toEmail],
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!resp.ok) {
        const msg = json.message || `Resend HTTP ${resp.status}`;
        persistLog('FAILED', null, msg);
        return {
          logId,
          provider: 'RESEND',
          deliveryStatus: 'FAILED',
          providerMessageId: null,
          errorMessage: msg,
          honestNote: 'Nhà cung cấp email từ chối yêu cầu gửi.',
        };
      }
      persistLog('ACCEPTED', json.id ?? null, null);
      return {
        logId,
        provider: 'RESEND',
        deliveryStatus: 'ACCEPTED',
        providerMessageId: json.id ?? null,
        errorMessage: null,
        honestNote: 'Yêu cầu đã được nhà cung cấp Resend chấp nhận (chưa có webhook xác nhận đã vào hộp thư đến).',
      };
    }

    if (status.provider === 'BREVO') {
      const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': String(process.env.BREVO_API_KEY),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: status.senderName, email: status.senderAddress },
          to: [{ email: params.toEmail }],
          subject: params.subject,
          htmlContent: params.html,
          textContent: params.text,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as { messageId?: string; message?: string };
      if (!resp.ok) {
        const msg = json.message || `Brevo HTTP ${resp.status}`;
        persistLog('FAILED', null, msg);
        return {
          logId,
          provider: 'BREVO',
          deliveryStatus: 'FAILED',
          providerMessageId: null,
          errorMessage: msg,
          honestNote: 'Nhà cung cấp Brevo từ chối yêu cầu gửi.',
        };
      }
      persistLog('ACCEPTED', json.messageId ?? null, null);
      return {
        logId,
        provider: 'BREVO',
        deliveryStatus: 'ACCEPTED',
        providerMessageId: json.messageId ?? null,
        errorMessage: null,
        honestNote: 'Yêu cầu đã được nhà cung cấp Brevo chấp nhận.',
      };
    }

    // Custom SMTP Relay endpoint
    const resp = await fetch(String(process.env.SMTP_RELAY_URL), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.SMTP_RELAY_TOKEN
          ? { Authorization: `Bearer ${process.env.SMTP_RELAY_TOKEN}` }
          : {}),
      },
      body: JSON.stringify({
        fromName: status.senderName,
        fromEmail: status.senderAddress,
        to: params.toEmail,
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });
    if (!resp.ok) {
      const msg = `SMTP Relay HTTP ${resp.status}`;
      persistLog('FAILED', null, msg);
      return {
        logId,
        provider: 'SMTP_RELAY',
        deliveryStatus: 'FAILED',
        providerMessageId: null,
        errorMessage: msg,
        honestNote: 'Dịch vụ SMTP Relay trả về lỗi.',
      };
    }
    const json = (await resp.json().catch(() => ({}))) as { messageId?: string };
    persistLog('ACCEPTED', json.messageId ?? null, null);
    return {
      logId,
      provider: 'SMTP_RELAY',
      deliveryStatus: 'ACCEPTED',
      providerMessageId: json.messageId ?? null,
      errorMessage: null,
      honestNote: 'Yêu cầu đã được SMTP Relay tiếp nhận.',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error';
    persistLog('FAILED', null, msg);
    return {
      logId,
      provider: status.provider,
      deliveryStatus: 'FAILED',
      providerMessageId: null,
      errorMessage: msg,
      honestNote: 'Không thể kết nối tới máy chủ dịch vụ email.',
    };
  }
}

export async function sendPasswordResetEmail(
  db: DatabaseSync,
  toEmail: string,
  resetUrl: string,
  expiryMinutes = 30,
): Promise<EmailDeliveryResult> {
  const subject = '[DẤU CHÂN DI SẢN] Hướng dẫn đặt lại mật khẩu';
  const html = buildBrandedHtml({
    title: 'Hướng dẫn đặt lại mật khẩu',
    bodyParagraphs: [
      'Xin chào,',
      'Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn trên <strong>DẤU CHÂN DI SẢN</strong>.',
      'Vui lòng sử dụng liên kết bên dưới để thiết lập mật khẩu mới và tiếp tục hành trình khám phá di sản.',
    ],
    ctaLabel: 'ĐẶT LẠI MẬT KHẨU',
    ctaUrl: resetUrl,
    footnote: `Liên kết chỉ có hiệu lực một lần trong vòng ${expiryMinutes} phút. Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.`,
  });
  const text = [
    'Xin chào,',
    '',
    'Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn trên DẤU CHÂN DI SẢN.',
    'Vui lòng mở liên kết bên dưới để thiết lập mật khẩu mới:',
    resetUrl,
    '',
    `Liên kết chỉ có hiệu lực một lần trong vòng ${expiryMinutes} phút.`,
    'Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.',
    '',
    'DẤU CHÂN DI SẢN — Mỗi bước chân, một câu chuyện lịch sử.',
  ].join('\n');

  return sendTransactionalEmail(db, {
    toEmail,
    emailType: 'PASSWORD_RESET',
    subject,
    html,
    text,
  });
}

export async function sendAccountLifecycleEmail(
  db: DatabaseSync,
  params: {
    toEmail: string;
    emailType: Exclude<TransactionalEmailType, 'PASSWORD_RESET'>;
    title: string;
    paragraphs: string[];
    ctaLabel?: string;
    ctaUrl?: string;
  },
): Promise<EmailDeliveryResult> {
  const subject = `[DẤU CHÂN DI SẢN] ${params.title}`;
  const html = buildBrandedHtml({
    title: params.title,
    bodyParagraphs: params.paragraphs,
    ctaLabel: params.ctaLabel,
    ctaUrl: params.ctaUrl,
  });
  const text = `${params.title}\n\n${params.paragraphs.join('\n\n')}\n\nDẤU CHÂN DI SẢN — Mỗi bước chân, một câu chuyện lịch sử.`;
  return sendTransactionalEmail(db, {
    toEmail: params.toEmail,
    emailType: params.emailType,
    subject,
    html,
    text,
  });
}
