import { useSessionStore } from '../../stores/sessionStore';

function authHeaders(): HeadersInit {
  const token = useSessionStore.getState().accessToken;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export interface TeacherOverviewResponse {
  ok: boolean;
  kpis: {
    classesCount: number;
    activeAssignmentsCount: number;
    activeStudentsCount: number;
    issuedPassportsCount: number;
    earnedStampsCount: number;
    completedQuestsCount: number;
    pendingRubricReviewsCount: number;
  };
  analytics: Array<{
    userId: string;
    displayName: string;
    stationId: string;
    status: string;
    completedQuestsCount: number;
    attemptsCount: number;
    hintsUsed: number;
    discoveriesCount: number;
    reflectionsCount: number;
    stampEarned: boolean;
    lastActivityAt: string | null;
  }>;
}

export interface TeacherClassItem {
  classId: string;
  className: string;
  gradeBand: 'GRADE_6' | 'GRADE_7' | 'GRADE_8';
  joinCode: string;
  schoolYear: string;
  enrolledStudentsCount: number;
  activeAssignmentsCount: number;
  createdAt: string;
}

export interface TeacherClassStudent {
  userId: string;
  displayName: string;
  identifier: string;
  passportReceived: boolean;
  stampsCount: number;
  completedQuestsCount: number;
  reflectionsCount: number;
}

export interface TeacherAssignmentItem {
  assignmentId: string;
  classId: string;
  className?: string;
  joinCode?: string;
  title: string;
  stationIds: string[];
  gradeBand: 'GRADE_6' | 'GRADE_7' | 'GRADE_8';
  dueDate: string | null;
  instructions: string;
  status: string;
  createdAt: string;
}

export interface TeacherRubricSubmission {
  reflectionId: string;
  userId: string;
  studentName: string;
  classCode: string | null;
  stationId: string;
  questId: string | null;
  impression: string;
  questionOrWonder: string;
  conservationAction: string;
  createdAt: string;
  review: {
    reviewId: string;
    rubricScore: 0 | 1 | 2;
    feedbackNote: string;
    reviewStatus: 'REVIEWED' | 'NEEDS_REVISION';
    reviewedAt: string;
  } | null;
}

export interface StudentHubSnapshot {
  ok: boolean;
  student: { displayName: string; classCode: string | null };
  discoveries: Array<{
    discoveryId: string;
    stationId: string;
    questId: string | null;
    title: string;
    summary: string;
    category: string;
    curriculumReference: string;
    unlockedAt: string;
  }>;
  reflections: Array<{
    reflectionId: string;
    stationId: string;
    questId: string | null;
    impression: string;
    questionOrWonder: string;
    conservationAction: string;
    createdAt: string;
    teacherReview: {
      rubricScore: number;
      feedbackNote: string;
      reviewStatus: string;
      reviewedAt: string;
    } | null;
  }>;
  stamps: Array<{ stampId: string; stationId: string; awardedAt: string }>;
  completedQuests: Array<{ stationId: string; questId: string; completedAt: string | null }>;
  assignments: Array<{
    assignmentId: string;
    title: string;
    stationIds: string[];
    gradeBand: string;
    dueDate: string | null;
    instructions: string;
    className: string;
    joinCode: string;
  }>;
}

export const teacherApi = {
  async fetchOverview(): Promise<TeacherOverviewResponse | null> {
    const res = await fetch('/api/teacher/overview', {
      credentials: 'include',
      headers: authHeaders(),
    });
    if (!res.ok) return null;
    return (await res.json()) as TeacherOverviewResponse;
  },

  async fetchClasses(): Promise<TeacherClassItem[]> {
    const res = await fetch('/api/teacher/classes', {
      credentials: 'include',
      headers: authHeaders(),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { classes?: TeacherClassItem[] };
    return data.classes ?? [];
  },

  async createClass(payload: {
    className: string;
    gradeBand: 'GRADE_6' | 'GRADE_7' | 'GRADE_8';
    schoolYear?: string;
    joinCode?: string;
  }): Promise<{ ok: boolean; message?: string; classItem?: TeacherClassItem }> {
    const res = await fetch('/api/teacher/classes', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    return (await res.json()) as { ok: boolean; message?: string; classItem?: TeacherClassItem };
  },

  async fetchClassDetail(classId: string): Promise<{
    classItem: TeacherClassItem;
    students: TeacherClassStudent[];
  } | null> {
    const res = await fetch(`/api/teacher/classes/${encodeURIComponent(classId)}`, {
      credentials: 'include',
      headers: authHeaders(),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      classItem?: TeacherClassItem;
      students?: TeacherClassStudent[];
    };
    if (!data.ok || !data.classItem) return null;
    return { classItem: data.classItem, students: data.students ?? [] };
  },

  async fetchAssignments(): Promise<TeacherAssignmentItem[]> {
    const res = await fetch('/api/teacher/assignments', {
      credentials: 'include',
      headers: authHeaders(),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { assignments?: TeacherAssignmentItem[] };
    return data.assignments ?? [];
  },

  async createAssignment(payload: {
    classId: string;
    title: string;
    stationIds: string[];
    gradeBand: 'GRADE_6' | 'GRADE_7' | 'GRADE_8';
    dueDate?: string;
    instructions?: string;
  }): Promise<{ ok: boolean; message?: string; assignment?: TeacherAssignmentItem }> {
    const res = await fetch('/api/teacher/assignments', {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    return (await res.json()) as { ok: boolean; message?: string; assignment?: TeacherAssignmentItem };
  },

  async fetchAssessments(): Promise<TeacherRubricSubmission[]> {
    const res = await fetch('/api/teacher/assessments', {
      credentials: 'include',
      headers: authHeaders(),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { submissions?: TeacherRubricSubmission[] };
    return data.submissions ?? [];
  },

  async submitRubricReview(
    reflectionId: string,
    payload: { rubricScore: 0 | 1 | 2; feedbackNote: string; reviewStatus: 'REVIEWED' | 'NEEDS_REVISION' },
  ): Promise<{ ok: boolean; message?: string }> {
    const res = await fetch(`/api/teacher/assessments/${encodeURIComponent(reflectionId)}/review`, {
      method: 'POST',
      credentials: 'include',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    return (await res.json()) as { ok: boolean; message?: string };
  },

  async fetchStudentHub(): Promise<StudentHubSnapshot | null> {
    const res = await fetch('/api/heritage/student-hub', {
      credentials: 'include',
      headers: authHeaders(),
    });
    if (!res.ok) return null;
    return (await res.json()) as StudentHubSnapshot;
  },
};