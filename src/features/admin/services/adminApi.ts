import { useSessionStore } from '../../../stores/sessionStore';

export type ActivityClassification =
  | 'RECENTLY_ACTIVE'
  | 'INACTIVE'
  | 'NEVER_LOGGED_IN'
  | 'SUSPENDED';

export interface AdminDashboardResponse {
  ok: boolean;
  meta: {
    range: 'today' | '7d' | '30d' | 'custom';
    fromDate: string;
    toDate: string;
    recentActivityMinutes: number;
    generatedAt: string;
  };
  kpis: {
    totalUsers: number;
    totalStudents: number;
    totalTeachers: number;
    totalSuperAdmins: number;
    pendingTeachers: number;
    activeUsers: number;
    suspendedUsers: number;
    recentlyActiveUsers: number;
    totalLoginsToday: number;
    failedLoginsToday: number;
    newUsersInRange: number;
    totalLoginsInRange: number;
    activeSessionsCount: number;
    studentsWithCharacter: number;
    studentsWithoutCharacter: number;
    characterCompletionRate: number;
    schoolIntroStartedCount: number;
    teacherMetCount: number;
    teacherDialogueCompletedCount: number;
    schoolIntroCompletedCount: number;
    libraryUnlockedCount: number;
    libraryVisitedCount: number;
    passportIssuedCount: number;
    libraryCompletedCount: number;
    worldMapUnlockedCount: number;
    onboardingCompletionRate: number;
  };
  charts: {
    dailyLogins: Array<{ date: string; success: number; failed: number }>;
    accountGrowth: Array<{ date: string; students: number; teachers: number; total: number }>;
    roleDistribution: Array<{ role: string; label: string; count: number }>;
    activityDistribution: Array<{ status: ActivityClassification; label: string; count: number }>;
    characterCompletion: Array<{ status: 'CREATED' | 'PENDING'; label: string; count: number }>;
  };
}

export interface AdminUserItem {
  id: string;
  loginIdentifier: string;
  email: string | null;
  displayName: string;
  role: 'STUDENT' | 'TEACHER' | 'SUPER_ADMIN';
  accountStatus: 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED' | 'REJECTED';
  organization: string | null;
  classCode: string | null;
  characterCreated: boolean | null;
  characterDisplayName: string | null;
  characterGender: 'MALE' | 'FEMALE' | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  lastSeenAt: string | null;
  lastRoute: string | null;
  activeSessions: number;
  activityState: ActivityClassification;
}

export interface AdminUsersResponse {
  ok: boolean;
  items: AdminUserItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  recentActivityMinutes: number;
}

