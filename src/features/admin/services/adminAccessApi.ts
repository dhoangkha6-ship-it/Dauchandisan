import { useSessionStore } from '../../../stores/sessionStore';

async function adminFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const token = useSessionStore.getState().accessToken;
  const resp = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const data = (await resp.json().catch(() => ({}))) as T & { ok?: boolean; message?: string };
  if (!resp.ok) {
    throw new Error(data.message || `Yêu cầu thất bại (${resp.status})`);
  }
  return data;
}

export interface AccessCodeItem {
  id: string;
  maskedCode: string;
  label: string;
  codeType: 'PERSONAL' | 'CLASSROOM' | 'TEACHER' | 'DEMO' | 'SESSION';
  targetRole: 'STUDENT' | 'TEACHER';
  classId: string | null;
  className: string | null;
  classCode?: string | null;
  gradeLevel?: number | null;
  allowedEmailsCount: number;
  maxUses: number;
  usedCount: number;
  startsAt: string | null;
  registrationExpiresAt: string | null;
  accessDurationDays: number | null;
  status: 'DRAFT' | 'ACTIVE' | 'EXHAUSTED' | 'EXPIRED' | 'LOCKED' | 'REVOKED';
  notes: string;
  creatorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AccessPolicyConfig {
  registrationPolicy: 'ACCESS_CODE_REQUIRED' | 'ADMIN_ONLY' | 'CLOSED' | 'OPEN';
  loginMode: 'ONE_TIME_ACTIVATION' | 'SESSION_CODE_PER_LOGIN';
  teacherCodeRequired: boolean;
  teacherApprovalRequired: boolean;
  legacyUnmigratedCount: number;
}

export interface EmailSettingsResponse {
  ok: boolean;
  providerStatus: {
    configured: boolean;
    provider: 'RESEND' | 'BREVO' | 'SMTP_RELAY' | 'NOT_CONFIGURED';
    senderName: string;
    senderAddress: string | null;
    domainVerifiedNote: string;
  };
  logs: Array<{
    id: string;
    recipientMasked: string;
    emailType: string;
    subject: string;
    provider: string;
    deliveryStatus: 'ACCEPTED' | 'FAILED' | 'NOT_CONFIGURED';
    providerMessageId: string | null;
    errorMessage: string | null;
    createdAt: string;
  }>;
}

export interface AdminExtendedOverview {
  ok: boolean;
  classes: Array<{
    classId: string;
    classCode?: string;
    className: string;
    gradeLevel?: number | null;
    gradeBand: string;
    joinCode: string;
    schoolId?: string;
    schoolYear: string;
    academicYear?: string;
    teacherIds?: string[];
    teacherName: string;
    studentCount: number;
    assignmentCount: number;
    isActive?: boolean;
    createdAt: string;
  }>;
  stationStats: Array<{
    stationId: string;
    startedCount: number;
    completedCount: number;
  }>;
  aiStats: Array<{
    featureType: string;
    count: number;
    lastUsed: string | null;
  }>;
  accessSummary: {
    totalCodes: number;
    activeCodes: number;
    totalRedemptions: number;
  };
}

export const adminAccessApi = {
  listAccessCodes: () => adminFetch<{ ok: boolean; items: AccessCodeItem[] }>('/api/admin/access-codes'),
  createAccessCode: (body: {
    label: string;
    codeType: AccessCodeItem['codeType'];
    targetRole: 'STUDENT' | 'TEACHER';
    prefix?: string;
    customCode?: string;
    classId?: string | null;
    maxUses?: number;
    registrationExpiresAt?: string | null;
    accessDurationDays?: number | null;
    allowedEmails?: string[];
    notes?: string;
    count?: number;
  }) =>
    adminFetch<{
      ok: boolean;
      message: string;
      created: Array<{
        id: string;
        rawCode: string;
        maskedCode: string;
        label: string;
        codeType: string;
        targetRole: string;
        classId?: string | null;
        className?: string | null;
        gradeLevel?: number | null;
        maxUses: number;
        inviteLinkPath: string;
      }>;
    }>('/api/admin/access-codes', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  generateAllClassCodes: (body?: {
    maxUses?: number;
    accessDurationDays?: number | null;
    registrationExpiresAt?: string | null;
    labelSuffix?: string;
    notes?: string;
  }) =>
    adminFetch<{
      ok: boolean;
      message: string;
      created: Array<{
        id: string;
        rawCode: string;
        maskedCode: string;
        label: string;
        codeType: string;
        targetRole: string;
        classId: string;
        classCode: string;
        className: string;
        gradeLevel: number;
        maxUses: number;
        inviteLinkPath: string;
      }>;
    }>('/api/admin/access-codes/generate-all-classes', {
      method: 'POST',
      body: JSON.stringify(body ?? {}),
    }),
  updateAccessCode: (
    id: string,
    body: {
      status?: 'ACTIVE' | 'LOCKED' | 'REVOKED';
      maxUses?: number;
      registrationExpiresAt?: string | null;
      notes?: string;
    },
  ) =>
    adminFetch<{ ok: boolean; message: string }>(`/api/admin/access-codes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  getRedemptions: (id: string) =>
    adminFetch<{
      ok: boolean;
      items: Array<{
        id: string;
        userId: string;
        displayName: string;
        loginIdentifier: string;
        role: string;
        classCode: string | null;
        accessStatus: string;
        redeemedAt: string;
        status: string;
      }>;
    }>(`/api/admin/access-codes/${encodeURIComponent(id)}/redemptions`),
  revokeUsersByCode: (id: string, body: { dryRun?: boolean; reason?: string }) =>
    adminFetch<{ ok: boolean; dryRun?: boolean; affectedCount: number; message: string }>(
      `/api/admin/access-codes/${encodeURIComponent(id)}/revoke-users`,
      { method: 'POST', body: JSON.stringify(body) },
    ),
  manageAccessGrants: (body: {
    action:
      | 'REVOKE_USERS'
      | 'RESTORE_USERS'
      | 'EXTEND_USERS'
      | 'MIGRATE_LEGACY_GRANT'
      | 'MIGRATE_LEGACY_REQUIRE_CODE';
    userIds?: string[];
    extraDays?: number;
    reason?: string;
    dryRun?: boolean;
  }) =>
    adminFetch<{ ok: boolean; dryRun?: boolean; affectedCount: number; message: string }>(
      '/api/admin/access-grants/manage',
      { method: 'POST', body: JSON.stringify(body) },
    ),
  getAccessSettings: () => adminFetch<{ ok: boolean } & AccessPolicyConfig>('/api/admin/access-settings'),
  updateAccessSettings: (body: Partial<Omit<AccessPolicyConfig, 'legacyUnmigratedCount'>>) =>
    adminFetch<{ ok: boolean; message: string }>('/api/admin/access-settings', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  getEmailSettings: () => adminFetch<EmailSettingsResponse>('/api/admin/email-settings'),
  updateEmailSenderName: (senderName: string) =>
    adminFetch<{ ok: boolean; message: string }>('/api/admin/email-settings', {
      method: 'PUT',
      body: JSON.stringify({ senderName }),
    }),
  sendTestEmail: (toEmail: string) =>
    adminFetch<{ ok: boolean; result: { deliveryStatus: string; honestNote: string; errorMessage: string | null } }>(
      '/api/admin/email-settings/test',
      { method: 'POST', body: JSON.stringify({ toEmail }) },
    ),
  getExtendedOverview: () => adminFetch<AdminExtendedOverview>('/api/admin/overview-extended'),
};
