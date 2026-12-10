import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Brain,
  CheckCircle2,
  Clock,
  Compass,
  Crown,
  GraduationCap,
  History,
  KeyRound,
  Radio,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ChibiSprite2D } from '../../components/character2d/ChibiSprite2D';
import { ROUTES } from '../../constants/routes';
import { CharacterGender } from '../../domain/types/enums';
import { useCharacterStore } from '../../stores/characterStore';
import { useSessionStore } from '../../stores/sessionStore';
import { FriendCenterModal, type FriendRecord } from '../social/FriendCenterModal';

type ArenaCategory = 'CIPHER' | 'MORSE' | 'MAP' | 'MEMORY' | 'LOGIC' | 'SKILLS';
type ArenaDifficulty = 'EASY' | 'STANDARD' | 'HARD';
type ArenaTab = 'PRACTICE' | 'DUEL_1V1' | 'TOURNAMENTS' | 'CROSS_GRADE' | 'LEADERBOARD';

interface ArenaPrompt {
  id: string;
  category: ArenaCategory;
  subType: string;
  prompt: string;
  clue?: string;
  cipherText?: string;
  morseSignal?: string;
  options?: string[];
  inputMode: 'TEXT' | 'CHOICE';
}

interface BreakdownItem {
  id: string;
  correct: boolean;
  submitted: string;
  expected: string;
  explanation: string;
}

interface MatchPlayerSnapshot {
  user_id: string;
  nickname: string;
  class_id: string | null;
  grade_level: number | null;
  is_ready: number;
  accuracy_score: number;
  time_bonus: number;
  total_score: number;
  submitted_at: string | null;
  outcome: string | null;
}

interface MatchState {
  id: string;
  mode: string;
  category: ArenaCategory;
  difficulty: ArenaDifficulty;
  gradeScope: string;
  status: string;
  startedAt: string | null;
  expiresAt: string | null;
  completedAt: string | null;
  prompts: ArenaPrompt[];
  players: MatchPlayerSnapshot[];
}

interface InvitationItem {
  id: string;
  matchId: string;
  inviterId: string;
  inviterName: string;
  inviterClass: string | null;
  inviteeId: string;
  inviteeName: string;
  inviteeClass: string | null;
  direction: 'INCOMING' | 'OUTGOING';
  mode: string;
  category: ArenaCategory;
  difficulty: ArenaDifficulty;
  status: string;
  matchStatus: string | null;
  createdAt: string;
}

interface OpenMatchItem {
  id: string;
  mode: string;
  category: ArenaCategory;
  difficulty: ArenaDifficulty;
  grade_scope: string;
  status: string;
  host_name: string;
  player_count: number;
}

interface TournamentItem {
  id: string;
  title: string;
  category: string;
  allowed_grades_json: string;
  allowed_class_ids_json: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
}

interface CrossGradeEligibility {
  currentGrade: number;
  targetGrade: number;
  completedFoundations: number;
  avgAccuracyPct: number;
  teacherApproved: boolean;
  eligible: boolean;
  preservesOfficialGrade: boolean;
}

interface CrossGradeRecord {
  id: string;
  officialGrade: number;
  targetGrade: number;
  category: string;
  score: number;
  accuracyPct: number;
  passed: boolean;
  badgeCode: string | null;
  completedAt: string;
}

interface LeaderboardEntry {
  rank?: number;
  playerId?: string;
  nickname?: string;
  classCode?: string;
  class_code?: string;
  class_name?: string;
  gradeLevel?: number | null;
  totalArenaPoints?: number;
  avg_score?: number;
  matchesPlayed?: number;
  matches_played?: number;
  wins?: number;
}

interface MatchHistoryItem {
  matchId: string;
  mode: string;
  category: string;
  difficulty: string;
  totalScore: number;
  accuracyScore: number;
  timeBonus: number;
  outcome: string | null;
  completedAt: string | null;
  submittedAt: string | null;
}

interface BadgeItem {
  id: string;
  badge_code: string;
  badge_name: string;
  category: string;
  awarded_at: string;
}

const CATEGORIES: Array<{ id: ArenaCategory; name: string; desc: string; icon: typeof KeyRound }> = [
  { id: 'CIPHER', name: 'Giải mã mật thư', desc: 'Caesar, mật thư số & từ khóa lịch sử', icon: KeyRound },
  { id: 'MORSE', name: 'Giải mã Morse', desc: 'Âm thanh Web Audio & tín hiệu đèn sáng', icon: Radio },
  { id: 'MAP', name: 'Giải mã bản đồ', desc: 'Phương hướng, tọa độ & tuyến di sản', icon: Compass },
  { id: 'MEMORY', name: 'Trí nhớ di sản', desc: 'Ghép hiện vật, làng nghề & kiến trúc', icon: Sparkles },
  { id: 'LOGIC', name: 'Tư duy logic', desc: 'Trình tự thời gian, quy luật & suy luận', icon: Brain },
  { id: 'SKILLS', name: 'Thử thách kỹ năng', desc: 'An toàn số, phản biện & bảo vệ di sản', icon: ShieldCheck },
];

function useMorsePlayer() {
  const [lampOn, setLampOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);

  const playMorse = async (signal: string) => {
    if (playing || !signal) return;
    setPlaying(true);
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!ctxRef.current) ctxRef.current = new AudioCtx();
      const ctx = ctxRef.current;
      const unitMs = 110;

      const beep = (ms: number) =>
        new Promise<void>((resolve) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = 680;
          gain.gain.value = 0.12;
          osc.connect(gain);
          gain.connect(ctx.destination);
          setLampOn(true);
          osc.start();
          window.setTimeout(() => {
            osc.stop();
            setLampOn(false);
            resolve();
          }, ms);
        });

      const pause = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
      for (const ch of signal) {
        if (ch === '.') {
          await beep(unitMs);
          await pause(unitMs);
        } else if (ch === '-') {
          await beep(unitMs * 3);
          await pause(unitMs);
        } else if (ch === ' ') {
          await pause(unitMs * 2);
        } else if (ch === '/') {
          await pause(unitMs * 4);
        }
      }
    } catch {
      // autoplay blocked
    } finally {
      setLampOn(false);
      setPlaying(false);
    }
  };

  return { lampOn, playing, playMorse };
}

/**
 * MASTER PATCH V16.0 — ĐẤU TRƯỜNG DI SẢN (Heritage Arena)
 * Complete 5-mode competitive learning hub:
 * 1. Practice (6 heritage/STEM categories + server-graded explanations)
 * 2. 1v1 Direct Friend Challenge (persisted invites, live lobby, synced timer, blind answers, server-graded results)
 * 3. Teacher Competitions & Tournaments (class/grade eligibility enforced on server)
 * 4. Cross-Grade Challenge (Thử thách Vượt Giới Hạn — isolated from official grade, persisted advanced_learning_progress)
 * 5. Fair Leaderboards (CLASS / GRADE / PERSONAL / EVENT / CROSS_GRADE × ALL / WEEK / MONTH — NEVER ranked by coins) + Match History & Badges
 */