export interface AdminSerializedCharacter {
  id: string;
  userId: string;
  displayName: string;
  baseCharacterId: 'student_boy_default' | 'student_girl_default';
  gender: 'MALE' | 'FEMALE';
  skinToneId: 'skin_natural' | 'skin_warm' | 'skin_bright';
  hairStyleId: 'hair_default';
  hairColorId: 'hair_chestnut' | 'hair_dark_espresso' | 'hair_warm_amber';
  faceId: 'face_cheerful' | 'face_curious' | 'face_determined';
  outfitId: 'uniform_default';
  accessoryIds: string[];
  animationProfileId: 'student_idle_v1';
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserDetailResponse {
  ok: boolean;
  user: AdminUserItem & {
    onboarding: {
      characterCreated: boolean;
      schoolIntroStarted: boolean;
      teacherMet: boolean;
      dialogueCompleted: boolean;
      schoolIntroCompleted: boolean;
      libraryUnlocked: boolean;
      libraryIntroStarted: boolean;
      passportReceived: boolean;
      libraryIntroCompleted: boolean;
      worldMapUnlocked: boolean;
    } | null;
  };
  character: AdminSerializedCharacter | null;
  schoolProgress?: {
    activeSceneId: string;
    currentMissionId: string;
    missionStatus: string;
    schoolIntroStarted: boolean;
    teacherMet: boolean;
    dialogueCompleted: boolean;
    schoolIntroCompleted: boolean;
    libraryUnlocked: boolean;
    updatedAt: string | null;
  } | null;
  libraryProgress?: {
    activeSceneId: string;
    currentMissionId: string;
    missionStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'PASSPORT_ISSUED' | 'COMPLETED';
    libraryIntroStarted: boolean;
    librarianMet: boolean;
    dialogueCompleted: boolean;
    passportReceived: boolean;
    rulesReviewed: boolean;
    libraryIntroCompleted: boolean;
    worldMapUnlocked: boolean;
    updatedAt: string | null;
  } | null;
  passport?: {
    passportId: string;
    userId: string;
    explorerCode: string;
    status: 'NOT_ISSUED' | 'ISSUING' | 'ISSUED';
    issuedAt: string;
    updatedAt: string;
    version: number;
    earnedStampsCount: number;
  } | null;
  teacherVerification: {
    id: string;
    work_email: string;
    organization: string;
    invite_code: string | null;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reviewed_by: string | null;
    review_note: string | null;
    reviewed_at: string | null;
    created_at: string;
  } | null;
  recentEvents: Array<{
    id: string;
    event_type: string;
    ip_address: string | null;
    user_agent: string | null;
    error_code: string | null;
    created_at: string;
  }>;
}

export interface AdminTeacherVerificationItem {
  verificationId: string;
  userId: string;
  displayName: string;
  workEmail: string;
  organization: string;
  inviteCode: string | null;
  verificationStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  accountStatus: 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED' | 'REJECTED';
  reviewedBy: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface AdminActivityResponse {
  ok: boolean;
  recentActivityMinutes: number;
  events: Array<{
    id: string;
    userId: string | null;
    displayName: string | null;
    identifier: string;
    role: string | null;
    eventType: string;
    ipAddress: string | null;
    userAgent: string | null;
    errorCode: string | null;
    createdAt: string;
  }>;
  recentUsers: Array<{
    userId: string;
    displayName: string;
    loginIdentifier: string;
    role: string;
    accountStatus: string;
    lastLoginAt: string | null;
    lastSeenAt: string | null;
    activityState: ActivityClassification;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminSecurityResponse {
  ok: boolean;
  securityPosture: {
    bootstrapLocked: boolean;
    activeSuperAdmins: number;
    activeSessionsCount: number;
    passwordHashing: string;
    sessionStorage: string;
    rateLimitEnabled: boolean;
  };
  settings: {
    recentActivityMinutes: number;
    heartbeatSeconds: number;
    sessionTtlHours: number;
  };
  auditLogs: Array<{
    id: string;
    actorUserId: string;
    actorDisplayName: string;
    actionType: string;
    targetUserId: string | null;
    targetIdentifier: string | null;
    summary: string;
    details: Record<string, unknown> | null;
    ipAddress: string | null;
    createdAt: string;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminCharactersResponse {
  ok: boolean;
  summary: {
    totalStudents: number;
    createdCount: number;
    pendingCount: number;
    completionRate: number;
    maleCount: number;
    femaleCount: number;
  };
  items: Array<{
    studentId: string;
    studentName: string;
    loginIdentifier: string;
    classCode: string | null;
    accountStatus: 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED' | 'REJECTED';
    schoolIntroCompleted: boolean;
    studentCreatedAt: string;
    characterCreated: boolean;
    character: AdminSerializedCharacter | null;
  }>;
}

async function adminFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const token = useSessionStore.getState().accessToken;
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (response.status === 401) {
    useSessionStore.getState().clearSession();
    throw new Error(
      typeof data.message === 'string'
        ? data.message
        : 'Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.',
    );
  }

  if (!response.ok) {
    throw new Error(
      typeof data.message === 'string' ? data.message : 'Yêu cầu quản trị không thành công.',
    );
  }

  return data as T;
}

export const adminApi = {
  getDashboard(params: { range: 'today' | '7d' | '30d' | 'custom'; from?: string; to?: string }) {
    const qs = new URLSearchParams({ range: params.range });
    if (params.range === 'custom' && params.from && params.to) {
      qs.set('from', params.from);
      qs.set('to', params.to);
    }
    return adminFetch<AdminDashboardResponse>(`/api/admin/dashboard?${qs.toString()}`);
  },

  getUsers(params: { search?: string; role?: string; status?: string; page?: number; limit?: number }) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.role && params.role !== 'ALL') qs.set('role', params.role);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    qs.set('page', String(params.page ?? 1));
    qs.set('limit', String(params.limit ?? 15));
    return adminFetch<AdminUsersResponse>(`/api/admin/users?${qs.toString()}`);
  },

  getUserDetail(userId: string) {
    return adminFetch<AdminUserDetailResponse>(`/api/admin/users/${encodeURIComponent(userId)}`);
  },

  approveTeacher(userId: string, note?: string) {
    return adminFetch<{ ok: boolean; message: string }>(
      `/api/admin/users/${encodeURIComponent(userId)}/approve`,
      { method: 'POST', body: JSON.stringify({ note }) },
    );
  },

  rejectTeacher(userId: string, note?: string) {
    return adminFetch<{ ok: boolean; message: string }>(
      `/api/admin/users/${encodeURIComponent(userId)}/reject`,
      { method: 'POST', body: JSON.stringify({ note }) },
    );
  },

  updateUserStatus(userId: string, status: 'ACTIVE' | 'SUSPENDED', reason?: string) {
    return adminFetch<{ ok: boolean; message: string }>(
      `/api/admin/users/${encodeURIComponent(userId)}/status`,
      { method: 'POST', body: JSON.stringify({ status, reason }) },
    );
  },

  revokeSessions(userId: string) {
    return adminFetch<{ ok: boolean; revokedCount: number; message: string }>(
      `/api/admin/users/${encodeURIComponent(userId)}/revoke-sessions`,
      { method: 'POST' },
    );
  },

  requestPasswordReset(userId: string) {
    return adminFetch<{ ok: boolean; message: string }>(
      `/api/admin/users/${encodeURIComponent(userId)}/request-password-reset`,
      { method: 'POST' },
    );
  },

  getTeachers() {
    return adminFetch<{ ok: boolean; pendingCount: number; items: AdminTeacherVerificationItem[] }>(
      '/api/admin/teachers',
    );
  },

  getCharacters(params: { search?: string; gender?: string; status?: string } = {}) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.gender && params.gender !== 'ALL') qs.set('gender', params.gender);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    const query = qs.toString();
    return adminFetch<AdminCharactersResponse>(
      `/api/admin/characters${query ? `?${query}` : ''}`,
    );
  },

  getActivity(params: { eventType?: string; role?: string; search?: string; page?: number }) {
    const qs = new URLSearchParams();
    if (params.eventType && params.eventType !== 'ALL') qs.set('eventType', params.eventType);
    if (params.role && params.role !== 'ALL') qs.set('role', params.role);
    if (params.search) qs.set('search', params.search);
    qs.set('page', String(params.page ?? 1));
    qs.set('limit', '20');
    return adminFetch<AdminActivityResponse>(`/api/admin/activity?${qs.toString()}`);
  },

  getSecurity(page = 1) {
    return adminFetch<AdminSecurityResponse>(`/api/admin/security?page=${page}&limit=20`);
  },

  updateSettings(payload: {
    recentActivityMinutes?: number;
    heartbeatSeconds?: number;
    sessionTtlHours?: number;
  }) {
    return adminFetch<{
      ok: boolean;
      message: string;
      settings: { recentActivityMinutes: number; heartbeatSeconds: number; sessionTtlHours: number };
    }>('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};