export function HeritageArenaPage() {
  const token = useSessionStore((s) => s.accessToken);
  const myUserId = useSessionStore((s) => s.userId);
  const displayName = useSessionStore((s) => s.displayName);
  const charGender = useCharacterStore((s) => s.gender);
  const charOutfitId = useCharacterStore((s) => s.outfitId);
  const charAccessories = useCharacterStore((s) => s.accessories);
  const charAppearance = useCharacterStore((s) => s.appearance);
  const [searchParams, setSearchParams] = useSearchParams();
  const { lampOn, playing, playMorse } = useMorsePlayer();

  const [tab, setTab] = useState<ArenaTab>(() =>
    searchParams.get('challengeUserId') ? 'DUEL_1V1' : 'PRACTICE',
  );
  const [friendCenterOpen, setFriendCenterOpen] = useState(false);

  // Shared configuration
  const [selectedCategory, setSelectedCategory] = useState<ArenaCategory>('CIPHER');
  const [selectedDifficulty, setSelectedDifficulty] = useState<ArenaDifficulty>('STANDARD');
  const [morseTable, setMorseTable] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Active Match (Practice, 1v1 Duel, or Tournament)
  const [activeMatch, setActiveMatch] = useState<MatchState | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [matchResult, setMatchResult] = useState<{
    correctCount: number;
    totalQuestions: number;
    accuracyScore: number;
    timeBonus: number;
    totalScore: number;
    breakdown: BreakdownItem[];
    newlyAwardedBadges: string[];
  } | null>(null);

  // 1v1 Social state
  const [friends, setFriends] = useState<FriendRecord[]>([]);
  const [selectedFriendId, setSelectedFriendId] = useState<string>(
    () => searchParams.get('challengeUserId') ?? '',
  );
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [openMatches, setOpenMatches] = useState<OpenMatchItem[]>([]);

  // Tournaments
  const [tournaments, setTournaments] = useState<TournamentItem[]>([]);

  // Cross-grade challenge
  const [targetGrade, setTargetGrade] = useState<number>(7);
  const [crossEligibility, setCrossEligibility] = useState<CrossGradeEligibility | null>(null);
  const [crossSession, setCrossSession] = useState<{
    challengeId: string;
    currentGrade: number;
    targetGrade: number;
    category: ArenaCategory;
    prompts: ArenaPrompt[];
  } | null>(null);
  const [crossAnswers, setCrossAnswers] = useState<Record<string, string>>({});
  const [crossResult, setCrossResult] = useState<{
    passed: boolean;
    accuracyPct: number;
    officialGrade: number;
    targetGrade: number;
    result: {
      correctCount: number;
      totalQuestions: number;
      accuracyScore: number;
      timeBonus: number;
      totalScore: number;
      breakdown: BreakdownItem[];
    };
    newlyAwardedBadges: string[];
  } | null>(null);
  const [crossHistory, setCrossHistory] = useState<CrossGradeRecord[]>([]);

  // Leaderboard, History & Badges
  const [leaderboardScope, setLeaderboardScope] = useState<
    'PERSONAL' | 'CLASS' | 'GRADE' | 'EVENT' | 'CROSS_GRADE'
  >('PERSONAL');
  const [leaderboardPeriod, setLeaderboardPeriod] = useState<'ALL' | 'WEEK' | 'MONTH'>('ALL');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardHiddenNotice, setLeaderboardHiddenNotice] = useState<string | null>(null);
  const [myHistory, setMyHistory] = useState<MatchHistoryItem[]>([]);
  const [badges, setBadges] = useState<BadgeItem[]>([]);

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }, [token]);

  // Initial catalog & badges load
  useEffect(() => {
    void fetch('/api/arena/catalog', { headers: authHeaders(), credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.morseTable) setMorseTable(d.morseTable);
      })
      .catch(() => null);

    void fetch('/api/arena/badges/my', { headers: authHeaders(), credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setBadges(d.badges ?? []);
      })
      .catch(() => null);
  }, [authHeaders]);

  // Load 1v1 friends, invitations, open rooms
  const loadDuelLobbyData = useCallback(async () => {
    if (!token) return;
    const [frRes, invRes, openRes] = await Promise.all([
      fetch('/api/social/friends', { headers: authHeaders(), credentials: 'include' }).then((r) => r.json()).catch(() => null),
      fetch('/api/arena/invitations', { headers: authHeaders(), credentials: 'include' }).then((r) => r.json()).catch(() => null),
      fetch('/api/arena/matches/open', { headers: authHeaders(), credentials: 'include' }).then((r) => r.json()).catch(() => null),
    ]);
    if (frRes?.ok && Array.isArray(frRes.friends)) {
      setFriends(frRes.friends.filter((f: FriendRecord) => f.status === 'ACCEPTED'));
    }
    if (invRes?.ok && Array.isArray(invRes.invitations)) {
      setInvitations(invRes.invitations);
    }
    if (openRes?.ok && Array.isArray(openRes.matches)) {
      setOpenMatches(openRes.matches);
    }
  }, [authHeaders, token]);

  useEffect(() => {
    if (tab === 'DUEL_1V1') {
      void loadDuelLobbyData();
    } else if (tab === 'TOURNAMENTS') {
      void fetch('/api/arena/tournaments', { headers: authHeaders(), credentials: 'include' })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setTournaments(d.tournaments ?? []);
        })
        .catch(() => null);
    } else if (tab === 'CROSS_GRADE') {
      void fetch(`/api/arena/cross-grade/eligibility?targetGrade=${targetGrade}`, {
        headers: authHeaders(),
        credentials: 'include',
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setCrossEligibility(d);
        })
        .catch(() => null);

      void fetch('/api/arena/cross-grade/history', { headers: authHeaders(), credentials: 'include' })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setCrossHistory(d.records ?? []);
        })
        .catch(() => null);
    } else if (tab === 'LEADERBOARD') {
      void fetch(`/api/arena/leaderboard?scope=${leaderboardScope}&period=${leaderboardPeriod}`, {
        headers: authHeaders(),
        credentials: 'include',
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) {
            setLeaderboard(d.entries ?? []);
            setLeaderboardHiddenNotice(d.hiddenByTeacher ? d.message : null);
          }
        })
        .catch(() => null);

      void fetch('/api/arena/matches/my-history', { headers: authHeaders(), credentials: 'include' })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setMyHistory(d.history ?? []);
        })
        .catch(() => null);

      void fetch('/api/arena/badges/my', { headers: authHeaders(), credentials: 'include' })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setBadges(d.badges ?? []);
        })
        .catch(() => null);
    }
  }, [tab, targetGrade, leaderboardScope, leaderboardPeriod, authHeaders, loadDuelLobbyData]);

  // Poll active multiplayer match state while waiting, ready, or waiting for opponent to submit
  useEffect(() => {
    if (!activeMatch || activeMatch.mode === 'PRACTICE') return;
    if (activeMatch.status === 'COMPLETED' || activeMatch.status === 'CANCELLED') return;

    const timer = window.setInterval(() => {
      void fetch(`/api/arena/matches/${activeMatch.id}`, {
        headers: authHeaders(),
        credentials: 'include',
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.match) {
            setActiveMatch(d.match);
          }
        })
        .catch(() => null);
    }, 2000);

    return () => window.clearInterval(timer);
  }, [activeMatch?.id, activeMatch?.mode, activeMatch?.status, authHeaders]);

  // Synced countdown timer derived from server expiresAt
  useEffect(() => {
    if (!activeMatch || activeMatch.status !== 'IN_PROGRESS' || !activeMatch.expiresAt) {
      setRemainingSec(null);
      return;
    }
    const updateClock = () => {
      const diff = Math.max(0, Math.ceil((new Date(activeMatch.expiresAt!).getTime() - Date.now()) / 1000));
      setRemainingSec(diff);
    };
    updateClock();
    const t = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(t);
  }, [activeMatch?.id, activeMatch?.status, activeMatch?.expiresAt]);

  const fetchMatchById = useCallback(
    async (matchId: string) => {
      const res = await fetch(`/api/arena/matches/${matchId}`, {
        headers: authHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok && data.ok && data.match) {
        setActiveMatch(data.match);
      }
    },
    [authHeaders],
  );

  const createMatch = async (opts: {
    mode: 'PRACTICE' | 'DUEL_1V1' | 'TOURNAMENT';
    category?: ArenaCategory;
    difficulty?: ArenaDifficulty;
    invitedUserId?: string;
    tournamentId?: string;
  }) => {
    setMatchResult(null);
    setAnswers({});
    setStatusMessage(null);
    const res = await fetch('/api/arena/matches', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        mode: opts.mode,
        category: opts.category ?? selectedCategory,
        difficulty: opts.difficulty ?? selectedDifficulty,
        invitedUserId: opts.invitedUserId || undefined,
        tournamentId: opts.tournamentId || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setStatusMessage({ ok: false, text: data.message || 'Không thể khởi tạo phòng thi đấu.' });
      return;
    }
    await fetchMatchById(data.match.id);
    if (opts.invitedUserId) {
      setStatusMessage({
        ok: true,
        text: `Đã tạo phòng 1v1 và gửi lời mời thách đấu! Chờ bạn học chấp nhận và cả hai bấm Sẵn sàng.`,
      });
      void loadDuelLobbyData();
    } else if (opts.mode !== 'PRACTICE') {
      setStatusMessage({
        ok: true,
        text: `Đã tạo phòng thi đấu (Mã: ${data.match.id}). Chờ đối thủ tham gia và bấm Sẵn sàng!`,
      });
      void loadDuelLobbyData();
    }
  };

  const joinMatch = async (matchId: string) => {
    setMatchResult(null);
    setAnswers({});
    setStatusMessage(null);
    const res = await fetch(`/api/arena/matches/${matchId}/join`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setStatusMessage({ ok: false, text: data.message || 'Không thể tham gia phòng thi đấu.' });
      return;
    }
    await fetchMatchById(matchId);
  };

  const respondInvitation = async (inviteId: string, action: 'ACCEPTED' | 'DECLINED' | 'CANCELLED') => {
    setStatusMessage(null);
    const res = await fetch(`/api/arena/invitations/${inviteId}/respond`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setStatusMessage({ ok: false, text: data.message || 'Không thể phản hồi lời mời.' });
      return;
    }
    await loadDuelLobbyData();
    if (action === 'ACCEPTED' && data.matchId) {
      setMatchResult(null);
      setAnswers({});
      await fetchMatchById(data.matchId);
      setStatusMessage({ ok: true, text: 'Đã vào phòng 1v1! Hãy bấm "Sẵn sàng" để bắt đầu trận đấu.' });
    } else {
      setStatusMessage({
        ok: true,
        text: action === 'DECLINED' ? 'Đã từ chối lời mời thách đấu.' : 'Đã hủy lời mời thách đấu.',
      });
    }
  };

  const markReady = async () => {
    if (!activeMatch) return;
    setStatusMessage(null);
    const res = await fetch(`/api/arena/matches/${activeMatch.id}/ready`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setStatusMessage({ ok: false, text: data.message || 'Không thể xác nhận sẵn sàng.' });
      return;
    }
    await fetchMatchById(activeMatch.id);
  };

  const leaveMatch = async () => {
    if (!activeMatch) return;
    await fetch(`/api/arena/matches/${activeMatch.id}/leave`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
    }).catch(() => null);
    setActiveMatch(null);
    setMatchResult(null);
    setAnswers({});
    void loadDuelLobbyData();
  };

  const submitActiveMatch = async () => {
    if (!activeMatch || submitting) return;
    setSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/arena/matches/${activeMatch.id}/submit`, {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatusMessage({ ok: false, text: data.message || 'Không thể nộp bài.' });
        return;
      }
      setMatchResult({ ...data.result, newlyAwardedBadges: data.newlyAwardedBadges ?? [] });
      await fetchMatchById(activeMatch.id);
    } finally {
      setSubmitting(false);
    }
  };

  const startCrossGrade = async () => {
    setCrossResult(null);
    setCrossAnswers({});
    setStatusMessage(null);
    const res = await fetch('/api/arena/cross-grade/start', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ targetGrade, category: selectedCategory }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setStatusMessage({ ok: false, text: data.message || 'Chưa đủ điều kiện mở Thử thách Vượt Giới Hạn.' });
      return;
    }
    setCrossSession({
      challengeId: data.challengeId,
      currentGrade: data.currentGrade,
      targetGrade: data.targetGrade,
      category: selectedCategory,
      prompts: data.prompts ?? [],
    });
  };

  const submitCrossGrade = async () => {
    if (!crossSession || submitting) return;
    setSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/arena/cross-grade/submit', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ challengeId: crossSession.challengeId, answers: crossAnswers }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatusMessage({ ok: false, text: data.message || 'Không thể chấm bài vượt lớp.' });
        return;
      }
      setCrossResult(data);
      void fetch('/api/arena/cross-grade/history', { headers: authHeaders(), credentials: 'include' })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setCrossHistory(d.records ?? []);
        })
        .catch(() => null);
    } finally {
      setSubmitting(false);
    }
  };

  const myMatchPlayer = useMemo(
    () => activeMatch?.players.find((p) => p.user_id === myUserId) ?? null,
    [activeMatch, myUserId],
  );

  const pendingIncomingInvites = invitations.filter((i) => i.direction === 'INCOMING' && i.status === 'PENDING');

  return (
    <main
      data-testid="heritage-arena-page"
      className="min-h-screen bg-gradient-to-b from-[#DFF3FF] via-[#FFF8E8] to-[#F4E9CF] px-4 py-6 text-[#243A36]"
    >
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Hero Header with Unified Student Avatar & Friend Center Trigger */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/96 px-5 py-4 shadow-md">
          <div className="flex items-center gap-4">
            <Link
              to={ROUTES.STUDENT_MAP_HUE}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFCCA3] bg-[#FFF8E8] px-3 py-2 text-sm font-bold text-[#28584C] hover:bg-[#F3E5C8]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Bản đồ Huế</span>
            </Link>

            <div className="hidden h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#F8CC65] bg-[#EEF7F2] sm:flex">
              <ChibiSprite2D
                gender={charGender ?? CharacterGender.MALE}
                outfitId={charOutfitId ?? 'uniform_default'}
                accessoryIds={charAccessories}
                skinToneId={charAppearance?.skinToneId}
                hairColorId={charAppearance?.hairColorId}
                sizePx={62}
                staticPose
                showShadow={false}
              />
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-[#1E4B3E] sm:text-3xl">
                ĐẤU TRƯỜNG DI SẢN
              </h1>
              <p className="text-xs font-medium text-[#536D65] sm:text-sm">
                {displayName || 'Nhà thám hiểm'} · Huy hiệu: {badges.length} · Tách biệt với điểm chính khóa &amp; Hộ chiếu
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="arena-open-friend-center-btn"
            onClick={() => setFriendCenterOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#F8CC65] bg-[#1E4B3E] px-4 py-2 text-sm font-bold text-[#FFF9EC] shadow-xs hover:bg-[#15392F]"
          >
            <UserPlus className="h-4 w-4 text-[#F8CC65]" />
            <span>Trung tâm Bạn bè</span>
          </button>
        </header>

        {/* 5-Tab Competitive Navigation */}
        <nav aria-label="Chế độ Đấu trường Di sản" className="flex flex-wrap gap-2">
          {(
            [
              { id: 'PRACTICE', label: 'Luyện tập', icon: Sparkles },
              {
                id: 'DUEL_1V1',
                label: `Thách đấu 1v1${pendingIncomingInvites.length > 0 ? ` (${pendingIncomingInvites.length})` : ''}`,
                icon: Swords,
              },
              { id: 'TOURNAMENTS', label: 'Thi đấu & Sự kiện', icon: Crown },
              { id: 'CROSS_GRADE', label: 'Thử thách Vượt lớp', icon: GraduationCap },
              { id: 'LEADERBOARD', label: 'Xếp hạng & Lịch sử', icon: Trophy },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`arena-tab-${item.id}`}
                onClick={() => {
                  setTab(item.id);
                  setStatusMessage(null);
                }}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'bg-[#1E4B3E] text-[#FFF9EC] shadow-md'
                    : 'border-2 border-[#EBD9B5] bg-[#FFFCF5] text-[#28584C] hover:bg-[#FFF5DC]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#F8CC65]' : 'text-[#C27812]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {statusMessage && (
          <div
            data-testid="arena-status-banner"
            className={`rounded-2xl border-2 px-4 py-3 text-sm font-bold ${
              statusMessage.ok
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* =================================================================
            ACTIVE MATCH VIEW (Shared for Practice, 1v1 Duel & Tournament)
           ================================================================= */}
        {activeMatch && (tab === 'PRACTICE' || tab === 'DUEL_1V1' || tab === 'TOURNAMENTS') && (
          <section
            data-testid="arena-active-match-stage"
            className="space-y-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-lg"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBD9B5] pb-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1E4B3E]">
                  {activeMatch.mode === 'PRACTICE'
                    ? 'Luyện tập cá nhân'
                    : activeMatch.mode === 'DUEL_1V1'
                      ? 'Thách đấu 1v1 trực tiếp'
                      : 'Trận đấu Sự kiện / Giải đấu'}{' '}
                  · {CATEGORIES.find((c) => c.id === activeMatch.category)?.name ?? activeMatch.category}
                </h2>
                <p className="text-xs font-semibold text-[#58726B]">
                  Mã phòng: <span className="font-mono">{activeMatch.id}</span> · Trạng thái: {activeMatch.status}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {remainingSec !== null && activeMatch.status === 'IN_PROGRESS' && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E4B3E] px-3 py-1.5 font-mono text-sm font-bold text-[#F8CC65]">
                    <Clock className="h-4 w-4" />
                    {Math.floor(remainingSec / 60)}:{String(remainingSec % 60).padStart(2, '0')}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void leaveMatch()}
                  className="cursor-pointer rounded-xl border border-[#DFCCA3] bg-white px-3 py-1.5 text-xs font-bold text-[#28584C] hover:bg-[#FFF8E8]"
                >
                  Rời phòng
                </button>
              </div>
            </div>

            {/* Multiplayer Lobby State (WAITING / READY) */}
            {activeMatch.status !== 'IN_PROGRESS' && activeMatch.status !== 'COMPLETED' && (
              <div className="space-y-4 rounded-2xl border border-[#EBD9B5] bg-white p-5">
                <p className="text-sm font-bold text-[#1E4B3E]">
                  Danh sách người chơi trong phòng ({activeMatch.players.length}/2):
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {activeMatch.players.map((p) => (
                    <div
                      key={p.user_id}
                      className="flex items-center justify-between rounded-2xl border border-[#EBD9B5] bg-[#FFFDF8] px-4 py-3"
                    >
                      <div>
                        <p className="font-bold text-[#1E3B33]">
                          {p.nickname} {p.user_id === myUserId ? '(Bạn)' : ''}
                        </p>
                        <p className="text-xs text-[#58726B]">
                          {p.grade_level ? `Khối ${p.grade_level}` : 'FPT School Huế'}
                        </p>
                      </div>
                      <span
                        className={`rounded-xl px-3 py-1 text-xs font-bold ${
                          p.is_ready ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.is_ready ? 'Đã sẵn sàng' : 'Đang chờ'}
                      </span>
                    </div>
                  ))}
                  {activeMatch.players.length < 2 && (
                    <div className="flex items-center justify-center rounded-2xl border-2 border-dashed border-[#DFCCA3] bg-[#FFFDF8] px-4 py-3 text-xs font-semibold text-[#6B827A]">
                      Đang chờ đối thủ thật chấp nhận lời mời hoặc vào phòng...
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    data-testid="arena-ready-btn"
                    disabled={Boolean(myMatchPlayer?.is_ready)}
                    onClick={() => void markReady()}
                    className="cursor-pointer rounded-2xl bg-[#1E4B3E] px-6 py-2.5 text-sm font-bold text-[#FFF9EC] disabled:opacity-50"
                  >
                    {myMatchPlayer?.is_ready ? 'Đã sẵn sàng — Chờ đối thủ...' : 'Xác nhận Sẵn sàng'}
                  </button>
                </div>
              </div>
            )}

            {/* Live Question Stage (IN_PROGRESS & not yet submitted) */}
            {activeMatch.status === 'IN_PROGRESS' && !matchResult && !myMatchPlayer?.submitted_at && (
              <div className="space-y-4">
                {activeMatch.prompts.map((q, index) => (
                  <div key={q.id} className="space-y-2.5 rounded-2xl border border-[#EBD9B5] bg-white p-4">
                    <p className="text-base font-bold text-[#1E4B3E] sm:text-lg">
                      Câu {index + 1}: {q.prompt}
                    </p>
                    {q.clue && <p className="text-sm text-[#4D665E]">{q.clue}</p>}
                    {q.cipherText && (
                      <div className="rounded-xl bg-[#18382E] px-4 py-3 font-mono text-lg font-bold tracking-widest text-[#F8CC65]">
                        {q.cipherText}
                      </div>
                    )}
                    {q.morseSignal && (
                      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#18382E] px-4 py-3 text-[#FFF9EC]">
                        <span
                          className={`h-4 w-4 rounded-full transition ${
                            lampOn ? 'bg-[#F8CC65] shadow-[0_0_14px_#F8CC65]' : 'bg-white/25'
                          }`}
                        />
                        <span className="font-mono text-lg font-bold tracking-widest text-[#F8CC65]">
                          {q.morseSignal}
                        </span>
                        <button
                          type="button"
                          disabled={playing}
                          onClick={() => void playMorse(q.morseSignal!)}
                          className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#2C6B57] px-3 py-1.5 text-xs font-bold hover:bg-[#357D68] disabled:opacity-50"
                        >
                          <Volume2 className="h-4 w-4" />
                          <span>{playing ? 'Đang phát...' : 'Phát tín hiệu Morse'}</span>
                        </button>
                      </div>
                    )}
                    {q.inputMode === 'TEXT' ? (
                      <input
                        type="text"
                        value={answers[q.id] ?? ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Nhập đáp án giải mã (tiếng Việt không dấu)..."
                        className="w-full rounded-xl border-2 border-[#DFCCA3] px-4 py-2.5 font-mono text-base uppercase outline-none focus:border-[#1E4B3E]"
                      />
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(q.options ?? []).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`cursor-pointer rounded-xl border-2 px-4 py-2.5 text-left text-sm font-semibold ${
                              answers[q.id] === opt
                                ? 'border-[#1E4B3E] bg-[#EAF6F0] text-[#1E4B3E]'
                                : 'border-[#EBD9B5] bg-[#FFFDF8] hover:border-[#C8A96E]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {activeMatch.category === 'MORSE' && activeMatch.mode === 'PRACTICE' && Object.keys(morseTable).length > 0 && (
                  <details className="rounded-2xl border border-[#DFCCA3] bg-[#FFF8E8] p-3 text-xs">
                    <summary className="cursor-pointer font-bold text-[#1E4B3E]">
                      Bảng tra cứu mã Morse quốc tế (Chế độ luyện tập)
                    </summary>
                    <div className="mt-2 grid grid-cols-4 gap-1.5 font-mono sm:grid-cols-8">
                      {Object.entries(morseTable).map(([k, v]) => (
                        <span key={k} className="rounded bg-white px-2 py-1 text-center font-bold">
                          {k}: {v}
                        </span>
                      ))}
                    </div>
                  </details>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    data-testid="arena-submit-answers"
                    disabled={submitting}
                    onClick={() => void submitActiveMatch()}
                    className="cursor-pointer rounded-2xl bg-[#1E4B3E] px-7 py-3 text-base font-bold text-[#FFF9EC] shadow-md hover:bg-[#14352B] disabled:opacity-50"
                  >
                    {submitting ? 'Đang chấm bài...' : 'Nộp bài & Chấm điểm máy chủ'}
                  </button>
                </div>
              </div>
            )}

            {/* Post-Submission Result & Head-to-Head Scoreboard + Per-Question Explanations */}
            {(matchResult || activeMatch.status === 'COMPLETED' || myMatchPlayer?.submitted_at) && (
              <div data-testid="arena-match-results" className="space-y-4">
                {activeMatch.mode !== 'PRACTICE' && (
                  <div className="rounded-2xl border-2 border-[#EBD9B5] bg-white p-4">
                    <h3 className="text-sm font-black text-[#1E4B3E]">
                      {activeMatch.status === 'COMPLETED'
                        ? 'Bảng điểm đối đầu trực tiếp (Máy chủ xác nhận)'
                        : 'Bạn đã nộp bài! Đang chờ đối thủ hoàn thành...'}
                    </h3>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {activeMatch.players.map((p) => (
                        <div
                          key={p.user_id}
                          className="flex items-center justify-between rounded-xl border border-[#EFE3C8] bg-[#FFFDF8] px-4 py-3"
                        >
                          <div>
                            <p className="font-bold text-[#1E3B33]">
                              {p.nickname} {p.user_id === myUserId ? '(Bạn)' : ''}
                            </p>
                            <p className="text-xs text-[#58726B]">
                              {p.submitted_at
                                ? `Chính xác ${p.accuracy_score} + Thời gian ${p.time_bonus}`
                                : 'Đang làm bài...'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono text-lg font-black text-[#C27812]">{p.total_score} đ</p>
                            {p.outcome && (
                              <span
                                className={`rounded-lg px-2 py-0.5 text-[11px] font-black ${
                                  p.outcome === 'WIN'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : p.outcome === 'DRAW'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {p.outcome === 'WIN' ? 'THẮNG' : p.outcome === 'DRAW' ? 'HÒA' : 'HOÀN THÀNH'}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {matchResult && (
                  <div className="space-y-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50/70 p-5 text-emerald-950">
                    <h3 className="font-display text-xl font-bold">
                      Kết quả của bạn: {matchResult.correctCount}/{matchResult.totalQuestions} câu đúng · Tổng{' '}
                      {matchResult.totalScore} điểm
                    </h3>
                    <p className="text-sm">
                      Điểm chính xác: <strong>{matchResult.accuracyScore}</strong> · Điểm thời gian:{' '}
                      <strong>{matchResult.timeBonus}</strong>
                    </p>
                    {matchResult.newlyAwardedBadges.length > 0 && (
                      <p className="text-sm font-bold text-amber-800">
                        Huy hiệu mới đạt: {matchResult.newlyAwardedBadges.join(', ')}
                      </p>
                    )}

                    {/* Per-Question Explanations */}
                    {matchResult.breakdown?.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-xs font-black uppercase tracking-wide text-[#1E4B3E]">
                          Giải thích đáp án chi tiết
                        </p>
                        {matchResult.breakdown.map((b, idx) => (
                          <div
                            key={b.id}
                            className="rounded-xl border border-[#DFCCA3] bg-white px-3.5 py-2.5 text-xs text-[#243A36]"
                          >
                            <div className="flex items-center gap-1.5 font-bold">
                              {b.correct ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                              ) : (
                                <XCircle className="h-4 w-4 text-rose-600" />
                              )}
                              <span>
                                Câu {idx + 1}: {b.correct ? 'Chính xác' : `Đáp án đúng: ${b.expected}`}
                              </span>
                            </div>
                            <p className="mt-1 text-[#4D665E]">{b.explanation}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* =================================================================
            TAB 1 — PRACTICE
           ================================================================= */}
        {tab === 'PRACTICE' && !activeMatch && (
          <section className="space-y-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1E4B3E]">Luyện tập cá nhân</h2>
                <p className="text-xs text-[#536D65]">
                  Chọn chủ đề và mức độ để rèn luyện kỹ năng giải mã, bản đồ, logic &amp; nhận giải thích chi tiết.
                </p>
              </div>
              <div className="flex gap-1.5">
                {(['EASY', 'STANDARD', 'HARD'] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                      selectedDifficulty === diff
                        ? 'bg-[#C27812] text-white'
                        : 'border border-[#DFCCA3] bg-white text-[#28584C]'
                    }`}
                  >
                    {diff === 'EASY' ? 'Cơ bản' : diff === 'STANDARD' ? 'Chuẩn' : 'Nâng cao'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${
                      active
                        ? 'border-[#1E4B3E] bg-[#EAF6F0]'
                        : 'border-[#EBD9B5] bg-white hover:border-[#C8A96E]'
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1E4B3E] text-[#F8CC65]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-bold text-[#1E4B3E]">{cat.name}</h3>
                      <p className="mt-0.5 text-xs text-[#536D65]">{cat.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                data-testid="arena-start-match"
                onClick={() => void createMatch({ mode: 'PRACTICE' })}
                className="cursor-pointer rounded-2xl bg-gradient-to-b from-[#F2B23D] to-[#C06B0E] px-7 py-3 text-base font-bold text-[#FFFDF8] shadow-md hover:brightness-105"
              >
                Bắt đầu luyện tập
              </button>
            </div>
          </section>
        )}

        {/* =================================================================
            TAB 2 — 1v1 DIRECT FRIEND CHALLENGE
           ================================================================= */}
        {tab === 'DUEL_1V1' && !activeMatch && (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Create 1v1 Match / Invite Friend */}
            <section className="space-y-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md lg:col-span-7">
              <h2 className="font-display text-xl font-bold text-[#1E4B3E]">
                Tạo phòng thách đấu 1v1 trực tiếp
              </h2>
              <p className="text-xs text-[#536D65]">
                Thách đấu giữa 2 tài khoản học sinh thật: đồng bộ đồng hồ máy chủ, ẩn đáp án đối thủ trong lúc thi, chấm điểm công bằng trên máy chủ.
              </p>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#1E4B3E]">
                  Chọn bạn bè để gửi lời mời (hoặc bỏ trống để mở phòng công khai):
                </label>
                <div className="flex flex-wrap gap-2">
                  <select
                    data-testid="duel-friend-select"
                    value={selectedFriendId}
                    onChange={(e) => setSelectedFriendId(e.target.value)}
                    className="flex-1 rounded-xl border-2 border-[#DFCCA3] bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-[#1E4B3E]"
                  >
                    <option value="">-- Mở phòng công khai (mọi bạn học có thể vào) --</option>
                    {friends.map((f) => (
                      <option key={f.peerId} value={f.peerId}>
                        {f.nickname} ({f.classCode || 'FPT Huế'}) {f.online ? '· Trực tuyến' : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setFriendCenterOpen(true)}
                    className="cursor-pointer rounded-xl border border-[#DFCCA3] bg-[#FFF8E8] px-3 py-2 text-xs font-bold text-[#1E4B3E]"
                  >
                    + Kết bạn mới
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`cursor-pointer rounded-xl border-2 px-3 py-2 text-left text-xs font-bold ${
                      selectedCategory === cat.id
                        ? 'border-[#1E4B3E] bg-[#EAF6F0] text-[#1E4B3E]'
                        : 'border-[#EBD9B5] bg-white text-[#28584C]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  data-testid="arena-create-1v1-btn"
                  onClick={() =>
                    void createMatch({
                      mode: 'DUEL_1V1',
                      invitedUserId: selectedFriendId || undefined,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#1E4B3E] px-6 py-2.5 text-sm font-bold text-[#FFF9EC] shadow-md hover:bg-[#15392F]"
                >
                  <Swords className="h-4 w-4 text-[#F8CC65]" />
                  <span>{selectedFriendId ? 'Gửi lời thách đấu 1v1' : 'Mở phòng 1v1'}</span>
                </button>
              </div>
            </section>

            {/* Incoming Invitations & Open Rooms */}
            <section className="space-y-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md lg:col-span-5">
              <div>
                <h3 className="font-display text-lg font-bold text-[#1E4B3E]">Lời mời thách đấu</h3>
                <div className="mt-2 space-y-2">
                  {invitations.filter((i) => i.status === 'PENDING').length === 0 ? (
                    <p className="rounded-xl border border-[#EBD9B5] bg-white p-3 text-xs text-[#58726B]">
                      Chưa có lời mời thách đấu nào đang chờ.
                    </p>
                  ) : (
                    invitations
                      .filter((i) => i.status === 'PENDING')
                      .map((inv) => (
                        <div
                          key={inv.id}
                          className="rounded-2xl border border-[#EBD9B5] bg-white p-3 text-xs"
                        >
                          <p className="font-bold text-[#1E3B33]">
                            {inv.direction === 'INCOMING'
                              ? `${inv.inviterName} thách đấu bạn (${inv.category})`
                              : `Đã mời ${inv.inviteeName} (${inv.category})`}
                          </p>
                          <div className="mt-2 flex gap-2">
                            {inv.direction === 'INCOMING' ? (
                              <>
                                <button
                                  type="button"
                                  data-testid={`accept-invite-${inv.id}`}
                                  onClick={() => void respondInvitation(inv.id, 'ACCEPTED')}
                                  className="cursor-pointer rounded-lg bg-emerald-700 px-3 py-1 font-bold text-white"
                                >
                                  Chấp nhận
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void respondInvitation(inv.id, 'DECLINED')}
                                  className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1 font-bold text-slate-700"
                                >
                                  Từ chối
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void fetchMatchById(inv.matchId)}
                                  className="cursor-pointer rounded-lg bg-[#1E4B3E] px-3 py-1 font-bold text-white"
                                >
                                  Vào phòng chờ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void respondInvitation(inv.id, 'CANCELLED')}
                                  className="cursor-pointer rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 font-bold text-amber-900"
                                >
                                  Hủy
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold text-[#1E4B3E]">
                  Phòng 1v1 đang mở ({openMatches.length})
                </h3>
                <div className="mt-2 space-y-2">
                  {openMatches.length === 0 ? (
                    <p className="rounded-xl border border-[#EBD9B5] bg-white p-3 text-xs text-[#58726B]">
                      Hiện chưa có phòng mở nào. Bạn có thể tạo phòng mới ở bên trái!
                    </p>
                  ) : (
                    openMatches.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-[#EBD9B5] bg-white px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#1E3B33]">
                            Chủ phòng: {m.host_name} · {m.category}
                          </p>
                          <p className="text-[#58726B]">
                            {m.mode} · {m.player_count}/2 người chơi
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void joinMatch(m.id)}
                          className="cursor-pointer rounded-xl bg-[#C27812] px-3 py-1.5 font-bold text-white"
                        >
                          Tham gia
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* =================================================================
            TAB 3 — TEACHER COMPETITIONS & TOURNAMENTS
           ================================================================= */}
        {tab === 'TOURNAMENTS' && !activeMatch && (
          <section className="space-y-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md">
            <div>
              <h2 className="font-display text-xl font-bold text-[#1E4B3E]">
                Giải đấu lớp &amp; Sự kiện do Giáo viên tổ chức
              </h2>
              <p className="text-xs text-[#536D65]">
                Hệ thống tự động kiểm tra điều kiện lớp và khối học trước khi cho phép tham gia trận đấu chính thức.
              </p>
            </div>

            {tournaments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DFCCA3] bg-white p-6 text-center text-sm text-[#58726B]">
                Hiện chưa có giải đấu lớp hoặc sự kiện trường nào đang diễn ra. Giáo viên có thể tạo giải đấu mới trong Cổng Giáo viên!
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {tournaments.map((trn) => {
                  let grades: number[] = [];
                  try {
                    grades = JSON.parse(trn.allowed_grades_json || '[]');
                  } catch {
                    grades = [];
                  }
                  const cat: ArenaCategory =
                    ['CIPHER', 'MORSE', 'MAP', 'MEMORY', 'LOGIC', 'SKILLS'].includes(trn.category)
                      ? (trn.category as ArenaCategory)
                      : 'LOGIC';
                  return (
                    <div
                      key={trn.id}
                      className="flex flex-col justify-between rounded-2xl border-2 border-[#EBD9B5] bg-white p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-lg bg-[#FFF8DC] px-2.5 py-0.5 text-[11px] font-black text-[#9A5B0B]">
                            {trn.status === 'ACTIVE' ? 'ĐANG MỞ' : 'ĐÃ KẾT THÚC'}
                          </span>
                          <span className="text-xs font-bold text-[#58726B]">
                            Khối: {grades.length > 0 ? grades.join(', ') : 'Toàn trường'}
                          </span>
                        </div>
                        <h3 className="mt-2 font-display text-lg font-bold text-[#1E4B3E]">{trn.title}</h3>
                        <p className="mt-1 text-xs text-[#536D65]">Chủ đề: {trn.category}</p>
                      </div>
                      <button
                        type="button"
                        disabled={trn.status !== 'ACTIVE'}
                        onClick={() =>
                          void createMatch({
                            mode: 'TOURNAMENT',
                            category: cat,
                            tournamentId: trn.id,
                          })
                        }
                        className="mt-4 cursor-pointer rounded-xl bg-[#1E4B3E] px-4 py-2 text-xs font-bold text-[#FFF9EC] disabled:opacity-40"
                      >
                        Tham gia thi đấu giải
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* =================================================================
            TAB 4 — CROSS-GRADE CHALLENGE (THỬ THÁCH VƯỢT LỚP)
           ================================================================= */}
        {tab === 'CROSS_GRADE' && (
          <section
            data-testid="arena-cross-grade-section"
            className="space-y-5 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1E4B3E]">
                  Thử thách Vượt Giới Hạn (Vượt lớp)
                </h2>
                <p className="mt-1 text-xs text-[#536D65]">
                  Dành cho học sinh đã hoàn thành nhiệm vụ nền tảng đạt ≥ 80% hoặc được giáo viên phê duyệt. Kết quả được lưu riêng tại <strong>Tiến độ nâng cao</strong> và <strong>không làm thay đổi lớp chính thức</strong> của học sinh.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {[7, 8].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setTargetGrade(g)}
                    className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold ${
                      targetGrade === g
                        ? 'bg-[#1E4B3E] text-[#FFF9EC]'
                        : 'border border-[#DFCCA3] bg-white text-[#28584C]'
                    }`}
                  >
                    Thử thách Lớp {g}
                  </button>
                ))}
              </div>
            </div>

            {crossEligibility && !crossSession && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 rounded-2xl border border-[#EBD9B5] bg-white p-4 text-sm">
                  <p className="font-bold text-[#1E4B3E]">Kiểm tra điều kiện mở khóa (Máy chủ)</p>
                  <p>
                    Lớp chính thức hiện tại: <strong>Lớp {crossEligibility.currentGrade}</strong> (luôn được giữ nguyên)
                  </p>
                  <p>
                    Nhiệm vụ nền tảng hoàn thành: <strong>{crossEligibility.completedFoundations}/2</strong> · Độ chính xác TB:{' '}
                    <strong>{crossEligibility.avgAccuracyPct}%</strong>
                  </p>
                  <p>
                    Phê duyệt giáo viên:{' '}
                    <strong>{crossEligibility.teacherApproved ? 'Đã phê duyệt' : 'Chưa có phê duyệt riêng'}</strong>
                  </p>
                  <div
                    className={`mt-2 rounded-xl px-3 py-2 text-xs font-bold ${
                      crossEligibility.eligible
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-amber-50 text-amber-900'
                    }`}
                  >
                    {crossEligibility.eligible
                      ? `Đủ điều kiện tham gia Thử thách Vượt Giới Hạn Lớp ${crossEligibility.targetGrade}!`
                      : 'Chưa đủ điều kiện mở khóa. Hãy hoàn thành ít nhất 2 nhiệm vụ nền tảng đạt ≥80% hoặc nhờ giáo viên phê duyệt.'}
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-[#EBD9B5] bg-white p-4">
                  <div className="space-y-2">
                    <p className="text-sm font-bold text-[#1E4B3E]">Chọn lĩnh vực thử thách nâng cao:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-bold ${
                            selectedCategory === cat.id
                              ? 'border-[#1E4B3E] bg-[#EAF6F0] text-[#1E4B3E]'
                              : 'border-[#EBD9B5] bg-[#FFFDF8]'
                          }`}
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="cross-grade-start-btn"
                    disabled={!crossEligibility.eligible}
                    onClick={() => void startCrossGrade()}
                    className="mt-4 cursor-pointer rounded-2xl bg-[#C27812] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-45"
                  >
                    Bắt đầu Thử thách Vượt lớp {targetGrade}
                  </button>
                </div>
              </div>
            )}

            {/* Active Cross-Grade Quiz */}
            {crossSession && (
              <div className="space-y-4 rounded-2xl border-2 border-[#C27812] bg-white p-5">
                <div className="flex items-center justify-between border-b border-[#EFE3C8] pb-3">
                  <h3 className="font-display text-lg font-bold text-[#1E4B3E]">
                    Đang thi Thử thách Vượt lớp {crossSession.targetGrade} · {crossSession.category}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setCrossSession(null);
                      setCrossResult(null);
                    }}
                    className="cursor-pointer rounded-xl border border-[#DFCCA3] px-3 py-1 text-xs font-bold"
                  >
                    Quay lại
                  </button>
                </div>

                {crossSession.prompts.map((q, idx) => (
                  <div key={q.id} className="space-y-2 rounded-2xl border border-[#EBD9B5] bg-[#FFFDF8] p-4">
                    <p className="font-bold text-[#1E4B3E]">
                      Câu {idx + 1}: {q.prompt}
                    </p>
                    {q.clue && <p className="text-xs text-[#4D665E]">{q.clue}</p>}
                    {q.cipherText && (
                      <div className="rounded-xl bg-[#18382E] px-3 py-2 font-mono text-base font-bold text-[#F8CC65]">
                        {q.cipherText}
                      </div>
                    )}
                    {q.inputMode === 'TEXT' ? (
                      <input
                        type="text"
                        value={crossAnswers[q.id] ?? ''}
                        onChange={(e) => setCrossAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Nhập đáp án..."
                        className="w-full rounded-xl border-2 border-[#DFCCA3] px-3 py-2 font-mono text-sm uppercase"
                      />
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {(q.options ?? []).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setCrossAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`cursor-pointer rounded-xl border-2 px-3 py-2 text-left text-xs font-semibold ${
                              crossAnswers[q.id] === opt
                                ? 'border-[#1E4B3E] bg-[#EAF6F0]'
                                : 'border-[#EBD9B5] bg-white'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {!crossResult ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      data-testid="cross-grade-submit-btn"
                      disabled={submitting}
                      onClick={() => void submitCrossGrade()}
                      className="cursor-pointer rounded-2xl bg-[#1E4B3E] px-6 py-2.5 text-sm font-bold text-white"
                    >
                      Nộp bài Thử thách Vượt lớp
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 text-sm">
                    <p className="font-bold text-emerald-950">
                      {crossResult.passed ? 'CHÚC MỪNG VƯỢT THỬ THÁCH!' : 'Hoàn thành thử thách nâng cao'} ·{' '}
                      {crossResult.result.correctCount}/{crossResult.result.totalQuestions} câu đúng ({crossResult.accuracyPct}%) ·{' '}
                      {crossResult.result.totalScore} điểm
                    </p>
                    <p className="text-xs text-emerald-900">
                      Lớp chính thức vẫn giữ nguyên: <strong>Lớp {crossResult.officialGrade}</strong>. Kết quả đã lưu vào tiến độ học tập nâng cao.
                    </p>
                    {crossResult.result.breakdown.map((b, i) => (
                      <p key={b.id} className="text-xs text-[#243A36]">
                        • Câu {i + 1}: {b.correct ? 'Đúng' : `Đáp án đúng: ${b.expected}`} — {b.explanation}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Cross-Grade History */}
            {crossHistory.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-black text-[#1E4B3E]">Lịch sử Thử thách Vượt Giới Hạn</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {crossHistory.map((rec) => (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between rounded-2xl border border-[#EBD9B5] bg-white px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#1E3B33]">
                          Vượt lớp {rec.targetGrade} · {rec.category}
                        </p>
                        <p className="text-[#58726B]">
                          Chính xác {rec.accuracyPct}% · {rec.passed ? 'Đạt huy hiệu' : 'Cần rèn thêm'}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-black text-[#C27812]">{rec.score} đ</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* =================================================================
            TAB 5 — FAIR LEADERBOARD, MATCH HISTORY & BADGES
           ================================================================= */}
        {tab === 'LEADERBOARD' && (
          <div className="space-y-5">
            <section className="space-y-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#1E4B3E]">
                    Bảng xếp hạng Đấu trường Di sản
                  </h2>
                  <p className="text-xs text-[#536D65]">
                    Xếp hạng hoàn toàn theo điểm học tập &amp; thi đấu được máy chủ xác nhận — tuyệt đối không xếp hạng theo số Xu Di sản.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['ALL', 'Toàn thời gian'],
                      ['WEEK', 'Tuần này'],
                      ['MONTH', 'Tháng này'],
                    ] as const
                  ).map(([p, label]) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setLeaderboardPeriod(p)}
                      className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold ${
                        leaderboardPeriod === p
                          ? 'bg-[#C27812] text-white'
                          : 'border border-[#DFCCA3] bg-white text-[#28584C]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['PERSONAL', 'Cá nhân'],
                    ['CLASS', 'Theo lớp (TB công bằng)'],
                    ['GRADE', 'Theo khối'],
                    ['EVENT', 'Sự kiện / Giải đấu'],
                    ['CROSS_GRADE', 'Vượt lớp'],
                  ] as const
                ).map(([sc, label]) => (
                  <button
                    key={sc}
                    type="button"
                    data-testid={`leaderboard-scope-${sc}`}
                    onClick={() => setLeaderboardScope(sc)}
                    className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                      leaderboardScope === sc
                        ? 'bg-[#1E4B3E] text-[#FFF9EC]'
                        : 'border border-[#DFCCA3] bg-white text-[#28584C]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {leaderboardHiddenNotice ? (
                <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
                  {leaderboardHiddenNotice}
                </p>
              ) : leaderboard.length === 0 ? (
                <p className="text-sm text-[#58726B]">
                  Chưa có dữ liệu cho bộ lọc này. Hãy hoàn thành thử thách đầu tiên!
                </p>
              ) : (
                <div className="space-y-2">
                  {leaderboard.map((row, idx) => (
                    <div
                      key={row.playerId || row.class_code || idx}
                      className="flex items-center justify-between rounded-2xl border border-[#EBD9B5] bg-white px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F8CC65] font-mono text-sm font-black text-[#1E3B33]">
                          #{row.rank ?? idx + 1}
                        </span>
                        <div>
                          <p className="font-bold text-[#1E4B3E]">{row.nickname || row.class_name}</p>
                          <p className="text-xs text-[#58726B]">
                            {row.classCode || row.class_code || 'FPT School Huế'}
                            {row.matchesPlayed || row.matches_played
                              ? ` · ${row.matchesPlayed ?? row.matches_played} trận`
                              : ''}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-base font-black text-[#C27812]">
                        {row.totalArenaPoints ?? row.avg_score ?? 0} điểm
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Match History & Badges */}
            <div className="grid gap-5 lg:grid-cols-2">
              <section className="space-y-3 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#1E4B3E]">
                  <History className="h-5 w-5 text-[#C27812]" />
                  <span>Lịch sử trận đấu của bạn</span>
                </h3>
                {myHistory.length === 0 ? (
                  <p className="text-xs text-[#58726B]">Chưa có lịch sử trận đấu nào.</p>
                ) : (
                  <div className="space-y-2">
                    {myHistory.map((h) => (
                      <div
                        key={h.matchId}
                        className="flex items-center justify-between rounded-2xl border border-[#EBD9B5] bg-white px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#1E3B33]">
                            {h.mode} · {h.category}
                          </p>
                          <p className="text-[#58726B]">
                            {h.completedAt || h.submittedAt
                              ? new Date(h.completedAt || h.submittedAt!).toLocaleString('vi-VN')
                              : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-black text-[#C27812]">{h.totalScore} đ</span>
                          {h.outcome && <span className="ml-2 font-bold text-emerald-700">{h.outcome}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md">
                <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[#1E4B3E]">
                  <Award className="h-5 w-5 text-[#C27812]" />
                  <span>Huy hiệu Kỹ năng &amp; Đấu trường ({badges.length})</span>
                </h3>
                {badges.length === 0 ? (
                  <p className="text-xs text-[#58726B]">
                    Hoàn thành xuất sắc các thử thách Mật thư, Morse, Logic hoặc Vượt lớp để mở khóa huy hiệu!
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {badges.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center gap-2.5 rounded-2xl border border-[#F8CC65] bg-[#FFF9E6] p-3"
                      >
                        <Award className="h-6 w-6 shrink-0 text-[#C27812]" />
                        <div>
                          <p className="text-xs font-bold text-[#1E4B3E]">{b.badge_name}</p>
                          <p className="text-[11px] text-[#58726B]">
                            {new Date(b.awarded_at).toLocaleDateString('vi-VN')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>

      {/* Complete Friend Center Modal */}
      <FriendCenterModal
        open={friendCenterOpen}
        onClose={() => {
          setFriendCenterOpen(false);
          if (tab === 'DUEL_1V1') void loadDuelLobbyData();
        }}
        onChallengeFriend={(friend) => {
          setFriendCenterOpen(false);
          setSelectedFriendId(friend.peerId);
          setTab('DUEL_1V1');
          setSearchParams({ challengeUserId: friend.peerId });
        }}
      />
    </main>
  );
}